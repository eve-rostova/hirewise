// ─── Input ───────────────────────────────────────────────────────────────────

export interface JobInput {
  role: string;
  industry: string;
  companySize: string;
  responsibilities: string;
  tone: 'formal' | 'casual' | 'startup';
}

// ─── Generated JD ────────────────────────────────────────────────────────────

export interface GeneratedJD {
  title: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  niceToHaves: string[];
  benefits: string;
  closingNote: string;
}

// ─── Persisted record ────────────────────────────────────────────────────────

export interface JobDescription {
  id: string;
  userId: string;
  title: string;
  industry: string;
  companySize: string;
  tone: JobInput['tone'];
  rawInput: JobInput;
  generatedJD: GeneratedJD;
  status: 'draft' | 'posted';
  linkedinPostId: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── LinkedIn ─────────────────────────────────────────────────────────────────

export interface LinkedInPostResult {
  success: boolean;
  postId: string;
  postUrl?: string;
}

// ─── API response shapes ─────────────────────────────────────────────────────

export interface ApiError {
  error: string;
}

export interface GenerateResponse {
  jobDescriptionId: string;
  generatedJD: GeneratedJD;
}

export interface PostLinkedInResponse {
  success: boolean;
  linkedinPostId: string;
}
