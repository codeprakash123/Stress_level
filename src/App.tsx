/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import Header from "./components/Header";
import BiosensorSimulator from "./components/BiosensorSimulator";
import { 
  UserRole, 
  BiosensorData, 
  MLPrediction, 
  JournalAnalysis, 
  ClinicalAssessment,
  ChatMessage,
  ClientProfile
} from "./types";
import { 
  PSS10_QUESTIONS, 
  SCORING_LABELS, 
  calculatePSS10Score,
  DASS21_STRESS_ITEMS,
  DASS21_LABELS,
  calculateDASS21StressScore,
  PATIENTS_DATABASE,
  BREATHING_PRESETS,
  getStressColor,
  getStressGradient
} from "./utils";
import { 
  Activity, 
  TrendingUp, 
  Heart, 
  Users, 
  BrainCircuit, 
  FileText, 
  ShieldAlert, 
  CheckCircle, 
  ChevronRight, 
  Sparkles, 
  Send,
  UserPlus,
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  Cpu,
  RefreshCw,
  Plus,
  Trash2,
  Lock,
  LockKeyhole
} from "lucide-react";

export default function App() {
  // Global Roles and Routing
  const [role, setRole] = useState<UserRole>("user");
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // User Dashboard State
  const [prediction, setPrediction] = useState<MLPrediction | null>(null);
  const [rawBio, setRawBio] = useState<BiosensorData & { sleepHours: number; activeMinutes: number }>({
    heartRate: 72,
    hrv: 55,
    gsr: 2.5,
    skinTemp: 36.5,
    respirationRate: 14,
    sleepHours: 7.2,
    activeMinutes: 45
  });

  // Smartwatch pairing state
  const [isPaired, setIsPaired] = useState<boolean>(true);

  // Journaling state
  const [journalText, setJournalText] = useState<string>("");
  const [journalAnalyses, setJournalAnalyses] = useState<JournalAnalysis[]>([
    {
      id: "journal-initial",
      date: "2026-06-03",
      text: "I feel completely swamped with our upcoming software release. I've been staying up late fixing bugs and my jaw has been so tight. I keep worrying that if I don't get this done, the team will think I'm unqualified.",
      stressScore: 78,
      sentiment: "Stressed",
      cognitiveTriggers: ["Workload", "Imposter Syndrome", "High Expectations"],
      physicalSymptomsMentioned: ["Muscle tension", "Fatigue", "Insomnia"],
      aiAnalysis: "The entry reveals strong signs of performance anxiety, coupled with physical manifestations (jaw tightness). **Coping Guidance**: 1. *Cognitive Reframing*: Challenge the all-or-nothing belief that not finishing perfectly implies incompetence. 2. *Somatic Anchor*: Set an hourly reminder to release your jaw and drop your shoulders for 3 seconds."
    }
  ]);
  const [analyzingJournal, setAnalyzingJournal] = useState<boolean>(false);
  const [journalError, setJournalError] = useState<string | null>(null);

  // Core Breathing State Machine
  const [breathingPresetIdx, setBreathingPresetIdx] = useState<number>(0);
  const [breathingPhase, setBreathingPhase] = useState<"Inhale" | "Hold (In)" | "Exhale" | "Hold (Out)" | "Ready">("Ready");
  const [breathTimer, setBreathTimer] = useState<number>(0);
  const [isBreathingActive, setIsBreathingActive] = useState<boolean>(false);
  const [breathingCompletedCycles, setBreathingCompletedCycles] = useState<number>(0);
  const breathingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // AI Chat Coach state
  const [chatInput, setChatInput] = useState<string>("");
  const [chats, setChats] = useState<ChatMessage[]>([
    {
      id: "c-1",
      sender: "ai",
      text: "Hello, I am your mindfulness and somatic coach. Whenever you feel overwhelmed, write to me. How is your day currently landing inside your body?",
      timestamp: "14:32:00"
    }
  ]);
  const [chatLoading, setChatLoading] = useState<boolean>(false);

  // Coach/Therapist State
  const [clients, setClients] = useState<ClientProfile[]>(PATIENTS_DATABASE);
  const [selectedClientId, setSelectedClientId] = useState<string>("pat-1");
  const [newNote, setNewNote] = useState<string>("");

  // Scholar/Researcher State
  const [statsData, setStatsData] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState<boolean>(false);

  // Clinical Survey/Assessment Hub State
  const [surveyType, setSurveyType] = useState<"PSS-10" | "DASS-21">("PSS-10");
  const [pssAnswers, setPssAnswers] = useState<Record<number, number>>({});
  const [dassAnswers, setDassAnswers] = useState<Record<number, number>>({});
  const [surveyResult, setSurveyResult] = useState<{ score: number; severity: string } | null>(null);
  const [assessmentHistory, setAssessmentHistory] = useState<any[]>([
    { date: "2026-05-15", type: "PSS-10", score: 28, severity: "High Perceived Stress" },
    { date: "2026-05-29", type: "DASS-21", score: 18, severity: "Moderate" }
  ]);

  // General Dashboard Simulation Logs (Super Admin)
  const [adminLogs, setAdminLogs] = useState<any[]>([
    { id: "log-1", time: "14:33:04", service: "Kafka Producer", message: "Successfully published physiological stream payload to ingestion topic 'wearables-raw'", status: "success" },
    { id: "log-2", time: "14:34:10", service: "ML Core", message: "Inference computed successfully via Random Forest regressor ensemble.", status: "success" },
    { id: "log-3", time: "14:35:18", service: "Auth Watcher", message: "SAML SSO identity provider check: 200 OK — Role 'Practitioner' granted securely", status: "success" }
  ]);

  const activeClient = clients.find(c => c.id === selectedClientId) || clients[0];

  // Load Researcher Stats
  const fetchResearcherStats = async () => {
    setStatsLoading(true);
    try {
      const res = await fetch("/api/research-stats");
      if (res.ok) {
        const data = await res.json();
        setStatsData(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    if (role === "researcher") {
      fetchResearcherStats();
    }
  }, [role]);

  // Handle Refreshing all background metrics
  const triggerGlobalRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      // Randomize log entries slightly
      const newLog = {
        id: `log-${Date.now()}`,
        time: new Date().toISOString().substring(11, 19),
        service: "Redis Syncer",
        message: "Refreshed stress caching layers. Invalidation pipeline complete.",
        status: "success"
      };
      setAdminLogs(prev => [newLog, ...prev.slice(0, 4)]);
      
      if (role === "researcher") {
        fetchResearcherStats();
      }
    }, 800);
  };

  // Breathing Loop Implementation
  useEffect(() => {
    if (!isBreathingActive) {
      if (breathingIntervalRef.current) clearInterval(breathingIntervalRef.current);
      setBreathingPhase("Ready");
      setBreathTimer(0);
      return;
    }

    const preset = BREATHING_PRESETS[breathingPresetIdx];
    
    // Cycle setup: Inhale -> HoldIn -> Exhale -> HoldOut
    const cycleDurations = [
      { phase: "Inhale" as const, duration: preset.inhale },
      { phase: "Hold (In)" as const, duration: preset.holdIn },
      { phase: "Exhale" as const, duration: preset.exhale },
      { phase: "Hold (Out)" as const, duration: preset.holdOut }
    ].filter(step => step.duration > 0);

    let currentStepIdx = 0;
    setBreathingPhase(cycleDurations[currentStepIdx].phase);
    setBreathTimer(cycleDurations[currentStepIdx].duration);

    breathingIntervalRef.current = setInterval(() => {
      setBreathTimer(prev => {
        if (prev <= 1) {
          // Progress to next phase
          currentStepIdx = (currentStepIdx + 1) % cycleDurations.length;
          if (currentStepIdx === 0) {
            setBreathingCompletedCycles(c => c + 1);
          }
          setBreathingPhase(cycleDurations[currentStepIdx].phase);
          return cycleDurations[currentStepIdx].duration;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (breathingIntervalRef.current) clearInterval(breathingIntervalRef.current);
    };
  }, [isBreathingActive, breathingPresetIdx]);

  // Submit Journal to API
  const handleSubmitJournal = async () => {
    if (!journalText.trim()) return;
    setAnalyzingJournal(true);
    setJournalError(null);
    try {
      const resp = await fetch("/api/analyze-journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: journalText })
      });
      if (!resp.ok) {
        throw new Error("CBT Server Journal parsing collapsed.");
      }
      const parsedAnalysis = await resp.json() as JournalAnalysis;
      setJournalAnalyses(prev => [parsedAnalysis, ...prev]);
      setJournalText("");
    } catch (err: any) {
      setJournalError(err.message || "Unknown cognitive parser error.");
    } finally {
      setAnalyzingJournal(false);
    }
  };

  // Pre-load a journal sample helper
  const handleLoadSampleJournal = (sample: string) => {
    setJournalText(sample);
  };

  // Submit Chat Message to Coach API
  const handleSendChatMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: chatInput,
      timestamp: new Date().toISOString().substring(11, 19)
    };
    
    const updatedChats = [...chats, userMsg];
    setChats(updatedChats);
    setChatInput("");
    setChatLoading(true);

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedChats })
      });
      if (!resp.ok) {
        throw new Error("Therapy service unavailable.");
      }
      const data = await resp.json();
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "ai",
        text: data.reply,
        timestamp: new Date().toISOString().substring(11, 19)
      };
      setChats(prev => [...prev, aiMsg]);
    } catch (err) {
      const aiErrorMsg: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        sender: "ai",
        text: "My apologies. I had trouble connecting to our neural calming service. Remember to drop your shoulders, breathe, and grounding yourself in this present moment.",
        timestamp: new Date().toISOString().substring(11, 19)
      };
      setChats(prev => [...prev, aiErrorMsg]);
    } finally {
      setChatLoading(false);
    }
  };

  // Add notes to Practitioner Clients
  const handleAddClientNote = () => {
    if (!newNote.trim()) return;
    setClients(prev => prev.map(c => {
      if (c.id === selectedClientId) {
        return {
          ...c,
          notes: [newNote, ...c.notes]
        };
      }
      return c;
    }));
    setNewNote("");
  };

  // Clean / Clear clinician client notes
  const handleDeleteClientNotes = () => {
    setClients(prev => prev.map(c => {
      if (c.id === selectedClientId) {
        return { ...c, notes: [] };
      }
      return c;
    }));
  };

  // Clinical Survey handler
  const handleScoreSurvey = () => {
    if (surveyType === "PSS-10") {
      const answeredCount = Object.keys(pssAnswers).length;
      if (answeredCount < PSS10_QUESTIONS.length) {
        alert(`Please respond to all ${PSS10_QUESTIONS.length} assessment fields to compile diagnostics.`);
        return;
      }
      const result = calculatePSS10Score(pssAnswers);
      setSurveyResult(result);
      setAssessmentHistory(prev => [
        { date: new Date().toISOString().split("T")[0], type: "PSS-10", score: result.score, severity: result.severity },
        ...prev
      ]);
    } else {
      const answeredCount = Object.keys(dassAnswers).length;
      if (answeredCount < DASS21_STRESS_ITEMS.length) {
        alert(`Please respond to all ${DASS21_STRESS_ITEMS.length} clinical indicators to compile diagnostics.`);
        return;
      }
      const result = calculateDASS21StressScore(dassAnswers);
      setSurveyResult(result);
      setAssessmentHistory(prev => [
        { date: new Date().toISOString().split("T")[0], type: "DASS-21", score: result.score, severity: result.severity },
        ...prev
      ]);
    }
  };

  const handleResetSurvey = () => {
    setPssAnswers({});
    setDassAnswers({});
    setSurveyResult(null);
  };

  // Simple wave simulation helper for electrodermal graph representation
  const renderInteractiveGSRWave = () => {
    const points = [];
    const amplitude = rawBio.gsr * 8 + 3;
    const frequency = rawBio.heartRate / 35;
    for (let i = 0; i <= 300; i += 5) {
      const y = 45 + Math.sin((i / 20) * frequency) * amplitude + (Math.random() * 2);
      points.push(`${i},${y}`);
    }
    return points.join(" ");
  };

  return (
    <div className="min-h-screen bg-gray-50/50 pb-16 text-gray-800">
      {/* Header Utilities */}
      <Header 
        currentRole={role} 
        onChangeRole={setRole} 
        geminiActive={true}
        onRefreshData={triggerGlobalRefresh}
        isRefreshing={isRefreshing}
      />

      {/* Primary Container Layout */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        
        {/* Banner Alert if API key is mock */}
        <div className="mb-6 rounded-xl border border-teal-100 bg-teal-50/40 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-teal-100 p-2 text-teal-800 shrink-0">
                <BrainCircuit className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-teal-900">Adaptive Stress Diagnostics System Core Connected</h4>
                <p className="text-xs text-teal-700 mt-0.5">
                  Powered by a background Random Forest regression pipeline and standard Google Gemini 3.5 LLMs.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
              <span className="font-mono text-[10px] uppercase font-bold text-teal-800">Telemetry: Online</span>
            </div>
          </div>
        </div>

        {/* ==============================================
            ROLE 1: SELF-GUIDED USER MONITORING DASHBOARD 
            ============================================== */}
        {role === "user" && (
          <div className="space-y-8">
            {/* Wearable Simulation & Live Inference Block */}
            <BiosensorSimulator 
              onPredictionChange={setPrediction}
              onRawDataChange={setRawBio}
            />

            {/* Twin Layout: Somatic Breathing & Realtime Biofeedback Waves */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Cardiac & Galvanic Live Waveforms Visualizer */}
              <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold tracking-tight text-gray-900 uppercase flex items-center gap-2">
                      <Activity className="h-4 w-4 text-emerald-500 animate-pulse" />
                      Dynamic Electrodermal & Autonomic Feedback
                    </h3>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setIsPaired(!isPaired)}
                        className={`text-[10px] font-mono px-2 py-0.5 rounded transition-all ${
                          isPaired ? "bg-emerald-50 text-emerald-700 font-semibold" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {isPaired ? "● Smartwatch Linked" : "○ Connect Wearable"}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mb-6 font-sans">
                    Real-time SVG oscilloscope tracking variations in Sympathetic Arousal (using GSR & Respiration rates).
                  </p>
                </div>

                <div className="bg-gray-950 p-4 rounded-xl border border-gray-900 font-mono text-[10px] text-emerald-400 space-y-4 mb-4">
                  <div>
                    <div className="flex justify-between text-[11px] text-gray-400 mb-1">
                      <span>BIOFEEDBACK CONDUCTANCE SIGNAL (EDA)</span>
                      <span className="text-emerald-300 font-bold animate-pulse">{rawBio.gsr.toFixed(2)} μS</span>
                    </div>
                    {/* Live Wave SVG */}
                    <div className="h-16 w-full relative bg-gray-900 rounded border border-gray-800 overflow-hidden">
                      <svg className="w-full h-full" viewBox="0 0 300 90" preserveAspectRatio="none">
                        <polyline 
                          fill="none" 
                          stroke="#10b981" 
                          strokeWidth="2.5" 
                          points={renderInteractiveGSRWave()} 
                        />
                      </svg>
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-gray-900/50" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-gray-300">
                    <div className="p-2 rounded bg-gray-900 border border-gray-800">
                      <span className="block text-[8px] text-gray-500">RESPI-RATE</span>
                      <span className="text-xs text-emerald-400 font-mono font-bold">{rawBio.respirationRate}/min</span>
                    </div>
                    <div className="p-2 rounded bg-gray-900 border border-gray-800">
                      <span className="block text-[8px] text-gray-500">THERMOTECH</span>
                      <span className="text-xs text-teal-400 font-mono font-bold">{rawBio.skinTemp.toFixed(1)}°C</span>
                    </div>
                    <div className="p-2 rounded bg-gray-900 border border-gray-800">
                      <span className="block text-[8px] text-gray-500">HEART INTER</span>
                      <span className="text-xs text-indigo-400 font-mono font-bold">{rawBio.heartRate} bpm</span>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-gray-500 border-t border-gray-50 pt-3 flex items-center gap-1.5">
                  <CheckCircle className="h-3 w-3 text-emerald-500" />
                  <span>Autonomic indices are computed locally on biosensor feedback every 360ms.</span>
                </div>
              </div>

              {/* Respiratory Regulation Engine (Somatic Breathing Bubble) */}
              <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold tracking-tight text-gray-900 uppercase flex items-center gap-2">
                      <Heart className="h-4 w-4 text-rose-500" />
                      Guided Somatic Respiration Regulator
                    </h3>
                    <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                      Autonomic Calibration
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mb-6 leading-relaxed">
                    Select a breathing sequence to calm the amygdala, lower blood pressure, and elevate cardiac HRV metrics.
                  </p>
                </div>

                {/* Breathing Space */}
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100/50 flex flex-col md:flex-row items-center gap-6 mb-4">
                  {/* Visual Bubble */}
                  <div className="relative flex items-center justify-center w-28 h-28 bg-white rounded-full border border-gray-100 shadow-inner">
                    <div 
                      className={`absolute rounded-full transition-all duration-1000 ${
                        breathingPhase === "Inhale" 
                          ? "bg-teal-500/30 scale-100 w-24 h-24" 
                          : breathingPhase === "Hold (In)" 
                          ? "bg-indigo-500/35 scale-105 w-26 h-26 border border-indigo-300"
                          : breathingPhase === "Exhale" 
                          ? "bg-teal-400/20 scale-75 w-16 h-16"
                          : "bg-gray-200/50 scale-50 w-12 h-12"
                      }`}
                    />
                    <div className="z-10 text-center">
                      <span className="block font-mono text-[10px] text-gray-400 uppercase tracking-widest leading-none">Phase</span>
                      <span className="block text-sm font-bold text-gray-900 leading-tight">{breathingPhase}</span>
                      {isBreathingActive && (
                        <span className="inline-block mt-0.5 font-mono text-xs font-semibold text-indigo-600">
                          {breathTimer}s
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Program selection and info */}
                  <div className="flex-1 space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Respiration Preset
                      </label>
                      <select 
                        value={breathingPresetIdx}
                        onChange={(e) => {
                          setBreathingPresetIdx(Number(e.target.value));
                          setIsBreathingActive(false);
                          setBreathingCompletedCycles(0);
                        }}
                        className="w-full text-xs font-medium border border-gray-200 rounded-lg p-2 bg-white"
                      >
                        {BREATHING_PRESETS.map((bp, i) => (
                          <option key={bp.name} value={i}>{bp.name}</option>
                        ))}
                      </select>
                    </div>
                    <p className="text-[11px] text-gray-500 leading-normal">
                      {BREATHING_PRESETS[breathingPresetIdx].desc}
                    </p>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => setIsBreathingActive(!isBreathingActive)}
                        className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          isBreathingActive 
                            ? "bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
                            : "bg-teal-600 hover:bg-teal-700 text-white shadow-sm"
                        }`}
                      >
                        {isBreathingActive ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        {isBreathingActive ? "Pause Flow" : "Start Exercise"}
                      </button>

                      <button
                        onClick={() => {
                          setIsBreathingActive(false);
                          setBreathingCompletedCycles(0);
                          setBreathingPhase("Ready");
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-500 transition-colors"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>

                      <span className="font-mono text-[10px] text-gray-400 ml-auto">
                        Cycles Completed: <strong className="text-gray-800">{breathingCompletedCycles}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-gray-500 border-t border-gray-50 pt-3">
                  Align breathing cycles with visual swells to stimulate vagal cranial nerves.
                </div>
              </div>

            </div>

            {/* Twin Layout: Cognitive Writing (Journal) & AI Chat Companion */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* CBT Sentiment journaling Analyzer */}
              <div className="lg:col-span-7 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold tracking-tight text-gray-900 uppercase flex items-center gap-2">
                      <BookOpen className="h-4. text-teal-600" />
                      Somatic & CBT Journaling Node
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                      <Sparkles className="h-2.5 w-2.5" />
                      Gemini Cognitive Analytics
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mb-4 leading-normal">
                    Assess cognitive distortions within journaling blocks. Submit your narrative to run professional NLP stress index and somatic recovery mapping on server.
                  </p>

                  {/* Preloaded therapeutic triggers */}
                  <div className="mb-4">
                    <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Load Clinical Prompt Scenarios</span>
                    <div className="flex flex-wrap gap-1.5">
                      <button 
                        onClick={() => handleLoadSampleJournal("I've been feeling deeply exhausted lately. Working 14-hour nursing shifts is wearing me down. I feel tension across my shoulder blades and keep worrying I will overlook a medicine dose due to fatigue.")}
                        className="text-[10px] border border-gray-100 hover:border-teal-500 rounded bg-gray-50 hover:bg-white px-2 py-1 text-gray-600 text-left"
                      >
                        👩‍⚕️ Healthcare Shift Exhaustion
                      </button>
                      <button 
                        onClick={() => handleLoadSampleJournal("Everyone at the firm is incredibly talented, and I feel like an imposter. I've been staying up until 3 AM over-preparing each spreadsheet. If I make even a single mistake, I fear the board will figure out I don't belong.")}
                        className="text-[10px] border border-gray-100 hover:border-teal-500 rounded bg-gray-50 hover:bg-white px-2 py-1 text-gray-600 text-left"
                      >
                        🚀 Startup Imposter Stress
                      </button>
                    </div>
                  </div>

                  {/* Textarea writing area */}
                  <div className="relative">
                    <textarea 
                      value={journalText}
                      onChange={(e) => setJournalText(e.target.value)}
                      placeholder="Translate your current mental climate into words. Mention physical stress cues, worries, or exhaustion..."
                      className="w-full min-h-[140px] text-xs leading-relaxed border border-gray-200 rounded-xl p-3.5 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 bg-gray-50/20"
                    />
                    
                    {journalError && (
                      <p className="absolute bottom-2 left-2 text-[10px] text-rose-600 font-medium">
                        ⚠️ Need API Key configured to activate Gemini analyses.
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-[10px] text-gray-400">
                    Characters: {journalText.length} | Secure HIPAA/GDPR Compliant
                  </span>
                  <button 
                    onClick={handleSubmitJournal}
                    disabled={analyzingJournal || !journalText.trim()}
                    className="flex items-center gap-1.5 px-4.5 py-2 rounded-xl text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:bg-gray-100 disabled:text-gray-400 transition-all shadow-sm"
                  >
                    {analyzingJournal && <RefreshCw className="h-3 w-3 animate-spin" />}
                    Analyze Cognitive Block
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Historic Journal Entries and Analyses (Scrollable) */}
                <div className="mt-6 border-t border-gray-100 pt-5 space-y-4 max-h-[300px] overflow-y-auto pr-1">
                  <h4 className="text-xs font-bold text-gray-750 uppercase tracking-widest">
                    Cognitive Reframing Registry ({journalAnalyses.length})
                  </h4>

                  {journalAnalyses.map((ja) => (
                    <div key={ja.id} className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 space-y-3 test-journal-card">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-150 pb-2">
                        <span className="font-mono text-[10px] text-gray-500">{ja.date} Log</span>
                        <div className="flex gap-1">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${getStressColor(ja.stressScore)}`}>
                            Stress Score: {ja.stressScore}
                          </span>
                          <span className="text-[10px] bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-full font-semibold">
                            Sentiment: {ja.sentiment}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-gray-600 italic">"{ja.text}"</p>

                      <div className="grid grid-cols-2 gap-3 text-[11px]">
                        <div>
                          <span className="block font-semibold text-gray-700 mb-0.5">Cognitive Triggers:</span>
                          <div className="flex flex-wrap gap-1">
                            {ja.cognitiveTriggers.map(t => (
                              <span key={t} className="bg-amber-50 text-amber-700 rounded px-1.5 py-0.5 text-[9px] font-medium border border-amber-100">
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div>
                          <span className="block font-semibold text-gray-700 mb-0.5">Physical Symptoms:</span>
                          <div className="flex flex-wrap gap-1">
                            {ja.physicalSymptomsMentioned.map(ps => (
                              <span key={ps} className="bg-rose-50 text-rose-750 rounded px-1.5 py-0.5 text-[9px] font-medium border border-rose-100">
                                {ps}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* AI Counselor Response */}
                      <div className="p-3 bg-white rounded-lg border border-gray-150/60 text-[11px] leading-relaxed text-gray-750">
                        <span className="font-semibold text-teal-700 block mb-1">💡 Somatic Recovery Plan:</span>
                        <p className="whitespace-pre-line">{ja.aiAnalysis}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Empathic Live Chat Coach */}
              <div className="lg:col-span-5 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm flex flex-col justify-between min-h-[460px]">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold tracking-tight text-gray-900 uppercase flex items-center gap-2">
                      <BrainCircuit className="h-4.5 w-4.5 text-indigo-500 animate-pulse" />
                      Live AI Calm Companion
                    </h3>
                    <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
                  </div>
                  <p className="text-xs text-gray-500 mb-4 leading-normal">
                    A somatic practitioner offering immediate breathing guidance, grounding practices, and support during acute panic episodes.
                  </p>
                </div>

                {/* Message display container */}
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 h-64 overflow-y-auto mb-4 space-y-3.5 flex flex-col">
                  {chats.map((c) => {
                    const isUser = c.sender === "user";
                    return (
                      <div 
                        key={c.id} 
                        className={`max-w-[85%] rounded-xl p-3 text-xs leading-relaxed ${
                          isUser 
                            ? "bg-indigo-600 text-white self-end rounded-br-none" 
                            : "bg-white text-gray-850 self-start rounded-bl-none border border-gray-150/60"
                        }`}
                      >
                        <p>{c.text}</p>
                        <span className={`block text-[8px] mt-1.5 font-mono ${isUser ? "text-indigo-200 text-right" : "text-gray-400"}`}>
                          {c.timestamp} • {isUser ? "You" : "Therapist"}
                        </span>
                      </div>
                    );
                  })}
                  {chatLoading && (
                    <div className="bg-white border border-gray-100 self-start rounded-xl rounded-bl-none p-3 max-w-[80%] flex items-center gap-2 text-[11px] text-gray-400">
                      <div className="flex space-x-1">
                        <div className="h-1.5 w-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <div className="h-1.5 w-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <div className="h-1.5 w-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                      <span>Formulating somatic cues...</span>
                    </div>
                  )}
                </div>

                {/* Recommended inputs click tags */}
                <div className="mb-3">
                  <span className="block text-[8px] font-bold text-gray-400 uppercase tracking-widest mb-1">Quick Calming Questions</span>
                  <div className="flex flex-wrap gap-1">
                    <button 
                      onClick={() => setChatInput("I feel high anxiety rising in my chest. Can you prompt a rapid breathing cycle?")}
                      className="text-[10px] bg-slate-50 border border-gray-100 hover:border-indigo-400 px-2 py-0.5 rounded text-gray-600 text-left"
                    >
                      🫁 Ground chest pressure
                    </button>
                    <button 
                      onClick={() => setChatInput("I'm suffering from burnout-driven writer's block. Help me split this up.")}
                      className="text-[10px] bg-slate-50 border border-gray-100 hover:border-indigo-400 px-2 py-0.5 rounded text-gray-600 text-left"
                    >
                      🤯 Break burnout block
                    </button>
                  </div>
                </div>

                {/* Input row */}
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendChatMessage()}
                    placeholder="Breathe... ask for immediate muscle release cues"
                    className="flex-1 text-xs border border-gray-200 rounded-xl px-3 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <button 
                    onClick={handleSendChatMessage}
                    disabled={!chatInput.trim() || chatLoading}
                    className="h-10 w-10 flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-100 text-white disabled:text-gray-400 rounded-xl transition-colors shadow-sm"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==============================================
            ROLE 2: WELLNESS COACH / CLINICAL PORTAL VIEW
            ============================================== */}
        {role === "coach" && (
          <div className="space-y-8">
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-gray-50 pb-5">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Users className="h-5. w-5. text-indigo-600" />
                    Mental Wellness Practitioner Operations Portal
                  </h2>
                  <p className="text-xs text-gray-500">
                    Directory metrics across assigned high-stress occupational program rosters.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => alert("Simulated: Active SSO integration securely connected to directory roster providers.")}
                    className="flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-colors border border-indigo-100/40"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Enlist New Client
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Active clients directory */}
                <div className="lg:col-span-5 space-y-3.5">
                  <span className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Assigned Wellness Roster
                  </span>

                  <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                    {clients.map((c) => {
                      const selected = c.id === selectedClientId;
                      return (
                        <div 
                          key={c.id}
                          onClick={() => setSelectedClientId(c.id)}
                          className={`p-4 rounded-xl border transition-all cursor-pointer text-left ${
                            selected 
                              ? "bg-indigo-50/50 border-indigo-200 ring-1 ring-indigo-100" 
                              : "bg-white border-gray-100 hover:border-indigo-100 hover:bg-gray-50/30"
                          }`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="text-sm font-bold text-gray-900">{c.name}</h4>
                              <span className="text-[10px] text-gray-500">{c.occupation} • Age {c.age}</span>
                            </div>
                            
                            {/* Current Stress Level */}
                            <span className={`text-xs px-2 py-0.5 rounded font-mono font-bold ${getStressColor(c.currentStressIndex)}`}>
                              Index: {c.currentStressIndex}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-gray-400 pt-1.5 border-t border-gray-50">
                            <span>Last Active: {c.lastActive}</span>
                            <div className="flex items-center gap-1.5 font-medium">
                              <span className={`h-1.5 w-1.5 rounded-full ${
                                c.overallTrend === "improving" ? "bg-emerald-500" : c.overallTrend === "stable" ? "bg-teal-500" : "bg-rose-500"
                              }`} />
                              <span className="capitalize">{c.overallTrend}</span>
                              {c.riskFlag && (
                                <span className="bg-rose-100 text-rose-700 font-bold px-1 rounded-[3px] text-[8px] border border-rose-200">
                                  RISK
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Client notebook & logs */}
                <div className="lg:col-span-7 rounded-xl bg-gray-50/60 p-5 border border-gray-150/40 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-4 border-b border-gray-150 pb-3">
                      <div>
                        <span className="text-[10px] text-indigo-600 font-mono uppercase tracking-widest font-semibold block mb-0.5">
                          Therapeutic Workspace
                        </span>
                        <h3 className="text-base font-bold text-gray-900 leading-tight">
                          Clinical Records — {activeClient.name}
                        </h3>
                      </div>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${getStressColor(activeClient.currentStressIndex)}`}>
                        Average Sympathetic Tension: {activeClient.currentStressIndex}%
                      </span>
                    </div>

                    {/* Quick profile facts */}
                    <div className="grid grid-cols-2 gap-4 text-xs mb-6">
                      <div className="bg-white p-3 rounded-lg border border-gray-100">
                        <span className="text-gray-400 block text-[9px] uppercase tracking-wider mb-1">Occupation</span>
                        <span className="font-semibold text-gray-800">{activeClient.occupation}</span>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-gray-100">
                        <span className="text-gray-400 block text-[9px] uppercase tracking-wider mb-1">Roster Flag Status</span>
                        <span className={`font-semibold ${activeClient.riskFlag ? "text-rose-600 font-bold" : "text-emerald-600"}`}>
                          {activeClient.riskFlag ? "⚠️ Active Autonomic Anomaly" : "✓ Normal Variance"}
                        </span>
                      </div>
                    </div>

                    {/* Chronological clinical suggestions log */}
                    <div className="space-y-3 mb-6">
                      <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        Counseling Progress Narrative Logs
                      </span>

                      <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                        {activeClient.notes.map((n, idx) => (
                          <div key={idx} className="bg-white p-3.5 rounded-lg border border-gray-150 text-xs leading-relaxed text-gray-750">
                            {n}
                          </div>
                        ))}
                        {activeClient.notes.length === 0 && (
                          <p className="text-xs text-center text-gray-400 py-6">No historical notes registered. Use input box below to formulate diagnostics.</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Add note input area */}
                  <div className="space-y-3">
                    <textarea 
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder={`Document diagnostic remarks, recommended audio tracks, or therapeutic behavioral therapy adjustments for ${activeClient.name}...`}
                      className="w-full text-xs border border-gray-200 bg-white rounded-xl p-3.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <div className="flex justify-between items-center">
                      <button 
                        onClick={handleDeleteClientNotes}
                        disabled={activeClient.notes.length === 0}
                        className="flex items-center gap-1 text-[10px] font-semibold text-gray-400 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                        Clear Client Notes Archive
                      </button>
                      <button 
                        onClick={handleAddClientNote}
                        disabled={!newNote.trim()}
                        className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 text-white disabled:text-gray-400 text-xs font-semibold px-4 py-1.5 rounded-lg transition-all shadow-sm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Document Session Entry
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* ==============================================
            ROLE 3: RESEARCH LAB & POPULATION DISTRIBUTION
            ============================================== */}
        {role === "researcher" && (
          <div className="space-y-8 animate-fade-in">
            {/* Epidemological graphs and stats view */}
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-gray-50 pb-5">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-indigo-600" />
                    Population Biometrics & Epidemiological Research Lab
                  </h2>
                  <p className="text-xs text-gray-500">
                    Aggregated statistical plots measuring correlations between sleep, HRV intervals, and occupational tension.
                  </p>
                </div>
                <button
                  onClick={fetchResearcherStats}
                  disabled={statsLoading}
                  className="flex items-center gap-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 px-3.5 py-1.5 text-xs text-gray-600 hover:text-gray-900 font-semibold"
                >
                  <RefreshCw className={`h-3 w-3 ${statsLoading ? "animate-spin" : ""}`} />
                  Re-Index Dataset
                </button>
              </div>

              {statsLoading ? (
                <div className="flex h-64 flex-col items-center justify-center space-y-3 text-gray-400">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
                  <span className="text-xs">Gathering demographic biometrics...</span>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Visual Top row: Severity Distribution */}
                  <div className="p-5 rounded-xl bg-gray-50/50 border border-gray-150/40">
                    <h3 className="text-xs font-bold text-gray-750 uppercase tracking-widest mb-4">
                      Roster Stress Severity Index Distribution (N = 1,400)
                    </h3>
                    <div className="flex h-6 rounded-full overflow-hidden mb-3">
                      <div className="bg-emerald-500 w-[28%] flex items-center justify-center text-[10px] text-white font-bold h-full">28% Normal</div>
                      <div className="bg-teal-500 w-[22%] flex items-center justify-center text-[10px] text-white font-bold h-full">22% Mild</div>
                      <div className="bg-amber-500 w-[25%] flex items-center justify-center text-[10px] text-white font-bold h-full">25% Mod</div>
                      <div className="bg-orange-500 w-[17%] flex items-center justify-center text-[10px] text-white font-bold h-full">17% Sev</div>
                      <div className="bg-rose-500 w-[8%] flex items-center justify-center text-[10px] text-white font-bold h-full">8% Ext</div>
                    </div>
                    <div className="flex justify-center flex-wrap gap-4 text-[10px] text-gray-500">
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 bg-emerald-500 rounded" /> Normal (0-14 score)</span>
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 bg-teal-500 rounded" /> Mild (15-18)</span>
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 bg-amber-500 rounded" /> Moderate (19-25)</span>
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 bg-orange-500 rounded" /> Severe (26-33)</span>
                      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 bg-rose-500 rounded" /> Extremely Severe (34+)</span>
                    </div>
                  </div>

                  {/* SVG Regression plots */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    
                    {/* Bivariate Regression: Sleep Duration vs Stress */}
                    <div className="p-5 rounded-xl border border-gray-100 bg-white shadow-sm flex flex-col justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                          Correlation: Rest Duration vs Stress Score
                        </h4>
                        <p className="text-[10px] text-gray-400 mb-4">
                          Linear fit model shows a strong inverse coefficient (r = -0.76).
                        </p>
                      </div>

                      {/* Interactive SVG Diagram */}
                      <div className="h-44 w-full bg-slate-50 border border-gray-150-dot rounded-lg relative overflow-hidden flex items-end justify-center p-3">
                        <svg className="w-full h-full" viewBox="0 0 200 100" preserveAspectRatio="none">
                          {/* Grid Guidelines */}
                          <line x1="0" y1="20" x2="200" y2="20" stroke="#f1f5f9" strokeWidth="1" />
                          <line x1="0" y1="55" x2="200" y2="55" stroke="#f1f5f9" strokeWidth="1" />
                          <line x1="0" y1="80" x2="200" y2="80" stroke="#f1f5f9" strokeWidth="1" />
                          
                          {/* Linear Fit Regression Line */}
                          <line x1="10" y1="85" x2="190" y2="15" stroke="#6366f1" strokeWidth="2.5" strokeDasharray="3 3" />
                          
                          {/* Plot Data Dots */}
                          <circle cx="20" cy="88" r="4.5" fill="#f43f5e" /> {/* Under 5 hrs sleep, Extreme stress */}
                          <circle cx="55" cy="74" r="4.5" fill="#f59e0b" />
                          <circle cx="95" cy="62" r="4.5" fill="#f59e0b" stroke="#fff" />
                          <circle cx="130" cy="38" r="4.5" fill="#0d9488" />
                          <circle cx="170" cy="22" r="4.5" fill="#10b981" /> {/* 8+ sleep, Low stress */}
                        </svg>
                        
                        <div className="absolute top-2 right-2 text-[8px] font-mono text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                          r = -0.76 (Negative Correlation)
                        </div>

                        <span className="absolute bottom-1 left-2 text-[8px] text-gray-400">Sleep: Short</span>
                        <span className="absolute bottom-1 right-2 text-[8px] text-gray-400">Sleep: Long</span>
                      </div>

                      <div className="mt-4 flex justify-between font-mono text-[9px] text-gray-500">
                        <span>Min Sleep Sample: 4.1 hrs</span>
                        <span>Avg Stress Delta: 57 Index</span>
                      </div>
                    </div>

                    {/* Autonomic Flexibility: HRV Variance vs Stress */}
                    <div className="p-5 rounded-xl border border-gray-100 bg-white shadow-sm flex flex-col justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                          Correlation: Heart Rate Variability (HRV) vs Stress Index
                        </h4>
                        <p className="text-[10px] text-gray-400 mb-4">
                          Non-linear autonomic shift. Chronic cardiac stress suppresses HRV cycles.
                        </p>
                      </div>

                      <div className="h-44 w-full bg-slate-50 border border-gray-150 rounded-lg relative overflow-hidden flex items-end justify-center p-3">
                        <svg className="w-full h-full" viewBox="0 0 200 100" preserveAspectRatio="none">
                          <line x1="0" y1="20" x2="200" y2="20" stroke="#f1f5f9" strokeWidth="1" />
                          <line x1="0" y1="55" x2="200" y2="55" stroke="#f1f5f9" strokeWidth="1" />
                          
                          {/* Elastic non-linear boundary */}
                          <path d="M 10 90 Q 70 80 130 35 T 190 12" fill="none" stroke="#0ea5e9" strokeWidth="2" strokeDasharray="2 2" />
                          
                          {/* HRV Plot Samples */}
                          <circle cx="15" cy="85" r="4" fill="#f43f5e" /> {/* low hrv (15ms), extreme stress */}
                          <circle cx="45" cy="72" r="4" fill="#f59e0b" />
                          <circle cx="85" cy="52" r="4" fill="#f59e0b" />
                          <circle cx="135" cy="34" r="4" fill="#10b981" />
                          <circle cx="185" cy="18" r="4" fill="#10b981" /> {/* high hrv (76+ms), low stress */}
                        </svg>

                        <div className="absolute top-2 right-2 text-[8px] font-mono text-cyan-600 bg-cyan-50 border border-cyan-100 px-1.5 py-0.5 rounded">
                          autonomic fit: exponent 0.8
                        </div>

                        <span className="absolute bottom-1 left-2 text-[8px] text-gray-400">HRV: low (Tensed)</span>
                        <span className="absolute bottom-1 right-2 text-[8px] text-gray-400">HRV: high (Vagal vagus active)</span>
                      </div>

                      <div className="mt-4 flex justify-between font-mono text-[9px] text-gray-500">
                        <span>Min Autonomic HRV: 12ms</span>
                        <span>Max Vagal Cohort: 110ms</span>
                      </div>
                    </div>

                  </div>

                  {/* Bottom Row: Demographic details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs">
                    
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-150/40">
                      <h4 className="font-bold text-gray-800 uppercase text-[10px] tracking-wider mb-3">
                        Roster Stresses By Occupation
                      </h4>
                      <div className="space-y-2">
                        {[
                          { name: "Healthcare / Intensive Care Nursing", count: 350, stress: 78, bar: "bg-rose-500" },
                          { name: "Finance / Day Trading Ensembles", count: 280, stress: 74, bar: "bg-rose-450" },
                          { name: "Tech / Product Startups Core", count: 420, stress: 68, bar: "bg-amber-500" },
                          { name: "Education Systems & Administration", count: 190, stress: 58, bar: "bg-teal-500" },
                          { name: "Creative Design & Fine Arts", count: 150, stress: 34, bar: "bg-emerald-500" }
                        ].map(o => (
                          <div key={o.name} className="flex items-center justify-between gap-4 p-1.5 bg-white rounded border border-gray-100 font-medium">
                            <div className="flex-1">
                              <span className="block font-semibold text-gray-800 leading-tight">{o.name}</span>
                              <span className="text-[10px] text-gray-400">Roster Count: {o.count}</span>
                            </div>
                            <div className="w-24 text-right">
                              <span className="block font-mono text-[10px] font-bold text-gray-700">{o.stress}% average</span>
                              <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden mt-0.5">
                                <div className={`h-full ${o.bar}`} style={{ width: `${o.stress}%` }} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-gray-150/50 bg-white flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-gray-800 uppercase text-[10px] tracking-wider mb-2">
                          Algorithmic Microservices Ensembles
                        </h4>
                        <p className="text-xs text-gray-500 leading-normal mb-4">
                          Our clinical predictive system combines supervised Random Forest regressive nodes with semantic deep learning embeddings. Features are scored across real-time SHAP constraints before propagating to clinics.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl border border-teal-50 bg-teal-50/20 space-y-2.5">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-teal-800 font-bold uppercase">Ingestion Topic Rate</span>
                          <span className="text-teal-800 font-bold">142 packets/sec</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-teal-800 font-bold uppercase">Ensemble Trees Count</span>
                          <span className="text-teal-800 font-bold">500 Bagging Deciders</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-indigo-800 font-bold uppercase">LLM Coping Strategy Model</span>
                          <span className="text-indigo-800 font-bold">Gemini 3.5 Flash</span>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==============================================
            ROLE 4: CLINICAL DIAGNOSTIC SCREENERS PORTAL
            ============================================== */}
        {role === "clinician" && (
          <div className="space-y-8 animate-fade-in text-xs">
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-gray-50 pb-5 font-sans">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <FileText className="h-5. w-5. text-teal-600" />
                    Psychometric & Diagnostic Assessment Terminal
                  </h2>
                  <p className="text-xs text-gray-500">
                    Submit certified clinical screeners (PSS-10 or DASS-21) to run diagnostic score assessments.
                  </p>
                </div>
                
                {/* Switcher */}
                <div className="inline-flex rounded-lg border border-gray-200 p-1 bg-gray-50">
                  <button 
                    onClick={() => { setSurveyType("PSS-10"); setSurveyResult(null); }}
                    className={`px-3 py-1 rounded-md text-xs font-semibold uppercase ${
                      surveyType === "PSS-10" ? "bg-white text-gray-800 shadow" : "text-gray-500 hover:text-gray-950"
                    }`}
                  >
                    PSS-10 Screener
                  </button>
                  <button 
                    onClick={() => { setSurveyType("DASS-21"); setSurveyResult(null); }}
                    className={`px-3 py-1 rounded-md text-xs font-semibold uppercase ${
                      surveyType === "DASS-21" ? "bg-white text-gray-800 shadow" : "text-gray-500 hover:text-gray-950"
                    }`}
                  >
                    DASS-21 Stress
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Survey Questionnaire Column */}
                <div className="lg:col-span-7 bg-gray-50/50 p-5 rounded-2xl border border-gray-150-dot space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-tight">
                      {surveyType === "PSS-10" ? "Perceived Stress Scale (PSS-10)" : "DASS-21 Stress Scale Index"}
                    </h3>
                    <p className="text-[11px] text-gray-500 mt-1 leading-normal">
                      {surveyType === "PSS-10" 
                        ? "Measures the degree to which situations in life are appraised as stressful over the last month."
                        : "Measures current levels of nervous tension, somatic agitation, and autonomic hyper-arousal."
                      }
                    </p>
                  </div>

                  {/* PSS-10 Questions map */}
                  {surveyType === "PSS-10" && (
                    <div className="space-y-4">
                      {PSS10_QUESTIONS.map((q) => (
                        <div key={q.id} className="p-3 bg-white rounded-xl border border-gray-150/60 shadow-sm space-y-2.5">
                          <p className="font-semibold text-gray-800 leading-normal">
                            {q.id}. {q.question}
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {SCORING_LABELS.map((sl) => {
                              const checked = pssAnswers[q.id] === sl.value;
                              return (
                                <button
                                  key={sl.value}
                                  id={`pss-q-${q.id}-ans-${sl.value}`}
                                  onClick={() => setPssAnswers(prev => ({ ...prev, [q.id]: sl.value }))}
                                  className={`px-3 py-1.5 rounded-lg border text-[10px] font-medium transition-all ${
                                    checked 
                                      ? "bg-teal-600 text-white border-teal-600 shadow-sm" 
                                      : "border-gray-200 hover:border-gray-400 bg-white text-gray-600"
                                  }`}
                                >
                                  {sl.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* DASS-21 Questions map */}
                  {surveyType === "DASS-21" && (
                    <div className="space-y-4">
                      {DASS21_STRESS_ITEMS.map((item) => (
                        <div key={item.id} className="p-3 bg-white rounded-xl border border-gray-150/60 shadow-sm space-y-2.5">
                          <p className="font-semibold text-gray-800 leading-normal">
                            {item.id}. {item.question}
                          </p>
                          <div className="flex flex-col sm:flex-row gap-1">
                            {DASS21_LABELS.map((dl) => {
                              const checked = dassAnswers[item.id] === dl.value;
                              return (
                                <button
                                  key={dl.value}
                                  id={`dass-q-${item.id}-ans-${dl.value}`}
                                  onClick={() => setDassAnswers(prev => ({ ...prev, [item.id]: dl.value }))}
                                  className={`px-3 py-1.5 rounded-lg border text-[10px] font-medium transition-all text-left ${
                                    checked 
                                      ? "bg-teal-600 text-white border-teal-600 shadow-sm font-semibold" 
                                      : "border-gray-200 hover:border-gray-400 bg-white text-gray-600"
                                  }`}
                                >
                                  {dl.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 pt-4 justify-between border-t border-gray-150">
                    <button
                      onClick={handleResetSurvey}
                      className="px-4 py-2 border border-gray-200 text-gray-500 rounded-lg hover:bg-gray-50 p-2 font-semibold hover:text-gray-900 transition-colors"
                    >
                      Reset Answers
                    </button>
                    <button
                      onClick={handleScoreSurvey}
                      className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-semibold shadow-sm text-xs"
                    >
                      Compile Clinical Score
                    </button>
                  </div>
                </div>

                {/* Score Diagnostics & Assessment history records column */}
                <div className="lg:col-span-5 space-y-8 flex flex-col justify-start">
                  
                  {/* Immediate Assessment result */}
                  <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-950 space-y-4">
                    <h4 className="flex items-center gap-1.5 font-bold uppercase tracking-widest text-[10px] text-teal-400">
                      <Cpu className="h-4 w-4" />
                      Diagnostic Score Diagnostics
                    </h4>

                    {surveyResult ? (
                      <div className="space-y-4 text-center">
                        <span className="block text-[11px] text-gray-300">SCORE SUBMISSION REGISTERED:</span>
                        <div className="flex items-baseline justify-center gap-1">
                          <span className="text-6xl font-black tracking-tight text-teal-400">
                            {surveyResult.score}
                          </span>
                          <span className="text-sm font-semibold text-gray-500">
                            /{surveyType === "PSS-10" ? "40" : "42"}
                          </span>
                        </div>

                        <span className="inline-block mt-1 font-mono text-xs uppercase border border-cyan-800 bg-cyan-950/50 px-4 py-1.5 rounded-full font-bold tracking-wider text-cyan-300">
                          Classification: {surveyResult.severity}
                        </span>

                        <p className="text-[11px] text-gray-300 leading-normal text-left pt-2 border-t border-slate-800">
                          {surveyType === "PSS-10" 
                            ? "PSS-10 scores between 0-13 indicate low stress levels. Scores 14-26 indicate moderate levels, and 27-40 indicate high levels of perceived stress requiring systematic somatic coaching interventions."
                            : "DASS-21 Stress subscale scores indicate standard nervous system stress: Normal (0-14), Mild (15-18), Moderate (19-25), Severe (26-33), or Extremely Severe (34+)."
                          }
                        </p>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-400">
                        <span className="block text-2xl mb-2">📋</span>
                        <p className="text-xs">Respond to the diagnostic indicators to calibrate and compile somatic risks.</p>
                      </div>
                    )}
                  </div>

                  {/* Historical score list */}
                  <div className="p-5 rounded-2xl border border-gray-150/60 bg-white space-y-4 shadow-sm">
                    <h4 className="text-xs font-bold text-gray-750 uppercase tracking-widest leading-none">
                      Historic Diagnostic Intake Logs
                    </h4>

                    <div className="space-y-3">
                      {assessmentHistory.map((ah, i) => (
                        <div key={i} className="flex justify-between items-center p-3.5 bg-gray-50 rounded-xl border border-gray-150/40">
                          <div>
                            <span className="font-semibold block text-slate-850">{ah.type} assessment</span>
                            <span className="font-mono text-[9px] text-gray-400">{ah.date} Intake session</span>
                          </div>
                          <div className="text-right">
                            <span className="block font-bold text-xs text-indigo-750">Score: {ah.score}</span>
                            <span className="text-[10px] text-gray-500 leading-none">{ah.severity}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

              </div>
            </div>
          </div>
        )}

        {/* ==============================================
            ROLE 5: SUPER ADMIN STATUS & SECURITY CONTROL 
            ============================================== */}
        {role === "researcher" && (
          <div className="mt-8 rounded-2xl border border-gray-150 bg-gray-50 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4 font-sans">
              <div>
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5 uppercase">
                  <ShieldAlert className="h-4.5 w-4.5 text-indigo-600 animate-pulse" />
                  System Security, Encryption & Integrity Control Panel
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Real-time microservice check, transaction queues, and telemetry event streaming monitoring logs.
                </p>
              </div>
              <span className="flex items-center gap-1 text-[10px] font-mono bg-emerald-500/10 text-emerald-600 border border-emerald-500/10 px-2 py-0.5 rounded">
                ● SECURITY CORES SECURED
              </span>
            </div>

            {/* Simulated telemetry indicators */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs mb-6 font-mono text-gray-600">
              <div className="bg-white p-3.5 rounded-xl border border-gray-200">
                <span className="block text-[8px] text-gray-400 uppercase tracking-widest mb-1">DATA ENCRYPTION Status</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <Lock className="h-3 w-3" /> AES-256 GCM Enabled
                </span>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-gray-200">
                <span className="block text-[8px] text-gray-400 uppercase tracking-widest mb-1">MFA Verification</span>
                <span className="font-bold text-teal-600 flex items-center gap-1">
                  🔐 OTP Multi-Factor Enforced
                </span>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-gray-200">
                <span className="block text-[8px] text-gray-400 uppercase tracking-widest mb-1">Audit Log Latency</span>
                <span className="font-bold text-indigo-600">14ms Kafka Ingestion</span>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-gray-200">
                <span className="block text-[8px] text-gray-400 uppercase tracking-widest mb-1">HIPAA Compliance Checks</span>
                <span className="font-bold text-emerald-600">✓ Audits 100% Passing</span>
              </div>
            </div>

            <div className="bg-slate-900 text-gray-300 p-4.5 rounded-xl border border-slate-950 font-mono text-[10px] space-y-2">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold block border-b border-slate-800 pb-1.5 mb-2.5">
                Audit Event Logging Console (Ingestion Stream Queue)
              </span>
              
              <div className="space-y-2 max-h-[160px] overflow-y-auto">
                {adminLogs.map((log) => (
                  <div key={log.id} className="flex gap-4 items-start leading-relaxed">
                    <span className="text-gray-500 shrink-0">[{log.time}]</span>
                    <span className="text-teal-400 shrink-0">[{log.service}]</span>
                    <p className="text-gray-250 flex-1">{log.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
