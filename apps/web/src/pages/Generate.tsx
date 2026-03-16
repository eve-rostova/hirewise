import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import type { JobInput, GeneratedJD } from '@hirewise/types';

type Step = 'form' | 'loading' | 'result';

const INDUSTRIES = [
  'Technology',
  'Healthcare',
  'Finance',
  'Education',
  'Retail',
  'Manufacturing',
  'Marketing',
  'Legal',
  'Real Estate',
  'Hospitality',
  'Non-profit',
  'Other',
];

const COMPANY_SIZES = [
  { value: '1-10', label: '1–10 (Micro)' },
  { value: '11-50', label: '11–50 (Small)' },
  { value: '51-200', label: '51–200 (Medium)' },
  { value: '201-1000', label: '201–1000 (Large)' },
  { value: '1000+', label: '1000+ (Enterprise)' },
];

const TONES: { value: JobInput['tone']; label: string; desc: string }[] = [
  { value: 'formal', label: 'Formal', desc: 'Professional & structured' },
  { value: 'casual', label: 'Casual', desc: 'Friendly & approachable' },
  { value: 'startup', label: 'Startup', desc: 'Bold & energetic' },
];

export function Generate() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('form');
  const [error, setError] = useState<string | null>(null);
  const [showLinkedInModal, setShowLinkedInModal] = useState(false);

  // Form state
  const [form, setForm] = useState<JobInput>({
    role: '',
    industry: INDUSTRIES[0],
    companySize: '11-50',
    responsibilities: '',
    tone: 'formal',
  });

  // Result state
  const [jdId, setJdId] = useState<string | null>(null);
  const [generatedJD, setGeneratedJD] = useState<GeneratedJD | null>(null);
  const [editableJD, setEditableJD] = useState<GeneratedJD | null>(null);
  const [posting, setPosting] = useState(false);
  const [postedId, setPostedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // ── Handlers ──────────────────────────────────────────────────────────────

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStep('loading');
    try {
      const res = await api.jobs.generate(form);
      setJdId(res.jobDescriptionId);
      setGeneratedJD(res.generatedJD);
      setEditableJD(res.generatedJD);
      setStep('result');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setStep('form');
    }
  }

  async function handlePostLinkedIn() {
    if (!api.auth.isLoggedIn()) {
      setShowLinkedInModal(true);
      return;
    }
    if (!jdId) return;
    setPosting(true);
    try {
      const res = await api.jobs.postToLinkedIn(jdId);
      setPostedId(res.linkedinPostId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to post to LinkedIn');
    } finally {
      setPosting(false);
    }
  }

  function handleCopyAll() {
    if (!editableJD) return;
    const text = [
      `${editableJD.title}`,
      '',
      editableJD.summary,
      '',
      'Key Responsibilities:',
      ...editableJD.responsibilities.map((r) => `• ${r}`),
      '',
      'Requirements:',
      ...editableJD.requirements.map((r) => `• ${r}`),
      '',
      'Nice to Have:',
      ...editableJD.niceToHaves.map((r) => `• ${r}`),
      '',
      'Benefits:',
      editableJD.benefits,
      '',
      editableJD.closingNote,
    ].join('\n');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  if (step === 'loading') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
          <p className="text-gray-600 font-medium text-lg">Crafting your job description…</p>
          <p className="text-sm text-gray-400">Claude is hard at work ✨</p>
        </div>
      </div>
    );
  }

  if (step === 'result' && editableJD) {
    return (
      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">💼</span>
            <span className="font-bold text-indigo-700">HireWise</span>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="text-sm text-gray-500 hover:text-indigo-600"
          >
            My JDs →
          </button>
        </div>

        <div className="max-w-2xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Your Job Description</h2>
            <div className="flex gap-2">
              <button
                onClick={handleCopyAll}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                {copied ? '✓ Copied!' : '📋 Copy all'}
              </button>
              {postedId ? (
                <span className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-green-50 border border-green-200 text-sm font-medium text-green-700">
                  ✓ Posted on LinkedIn
                </span>
              ) : (
                <button
                  onClick={handlePostLinkedIn}
                  disabled={posting}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 transition"
                >
                  <LinkedInIcon />
                  {posting ? 'Posting…' : 'Post to LinkedIn'}
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          {/* JD Sections */}
          <div className="space-y-6">
            <JDSection
              label="Job Title"
              value={editableJD.title}
              onChange={(v) => setEditableJD({ ...editableJD, title: v })}
              singleLine
            />
            <JDSection
              label="Summary"
              value={editableJD.summary}
              onChange={(v) => setEditableJD({ ...editableJD, summary: v })}
            />
            <JDListSection
              label="Key Responsibilities"
              items={editableJD.responsibilities}
              onChange={(v) => setEditableJD({ ...editableJD, responsibilities: v })}
            />
            <JDListSection
              label="Requirements"
              items={editableJD.requirements}
              onChange={(v) => setEditableJD({ ...editableJD, requirements: v })}
            />
            <JDListSection
              label="Nice to Have"
              items={editableJD.niceToHaves}
              onChange={(v) => setEditableJD({ ...editableJD, niceToHaves: v })}
            />
            <JDSection
              label="Benefits"
              value={editableJD.benefits}
              onChange={(v) => setEditableJD({ ...editableJD, benefits: v })}
            />
            <JDSection
              label="Closing Note"
              value={editableJD.closingNote}
              onChange={(v) => setEditableJD({ ...editableJD, closingNote: v })}
            />
          </div>

          <div className="mt-8 flex gap-3">
            <button
              onClick={() => { setStep('form'); setGeneratedJD(null); setEditableJD(null); setJdId(null); setPostedId(null); }}
              className="px-5 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              ← Start over
            </button>
          </div>
        </div>

        {/* LinkedIn modal */}
        {showLinkedInModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-6">
            <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-xl">
              <div className="text-3xl mb-3">🔗</div>
              <h3 className="text-xl font-bold mb-2">Connect LinkedIn to post</h3>
              <p className="text-gray-500 text-sm mb-6">
                Link your LinkedIn account once and post job descriptions directly from HireWise.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => { window.location.href = api.auth.linkedinUrl(); }}
                  className="flex-1 bg-indigo-600 text-white font-semibold py-3 rounded-xl text-sm hover:bg-indigo-700 transition"
                >
                  Connect LinkedIn
                </button>
                <button
                  onClick={() => setShowLinkedInModal(false)}
                  className="px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Step = form
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">💼</span>
          <span className="font-bold text-indigo-700">HireWise</span>
        </div>
        <button
          onClick={() => navigate('/')}
          className="text-sm text-gray-500 hover:text-indigo-600"
        >
          ← Back
        </button>
      </div>

      <div className="max-w-xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Create a Job Description</h1>
        <p className="text-gray-500 text-sm mb-8">Fill in the details and Claude will generate a polished JD.</p>

        {error && (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleGenerate} className="space-y-6">
          {/* Role title */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Role Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Senior Frontend Engineer"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 text-sm"
            />
          </div>

          {/* Industry */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Industry <span className="text-red-500">*</span>
            </label>
            <select
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 text-sm"
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>
          </div>

          {/* Company size */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Company Size <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {COMPANY_SIZES.map(({ value, label }) => (
                <label
                  key={value}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border cursor-pointer text-sm transition ${
                    form.companySize === value
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-medium'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-indigo-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="companySize"
                    value={value}
                    checked={form.companySize === value}
                    onChange={() => setForm({ ...form, companySize: value })}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          {/* Responsibilities */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Key Responsibilities <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              placeholder="e.g. Build and maintain React components, collaborate with design team, write unit tests…"
              value={form.responsibilities}
              onChange={(e) => setForm({ ...form, responsibilities: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 text-sm resize-none"
            />
          </div>

          {/* Tone */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Tone <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {TONES.map(({ value, label, desc }) => (
                <label
                  key={value}
                  className={`flex flex-col items-center gap-1 px-3 py-3 rounded-xl border cursor-pointer text-center transition ${
                    form.tone === value
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-indigo-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="tone"
                    value={value}
                    checked={form.tone === value}
                    onChange={() => setForm({ ...form, tone: value })}
                    className="sr-only"
                  />
                  <span className="font-medium text-sm">{label}</span>
                  <span className="text-xs text-gray-400">{desc}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 text-white font-semibold py-4 rounded-xl hover:bg-indigo-700 active:scale-95 transition text-base shadow-md"
          >
            Generate Job Description ✨
          </button>
        </form>
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function JDSection({
  label,
  value,
  onChange,
  singleLine = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  singleLine?: boolean;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-2">{label}</p>
      {singleLine ? (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-lg font-bold text-gray-900 bg-transparent focus:outline-none border-b border-transparent focus:border-indigo-300 pb-0.5"
        />
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className="w-full text-sm text-gray-700 bg-transparent focus:outline-none resize-none"
        />
      )}
    </div>
  );
}

function JDListSection({
  label,
  items,
  onChange,
}: {
  label: string;
  items: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-3">{label}</p>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="text-indigo-400 mt-2 text-xs">•</span>
            <textarea
              value={item}
              rows={1}
              onChange={(e) => {
                const updated = [...items];
                updated[i] = e.target.value;
                onChange(updated);
              }}
              className="flex-1 text-sm text-gray-700 bg-transparent focus:outline-none resize-none border-b border-transparent focus:border-indigo-200 pb-0.5"
            />
            <button
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              className="text-gray-300 hover:text-red-400 text-lg leading-none mt-1"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <button
        onClick={() => onChange([...items, ''])}
        className="mt-3 text-xs text-indigo-500 hover:text-indigo-700 font-medium"
      >
        + Add item
      </button>
    </div>
  );
}

function LinkedInIcon() {
  return (
    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}
