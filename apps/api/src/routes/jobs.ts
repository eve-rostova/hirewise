import { Hono } from 'hono';
import Anthropic from '@anthropic-ai/sdk';
import { Env } from '../index';
import { createDb } from '../db';
import { jobDescriptions, users } from '../db/schema';
import { eq, desc } from 'drizzle-orm';
import { verifyJwt } from './auth';
import type { JobInput, GeneratedJD } from '@hirewise/types';

export const jobsRouter = new Hono<{ Bindings: Env }>();

// ─── Auth middleware ──────────────────────────────────────────────────────────

async function requireAuth(c: any, next: () => Promise<void>) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  const token = authHeader.slice(7);
  const payload = await verifyJwt(token, c.env.JWT_SECRET);
  if (!payload) {
    return c.json({ error: 'Invalid or expired token' }, 401);
  }
  c.set('userId', payload.sub as string);
  c.set('linkedinId', payload.linkedinId as string);
  await next();
}

// ─── POST /jobs/generate ─────────────────────────────────────────────────────

jobsRouter.post('/generate', requireAuth, async (c) => {
  const userId = c.get('userId') as string;
  const body = await c.req.json<JobInput>();
  const { role, industry, companySize, responsibilities, tone } = body;

  if (!role || !industry || !companySize || !responsibilities || !tone) {
    return c.json({ error: 'Missing required fields: role, industry, companySize, responsibilities, tone' }, 400);
  }

  const client = new Anthropic({ apiKey: c.env.ANTHROPIC_API_KEY });

  const prompt = `You are an expert HR copywriter. Generate a professional job description.

Role: ${role}
Industry: ${industry}
Company size: ${companySize}
Key responsibilities: ${responsibilities}
Tone: ${tone} (formal | casual | startup)

Respond with a JSON object only — no markdown, no extra text — containing:
{
  "title": "...",
  "summary": "...",
  "responsibilities": ["...", "..."],
  "requirements": ["...", "..."],
  "niceToHaves": ["...", "..."],
  "benefits": "We offer competitive benefits including [customize]",
  "closingNote": "..."
}`;

  const message = await client.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  });

  const content = message.content[0];
  if (content.type !== 'text') {
    return c.json({ error: 'Unexpected response from Claude' }, 500);
  }

  let generatedJD: GeneratedJD;
  try {
    // Strip any accidental markdown code fences
    const raw = content.text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    generatedJD = JSON.parse(raw);
  } catch {
    return c.json({ error: 'Failed to parse Claude response', raw: content.text }, 500);
  }

  // Persist to DB
  const db = createDb(c.env.DB);
  const jdId = crypto.randomUUID();

  await db.insert(jobDescriptions).values({
    id: jdId,
    userId,
    title: generatedJD.title,
    industry,
    companySize,
    tone,
    rawInput: JSON.stringify(body),
    generatedJD: JSON.stringify(generatedJD),
    status: 'draft',
  });

  return c.json({ jobDescriptionId: jdId, generatedJD });
});

// ─── POST /jobs/post-linkedin ─────────────────────────────────────────────────

jobsRouter.post('/post-linkedin', requireAuth, async (c) => {
  const userId = c.get('userId') as string;
  const linkedinId = c.get('linkedinId') as string;
  const { jobDescriptionId, applyLink } = await c.req.json<{
    jobDescriptionId: string;
    applyLink?: string;
  }>();

  if (!jobDescriptionId) {
    return c.json({ error: 'Missing jobDescriptionId' }, 400);
  }

  const db = createDb(c.env.DB);

  // Load the JD and user (for the access token)
  const jd = await db
    .select()
    .from(jobDescriptions)
    .where(eq(jobDescriptions.id, jobDescriptionId))
    .get();

  if (!jd) return c.json({ error: 'Job description not found' }, 404);
  if (jd.userId !== userId) return c.json({ error: 'Forbidden' }, 403);

  const user = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .get();

  if (!user?.linkedinAccessToken) {
    return c.json({ error: 'LinkedIn not connected for this user' }, 400);
  }

  const generatedJD: GeneratedJD = JSON.parse(jd.generatedJD);

  const postText = [
    `🚀 We are hiring! ${generatedJD.title}`,
    '',
    generatedJD.summary,
    '',
    applyLink ? `Apply here: ${applyLink}` : 'Interested? DM us or reach out directly.',
    '',
    `#hiring #jobs #${jd.industry.toLowerCase().replace(/\s+/g, '')} #careers`,
  ].join('\n');

  const ugcPayload = {
    author: `urn:li:person:${linkedinId}`,
    lifecycleState: 'PUBLISHED',
    specificContent: {
      'com.linkedin.ugc.ShareContent': {
        shareCommentary: { text: postText },
        shareMediaCategory: 'NONE',
      },
    },
    visibility: {
      'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
    },
  };

  const postRes = await fetch('https://api.linkedin.com/v2/ugcPosts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${user.linkedinAccessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify(ugcPayload),
  });

  if (!postRes.ok) {
    const err = await postRes.text();
    return c.json({ error: `LinkedIn post failed: ${err}` }, 500);
  }

  const postData = await postRes.json() as { id: string };
  const linkedinPostId = postData.id;

  // Update status in DB
  await db
    .update(jobDescriptions)
    .set({ status: 'posted', linkedinPostId })
    .where(eq(jobDescriptions.id, jobDescriptionId));

  return c.json({ success: true, linkedinPostId });
});

// ─── GET /jobs ────────────────────────────────────────────────────────────────

jobsRouter.get('/', requireAuth, async (c) => {
  const userId = c.get('userId') as string;
  const db = createDb(c.env.DB);

  const jds = await db
    .select()
    .from(jobDescriptions)
    .where(eq(jobDescriptions.userId, userId))
    .orderBy(desc(jobDescriptions.createdAt))
    .all();

  const result = jds.map((jd) => ({
    id: jd.id,
    title: jd.title,
    industry: jd.industry,
    companySize: jd.companySize,
    tone: jd.tone,
    status: jd.status,
    linkedinPostId: jd.linkedinPostId,
    generatedJD: JSON.parse(jd.generatedJD) as GeneratedJD,
    createdAt: jd.createdAt,
    updatedAt: jd.updatedAt,
  }));

  return c.json({ jobDescriptions: result });
});

// ─── GET /jobs/:id ────────────────────────────────────────────────────────────

jobsRouter.get('/:id', requireAuth, async (c) => {
  const userId = c.get('userId') as string;
  const jdId = c.req.param('id');
  const db = createDb(c.env.DB);

  const jd = await db
    .select()
    .from(jobDescriptions)
    .where(eq(jobDescriptions.id, jdId))
    .get();

  if (!jd) return c.json({ error: 'Not found' }, 404);
  if (jd.userId !== userId) return c.json({ error: 'Forbidden' }, 403);

  return c.json({
    ...jd,
    rawInput: JSON.parse(jd.rawInput),
    generatedJD: JSON.parse(jd.generatedJD),
  });
});
