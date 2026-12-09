export interface SavedRequest {
  id: string;
  name: string;
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
  savedAt: string;
}

export interface RequestHistoryItem {
  id: string;
  method: string;
  url: string;
  status: number;
  durationMs: number;
  executedAt: string;
}

export interface LastLocation {
  moduleId: number;
  slug: string;
  shortTitle: string;
  activity: 'learn' | 'diagram' | 'try-it' | 'practice' | 'check';
  stepIndex?: number;
}

export interface LearnerState {
  completedModules: number[];
  completedExercises: string[];
  quizScores: Record<number, { score: number; total: number }>;
  bookmarks: number[];
  notes: Record<number, string>;
  savedRequests: SavedRequest[];
  history: RequestHistoryItem[];
  envVars: Record<string, string>;
  learningMode: 'beginner' | 'developer' | 'architect';
  reducedMotion: boolean;
  lastLocation?: LastLocation;
}

const STORAGE_KEY = 'api-universe-learner-v1';

export const DEFAULT_STATE: LearnerState = {
  completedModules: [],
  completedExercises: [],
  quizScores: {},
  bookmarks: [],
  notes: {},
  savedRequests: [
    {
      id: 'preset-products',
      name: 'List Products',
      method: 'GET',
      url: '{{baseUrl}}/api/v1/products',
      headers: { Accept: 'application/json' },
      body: '',
      savedAt: '2026-12-07T00:00:00.000Z',
    },
    {
      id: 'preset-login',
      name: 'Auth Login (Demo Student)',
      method: 'POST',
      url: '{{baseUrl}}/api/v1/auth/login',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@apiuniverse.dev', password: 'Password123!' }, null, 2),
      savedAt: '2026-12-07T00:00:00.000Z',
    },
  ],
  history: [],
  envVars: {
    baseUrl: '',
    token: '',
  },
  learningMode: 'beginner',
  reducedMotion: false,
};

export function loadLearnerState(): LearnerState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<LearnerState>;
    return { ...DEFAULT_STATE, ...parsed, envVars: { ...DEFAULT_STATE.envVars, ...(parsed.envVars ?? {}) } };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveLearnerState(state: LearnerState): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
