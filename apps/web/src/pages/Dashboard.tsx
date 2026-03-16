import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import type { JobDescription } from '@hirewise/types';

export function Dashboard() {
  const navigate = useNavigate();
  const [jds, setJds] = useState<JobDescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!api.auth.isLoggedIn()) {
      navigate('/');
      return;
    }
    api.jobs
      .list()
      .then((res) => setJds(res.jobDescriptions))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, [navigate]);

  const drafts = jds.filter((j) => j.status === 'draft');
  const posted = jds.filter((j) => j.status === 'posted');

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">💼</span>
          <span className="font-bold text-indigo-700">HireWise</span>
        </div>
        <button
          onClick={() => navigate('/generate')}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
        >
          + New JD
        </button>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">My Job Descriptions</h1>

        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
          </div>
        )}

        {error && (
          <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 mb-6">
            {error}
          </div>
        )}

        {!loading && !error && jds.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-4xl mb-4">📝</div>
            <p className="text-gray-500 mb-6">No job descriptions yet. Create your first one!</p>
            <button
              onClick={() => navigate('/generate')}
              className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition"
            >
              Create JD ✨
            </button>
          </div>
        )}

        {/* Drafts */}
        {drafts.length > 0 && (
          <section className="mb-8">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
              Drafts
            </h2>
            <div className="flex flex-col gap-3">
              {drafts.map((jd) => (
                <JDCard key={jd.id} jd={jd} onRegenerate={() => navigate('/generate')} />
              ))}
            </div>
          </section>
        )}

        {/* Posted */}
        {posted.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
              Posted on LinkedIn
            </h2>
            <div className="flex flex-col gap-3">
              {posted.map((jd) => (
                <JDCard key={jd.id} jd={jd} onRegenerate={() => navigate('/generate')} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function JDCard({
  jd,
  onRegenerate,
}: {
  jd: JobDescription;
  onRegenerate: () => void;
}) {
  const createdAt = jd.createdAt
    ? new Date(jd.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 hover:border-indigo-100 transition">
      <div className="flex items-start justify-between mb-2">
        <div>
          <h3 className="font-semibold text-gray-900">{jd.title}</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            {jd.industry} · {jd.companySize} · {jd.tone}
          </p>
        </div>
        <StatusBadge status={jd.status} />
      </div>

      <p className="text-sm text-gray-500 line-clamp-2 mt-2">
        {jd.generatedJD?.summary ?? ''}
      </p>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-gray-400">{createdAt}</span>
        <div className="flex gap-2">
          {jd.status === 'posted' && jd.linkedinPostId && (
            <a
              href={`https://www.linkedin.com/feed/update/${jd.linkedinPostId}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-indigo-600 font-medium hover:underline"
            >
              View on LinkedIn →
            </a>
          )}
          <button
            onClick={onRegenerate}
            className="text-xs text-gray-500 hover:text-indigo-600 font-medium"
          >
            New JD
          </button>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: 'draft' | 'posted' }) {
  if (status === 'posted') {
    return (
      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-green-50 text-green-700 border border-green-100">
        ✓ Posted
      </span>
    );
  }
  return (
    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
      Draft
    </span>
  );
}
