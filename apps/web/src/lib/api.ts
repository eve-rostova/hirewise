import type { GeneratedJD, JobInput, JobDescription } from '@hirewise/types';

const BASE = import.meta.env.VITE_API_URL ?? '/api';

function getToken(): string | null {
  return localStorage.getItem('hirewise_token');
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
    ...options,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error((data as { error?: string }).error ?? 'Request failed');
  }
  return data as T;
}

export const api = {
  auth: {
    linkedinUrl: () => `${BASE}/auth/linkedin`,
    setToken: (token: string) => localStorage.setItem('hirewise_token', token),
    getToken,
    clearToken: () => localStorage.removeItem('hirewise_token'),
    isLoggedIn: () => !!getToken(),
  },

  jobs: {
    generate: (input: JobInput) =>
      request<{ jobDescriptionId: string; generatedJD: GeneratedJD }>('/jobs/generate', {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    postToLinkedIn: (jobDescriptionId: string, applyLink?: string) =>
      request<{ success: boolean; linkedinPostId: string }>('/jobs/post-linkedin', {
        method: 'POST',
        body: JSON.stringify({ jobDescriptionId, applyLink }),
      }),

    list: () =>
      request<{ jobDescriptions: JobDescription[] }>('/jobs'),

    get: (id: string) =>
      request<JobDescription>(`/jobs/${id}`),
  },
};
