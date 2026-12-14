import type { KMeansSectionId } from '../model';

export const KMEANS_VIDEO_SECONDS = 324;
export const KMEANS_VIDEO_CUE_TIMES = [11, 47, 59, 89, 149, 185, 293] as const;
export const MIN_PASSWORD_LENGTH = 8;

export type Viewer = { id: string; name: string; role: 'student' | 'instructor'; method: 'chatgpt' | 'email' | 'password' | 'google' };
export type SessionInfo = { viewer: Viewer | null; emailSignIn: boolean; googleSignIn: boolean; chatGptSignIn?: boolean };

export type LearningEvent =
  | { type: 'visit'; section: KMeansSectionId }
  | { type: 'answer'; question: number; choice: number }
  | { type: 'video'; seconds: number[]; ended: boolean };

export type DemoLearningEvent = LearningEvent | { type: 'chapter'; path: string };

export type LearningSummary = {
  firstSeenAt: string;
  lastSeenAt: string;
  sections: number;
  watched: number;
  ended: boolean;
  answered: number;
  score: number;
};

export type LearnerSummary = LearningSummary & { id: string; name: string; email: string; emailVerified: boolean };
