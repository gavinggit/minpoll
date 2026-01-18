/**
 * 1minpoll - Data-Driven Survey Schema
 * Project: minpoll (1minpoll)
 */

export type SurveyStepType = 'choice' | 'text' | 'rating';

export interface SurveyOption {
  label: string;
  value: string | number;
}

export interface SurveyStep {
  id: string;
  type: SurveyStepType;
  question: string;
  options?: SurveyOption[]; // Required if type is 'choice'
  placeholder?: string;    // Used for 'text' type
  required?: boolean;
}

export interface SurveyConfig {
  id: string;
  version: string;
  title: string;
  description: string;
  steps: SurveyStep[];
  active: boolean;
  metadata?: {
    author?: string;
    createdAt?: any; // Firestore Timestamp
  };
}

export interface SurveyResponse {
  surveyId: string;
  version: string;
  userId: string;
  results: Record<string, string | number>; // Map of step.id -> user value
  timestamp: any; // Firestore ServerTimestamp
  platform: 'android' | 'ios';
}