import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

export function Landing() {
  const navigate = useNavigate();

  function handleConnectLinkedIn() {
    window.location.href = api.auth.linkedinUrl();
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-2xl">💼</span>
          <span className="font-bold text-xl text-indigo-700">HireWise</span>
        </div>
        {api.auth.isLoggedIn() ? (
          <button
            onClick={() => navigate('/dashboard')}
            className="text-sm text-indigo-600 font-medium hover:underline"
          >
            My JDs →
          </button>
        ) : (
          <button
            onClick={handleConnectLinkedIn}
            className="text-sm font-medium px-4 py-2 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50 transition"
          >
            Connect LinkedIn
          </button>
        )}
      </nav>

      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="text-5xl mb-6">💼✨</div>
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4 leading-tight max-w-xl">
          Write polished job descriptions in{' '}
          <span className="text-indigo-600">seconds</span>
        </h1>
        <p className="text-lg text-gray-500 max-w-md mb-10">
          Enter the role, industry, and tone. HireWise uses Claude AI to craft a complete, professional JD — ready to post on LinkedIn instantly.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
          <button
            onClick={() => navigate('/generate')}
            className="flex-1 bg-indigo-600 text-white font-semibold py-4 rounded-xl shadow-md hover:bg-indigo-700 active:scale-95 transition text-base"
          >
            Start writing your JD →
          </button>
        </div>

        {!api.auth.isLoggedIn() && (
          <button
            onClick={handleConnectLinkedIn}
            className="mt-4 flex items-center gap-2 text-sm text-gray-500 hover:text-indigo-600 transition"
          >
            <LinkedInIcon />
            Connect LinkedIn to post directly
          </button>
        )}

        <p className="mt-4 text-xs text-gray-400">No credit card needed · Free to try</p>
      </div>

      {/* Feature strip */}
      <div className="border-t border-gray-100 bg-gray-50 py-10">
        <div className="max-w-3xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          <div>
            <p className="text-3xl font-bold text-indigo-600">30s</p>
            <p className="text-sm text-gray-400 mt-1">to generate a full JD</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-indigo-600">1 click</p>
            <p className="text-sm text-gray-400 mt-1">to post on LinkedIn</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-indigo-600">3 tones</p>
            <p className="text-sm text-gray-400 mt-1">formal · casual · startup</p>
          </div>
        </div>
      </div>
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
