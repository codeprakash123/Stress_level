/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = "user" | "coach" | "researcher" | "clinician";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  age: number;
  gender: string;
  occupation: string;
  stressBaseLevel: "low" | "medium" | "high";
}

export interface MoodLog {
  id: string;
  date: string;
  score: number; // 1-5 (1: Terrible, 5: Fantastic)
  note: string;
  triggers: string[];
}

export interface SleepLog {
  id: string;
  date: string;
  durationHours: number;
  qualityScore: number; // 1-100
  deepSleepPercent: number;
}

export interface ActivityLog {
  id: string;
  date: string;
  steps: number;
  activeMinutes: number;
  caloriesBurned: number;
}

export interface ClinicalAssessment {
  id: string;
  date: string;
  type: "PSS-10" | "DASS-21";
  answers: Record<number, number>;
  score: number;
  severity: "Normal" | "Mild" | "Moderate" | "Severe" | "Extremely Severe";
}

export interface BiosensorData {
  heartRate: number; // bpm
  hrv: number;       // ms (Heart Rate Variability)
  gsr: number;       // μS (Galvanic Skin Response / Electrodermal Activity)
  skinTemp: number;  // °C
  respirationRate: number; // breaths per minute
}

export interface JournalAnalysis {
  id: string;
  date: string;
  text: string;
  stressScore: number; // 0 - 100
  sentiment: "Positive" | "Neutral" | "Negative" | "Anxious" | "Stressed" | "Exhausted" | "Calm";
  cognitiveTriggers: string[];
  physicalSymptomsMentioned: string[];
  aiAnalysis: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}

export interface MLPrediction {
  timestamp: string;
  stressScore: number; // 0 - 100
  classification: "Low Stress" | "Moderate Stress" | "High Stress" | "Chronic Burnout Risk";
  featureContributions: {
    feature: string;
    value: number;
    importance: number; // 0 - 1
    contributionType: "elevates" | "reduces" | "neutral";
    desc: string;
  }[];
  confidence: number; // percent
}

export interface ClientProfile {
  id: string;
  name: string;
  age: number;
  occupation: string;
  currentStressIndex: number;
  lastActive: string;
  overallTrend: "improving" | "stable" | "declining";
  riskFlag: boolean;
  notes: string[];
}

export interface PopulationStressStats {
  occupations: { name: string; count: number; avgStress: number }[];
  sleepVsStress: { sleepRange: string; avgStress: number }[];
  hrvVsStress: { hrvRange: string; avgStress: number }[];
  severityDist: { name: string; percentage: number; color: string }[];
}
