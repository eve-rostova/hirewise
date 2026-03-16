import { Hono } from 'hono';
import { Env } from '../index';
import { createDb } from '../db';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';

export const authRouter = new Hono<{ Bindings: Env }>();

const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization';
const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
const LINKEDIN_USERINFO_URL = 'https://api.linkedin.com/v2/userinfo';

const SCOPES = ['openid', 'profile', 'email', 'w_member_social'].join(' ');

// ─── Step 1: Redirect to LinkedIn ────────────────────────────────────────────

authRouter.get('/linkedin', (c) => {
  const origin = new URL(c.req.url).origin;
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: c.env.LINKEDIN_CLIENT_ID,
    redirect_uri: `${origin}/auth/linkedin/callback`,
    scope: SCOPES,
    state: crypto.randomUUID(), // CSRF token — in production, store in KV/cookie
  });
  return c.redirect(`${LINKEDIN_AUTH_URL}?${params}`);
});

// ─── Step 2: OAuth callback ───────────────────────────────────────────────────

authRouter.get('/linkedin/callback', async (c) => {
  const code = c.req.query('code');
  const error = c.req.query('error');

  if (error) {
    return c.json({ error: `LinkedIn auth error: ${error}` }, 400);
  }
  if (!code) {
    return c.json({ error: 'Missing authorization code' }, 400);
  }

  const origin = new URL(c.req.url).origin;

  // Exchange code for tokens
  const tokenRes = await fetch(LINKEDIN_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: c.env.LINKEDIN_CLIENT_ID,
      client_secret: c.env.LINKEDIN_CLIENT_SECRET,
      redirect_uri: `${origin}/auth/linkedin/callback`,
    }),
  });

  if (!tokenRes.ok) {
    const err = await tokenRes.text();
    return c.json({ error: `Token exchange failed: ${err}` }, 400);
  }

  const tokens = await tokenRes.json() as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };

  // Get user info via OpenID Connect userinfo endpoint
  const userinfoRes = await fetch(LINKEDIN_USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });

  if (!userinfoRes.ok) {
    return c.json({ error: 'Failed to fetch user info from LinkedIn' }, 400);
  }

  const userinfo = await userinfoRes.json() as {
    sub: string;      // LinkedIn person URN
    email: string;
    name: string;
  };

  // Upsert user in D1
  const db = createDb(c.env.DB);
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.linkedinId, userinfo.sub))
    .get();

  const userId = existing?.id ?? crypto.randomUUID();

  if (existing) {
    await db
      .update(users)
      .set({
        linkedinAccessToken: tokens.access_token,
        linkedinRefreshToken: tokens.refresh_token ?? null,
        name: userinfo.name,
        email: userinfo.email,
      })
      .where(eq(users.id, userId));
  } else {
    await db.insert(users).values({
      id: userId,
      email: userinfo.email,
      name: userinfo.name,
      linkedinId: userinfo.sub,
      linkedinAccessToken: tokens.access_token,
      linkedinRefreshToken: tokens.refresh_token ?? null,
    });
  }

  // Issue a simple JWT
  const payload = {
    sub: userId,
    email: userinfo.email,
    name: userinfo.name,
    linkedinId: userinfo.sub,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  };

  const jwt = await signJwt(payload, c.env.JWT_SECRET);

  // Redirect to frontend with token (or return JSON in dev)
  if (c.env.ENVIRONMENT === 'development') {
    return c.json({ jwt, user: { id: userId, email: userinfo.email, name: userinfo.name } });
  }

  // In production, redirect to frontend with token
  return c.redirect(`https://hirewise.app/auth/callback?token=${jwt}`);
});

// ─── Minimal JWT helpers (HS256) ──────────────────────────────────────────────

async function signJwt(payload: Record<string, unknown>, secret: string): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const encode = (obj: unknown) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const headerB64 = encode(header);
  const payloadB64 = encode(payload);
  const data = `${headerB64}.${payloadB64}`;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return `${data}.${sigB64}`;
}

export async function verifyJwt(token: string, secret: string): Promise<Record<string, unknown> | null> {
  try {
    const [headerB64, payloadB64, sigB64] = token.split('.');
    const data = `${headerB64}.${payloadB64}`;

    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const sigBytes = Uint8Array.from(atob(sigB64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, new TextEncoder().encode(data));
    if (!valid) return null;

    const payload = JSON.parse(atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
