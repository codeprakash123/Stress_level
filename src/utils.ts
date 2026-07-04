/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ClinicalAssessment } from "./types";

// PSS-10 Questions (Perceived Stress Scale)
export const PSS10_QUESTIONS = [
  {
    id: 1,
    question: "In the last month, how often have you been upset because of something that happened unexpectedly?",
    type: "normal"
  },
  {
    id: 2,
    question: "In the last month, how often have you felt that you were unable to control the important things in your life?",
    type: "normal"
  },
  {
    id: 3,
    question: "In the last month, how often have you felt nervous and stressed?",
    type: "normal"
  },
  {
    id: 4,
    question: "In the last month, how often have you felt confident about your ability to handle your personal problems?",
    type: "reversed"
  },
  {
    id: 5,
    question: "In the last month, how often have you felt that things were going your way?",
    type: "reversed"
  },
  {
    id: 6,
    question: "In the last month, how often have you found that you could not cope with all the things that you had to do?",
    type: "normal"
  },
  {
    id: 7,
    question: "In the last month, how often have you been able to control irritations in your life?",
    type: "reversed"
  },
  {
    id: 8,
    question: "In the last month, how often have you felt that you were on top of things?",
    type: "reversed"
  },
  {
    id: 9,
    question: "In the last month, how often have you been angered because of things that happened that were outside of your control?",
    type: "normal"
  },
  {
    id: 10,
    question: "In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?",
    type: "normal"
  }
];

export const SCORING_LABELS = [
  { value: 0, label: "Never" },
  { value: 1, label: "Almost Never" },
  { value: 2, label: "Sometimes" },
  { value: 3, label: "Fairly Often" },
  { value: 4, label: "Very Often" }
];

export function calculatePSS10Score(answers: Record<number, number>): {
  score: number;
  severity: "Low Stress" | "Moderate Stress" | "High Perceived Stress";
} {
  let total = 0;
  for (const q of PSS10_QUESTIONS) {
    const val = answers[q.id] ?? 0;
    if (q.type === "reversed") {
      total += (4 - val);
    } else {
      total += val;
    }
  }

  let severity: "Low Stress" | "Moderate Stress" | "High Perceived Stress" = "Low Stress";
  if (total >= 27) {
    severity = "High Perceived Stress";
  } else if (total >= 14) {
    severity = "Moderate Stress";
  }

  return { score: total, severity };
}

// Depressive Anxiety Stress Scale (DASS-21) - Stress Subscale Items
export const DASS21_STRESS_ITEMS = [
  { id: 1, question: "I found it hard to wind down." },
  { id: 2, question: "I tended to over-react to situations." },
  { id: 3, question: "I felt that I was using a lot of nervous energy." },
  { id: 4, question: "I found myself getting agitated." },
  { id: 5, question: "I found it difficult to tolerate interruptions to what I was doing." },
  { id: 6, question: "I was in a state of nervous tension." },
  { id: 7, question: "I found myself getting impatient when I was delayed in any way." }
];

export const DASS21_LABELS = [
  { value: 0, label: "Did not apply to me at all" },
  { value: 1, label: "Applied to me to some degree, or some of the time" },
  { value: 2, label: "Applied to me to a considerable degree, or a good part of time" },
  { value: 3, label: "Applied to me very much, or most of the time" }
];

export function calculateDASS21StressScore(answers: Record<number, number>): {
  score: number;
  severity: "Normal" | "Mild" | "Moderate" | "Severe" | "Extremely Severe";
} {
  let subtotal = 0;
  for (const item of DASS21_STRESS_ITEMS) {
    subtotal += (answers[item.id] ?? 0);
  }
  // DASS-21 needs to be multiplied by 2 to match full DASS-42 clinical standards
  const score = subtotal * 2;

  let severity: "Normal" | "Mild" | "Moderate" | "Severe" | "Extremely Severe" = "Normal";
  if (score >= 34) {
    severity = "Extremely Severe";
  } else if (score >= 26) {
    severity = "Severe";
  } else if (score >= 19) {
    severity = "Moderate";
  } else if (score >= 15) {
    severity = "Mild";
  }

  return { score, severity };
}

// Sample simulated medical anomaly profiles for clinicians
export const PATIENTS_DATABASE = [
  {
    id: "pat-1",
    name: "Eleanor Vance",
    age: 29,
    occupation: "Intensive Care Unit Nurse",
    currentStressIndex: 84,
    lastActive: "6 minutes ago",
    overallTrend: "declining" as const,
    riskFlag: true,
    notes: [
      "Patient reports symptoms of sensory overload.",
      "Bio-sensor alerts: Extreme Galvanic Skin Response spiking and persistent tachycardic episodes.",
      "CBT Journal analysis indicates high occupational self-criticism."
    ]
  },
  {
    id: "pat-2",
    name: "Marcus Wu",
    age: 41,
    occupation: "Subsea Structural Engineer",
    currentStressIndex: 61,
    lastActive: "35 minutes ago",
    overallTrend: "stable" as const,
    riskFlag: false,
    notes: [
      "Moderate stress indicators. Responsive to PMR (Progressive Muscle Relaxation).",
      "Sleeping hours improved over the weekend, but GSR conductance spikes during operational meetings."
    ]
  },
  {
    id: "pat-3",
    name: "Dominic Thorne",
    age: 34,
    occupation: "algorithmic Proprietary Trader",
    currentStressIndex: 91,
    lastActive: "Just now",
    overallTrend: "declining" as const,
    riskFlag: true,
    notes: [
      "CRITICAL: Baseline HRV dipped under 20ms during trading sessions.",
      "Extreme sleep interruption detected: under 4.2 hours per night averaged over 4 days.",
      "Journal entries describe panic-like hyper-alert states."
    ]
  },
  {
    id: "pat-4",
    name: "Dr. Clara Mendoza",
    age: 52,
    occupation: "Research Group Lead",
    currentStressIndex: 28,
    lastActive: "4 hours ago",
    overallTrend: "improving" as const,
    riskFlag: false,
    notes: [
      "Consistent low stress profile. Highly developed vagal tone. Daily restorative mindfulness practitioner."
    ]
  }
];

// Presets for breathing exercises
export const BREATHING_PRESETS = [
  {
    name: "Box Breathing (Navy SEALs Grounding)",
    inhale: 4,
    holdIn: 4,
    exhale: 4,
    holdOut: 4,
    desc: "Provides rapid stress de-escalation by regulating neural heart-rate coordination."
  },
  {
    name: "4-7-8 Somatic Release",
    inhale: 4,
    holdIn: 7,
    exhale: 8,
    holdOut: 0,
    desc: "Acts as a natural tranquilizer for the nervous system, helpful for fatigue or sleep latency."
  },
  {
    name: "Resonant Coherent Breathing",
    inhale: 5,
    holdIn: 0,
    exhale: 5,
    holdOut: 0,
    desc: "Balances sympathetic/parasympathetic response into optimal resonance at 6 breaths per minute."
  }
];

// Aesthetic color scales for stress mapping
export function getStressColor(score: number): string {
  if (score < 30) return "text-emerald-500 border-emerald-500 bg-emerald-500/10";
  if (score < 55) return "text-teal-500 border-teal-500 bg-teal-500/10";
  if (score < 78) return "text-amber-500 border-amber-500 bg-amber-500/10";
  return "text-rose-500 border-rose-500 bg-rose-500/10";
}

export function getStressGradient(score: number): string {
  if (score < 30) return "from-emerald-600 to-emerald-400";
  if (score < 55) return "from-teal-600 to-teal-400";
  if (score < 78) return "from-amber-600 to-amber-400";
  return "from-rose-600 to-rose-400";
}
