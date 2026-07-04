/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { BiosensorData, MLPrediction } from "../types";
import { Activity, Zap, ThumbsUp, AlertTriangle, Cpu, Info, Sliders } from "lucide-react";
import { getStressColor } from "../utils";

interface BiosensorSimulatorProps {
  onPredictionChange: (prediction: MLPrediction) => void;
  onRawDataChange: (data: BiosensorData & { sleepHours: number; activeMinutes: number }) => void;
}

const BIO_PRESETS = [
  {
    name: "Deep Rest / Sleep Baseline",
    icon: "😴",
    data: { heartRate: 54, hrv: 85, gsr: 1.1, skinTemp: 35.8, respirationRate: 11, sleepHours: 8.5, activeMinutes: 0 },
    desc: "Autonomous parasympathetic dominance. Low skin conduction, high cardio-vagal tone."
  },
  {
    name: "Calm / Focus Mindful State",
    icon: "🧘",
    data: { heartRate: 64, hrv: 72, gsr: 1.8, skinTemp: 36.4, respirationRate: 12, sleepHours: 7.5, activeMinutes: 30 },
    desc: "Optimized cardio-respiratory coherence. Balanced sympathetic response."
  },
  {
    name: "Corporate Executive Presentation",
    icon: "📈",
    data: { heartRate: 104, hrv: 34, gsr: 4.8, skinTemp: 36.9, respirationRate: 19, sleepHours: 5.5, activeMinutes: 10 },
    desc: "Acute performance stress. High sweating activation, compromised cardiac intervals."
  },
  {
    name: "Panic Attack / Acute Anxiety",
    icon: "🚨",
    data: { heartRate: 125, hrv: 18, gsr: 7.2, skinTemp: 37.2, respirationRate: 24, sleepHours: 4.0, activeMinutes: 5 },
    desc: "High sympathetic flight-or-fight response. Severe vagal withdrawal. Immediate support flagged."
  },
  {
    name: "Active Aerobic Workout",
    icon: "🏃",
    data: { heartRate: 140, hrv: 58, gsr: 5.5, skinTemp: 37.6, respirationRate: 28, sleepHours: 7.2, activeMinutes: 95 },
    desc: "Non-stress cardiorespiratory exertion. Sweat rates are high, but offset by healthy metabolic clearance."
  }
];

export default function BiosensorSimulator({
  onPredictionChange,
  onRawDataChange
}: BiosensorSimulatorProps) {
  const [sensors, setSensors] = useState<BiosensorData>({
    heartRate: 72,
    hrv: 55,
    gsr: 2.5,
    skinTemp: 36.5,
    respirationRate: 14
  });

  const [sleepHours, setSleepHours] = useState<number>(7.2);
  const [activeMinutes, setActiveMinutes] = useState<number>(45);
  const [prediction, setPrediction] = useState<MLPrediction | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Function to query our backend Machine Learning pipeline
  const computePrediction = async (
    currentSensors: BiosensorData,
    sleep: number,
    active: number
  ) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ml-predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...currentSensors,
          sleepHours: sleep,
          activeMinutes: active
        })
      });

      if (!response.ok) {
        throw new Error("Failed to compile ML stress prediction on server.");
      }

      const data = (await response.json()) as MLPrediction;
      setPrediction(data);
      onPredictionChange(data);
      onRawDataChange({ ...currentSensors, sleepHours: sleep, activeMinutes: active });
    } catch (err: any) {
      setError(err.message || "Unknown prediction pipeline failure.");
    } finally {
      setLoading(false);
    }
  };

  // Run on mount with base defaults
  useEffect(() => {
    computePrediction(sensors, sleepHours, activeMinutes);
  }, []);

  const handleSliderChange = (field: string, val: number) => {
    const updated = { ...sensors, [field]: val };
    setSensors(updated);
    computePrediction(updated, sleepHours, activeMinutes);
  };

  const handlePresetSelect = (preset: typeof BIO_PRESETS[0]) => {
    setSensors({
      heartRate: preset.data.heartRate,
      hrv: preset.data.hrv,
      gsr: preset.data.gsr,
      skinTemp: preset.data.skinTemp,
      respirationRate: preset.data.respirationRate
    });
    setSleepHours(preset.data.sleepHours);
    setActiveMinutes(preset.data.activeMinutes);
    computePrediction(
      {
        heartRate: preset.data.heartRate,
        hrv: preset.data.hrv,
        gsr: preset.data.gsr,
        skinTemp: preset.data.skinTemp,
        respirationRate: preset.data.respirationRate
      },
      preset.data.sleepHours,
      preset.data.activeMinutes
    );
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      {/* Dynamic Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-sans text-lg font-semibold text-gray-950">
            <Sliders className="h-5 w-5 text-teal-600" />
            Wearable Biosensor Simulator
          </h2>
          <p className="text-xs text-gray-500">
            Simulate physiological streams in real time as passed to the backend classification system.
          </p>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-mono text-gray-400 bg-gray-50 px-2.5 py-1 rounded-md border border-gray-100">
          <Cpu className="h-3.5 w-3.5 text-teal-500" />
          <span>FUSION REGRESSOR ACTIVE</span>
        </div>
      </div>

      {/* Quick presets */}
      <div className="mb-6">
        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
          Select Clinical Presets
        </label>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
          {BIO_PRESETS.map((p) => (
            <button
              key={p.name}
              id={`preset-btn-${p.name.replace(/\s+/g, "-").toLowerCase()}`}
              onClick={() => handlePresetSelect(p)}
              className="flex flex-col items-center p-3 rounded-xl border border-gray-100 hover:border-teal-500 bg-gray-50/50 hover:bg-white transition-all text-center"
            >
              <span className="text-xl mb-1">{p.icon}</span>
              <span className="text-[10px] font-semibold text-gray-800 line-clamp-1">{p.name.split(" / ")[0]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Sliders Area (8 cols) */}
        <div className="xl:col-span-7 space-y-4">
          <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
            Physiological Parametric Inputs
          </h3>

          {/* Heart Rate */}
          <div className="space-y-1.5 p-3 rounded-lg border border-gray-50 bg-gray-50/20">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-gray-700">Heart Rate (HR)</span>
              <span className="font-mono text-gray-900">{sensors.heartRate} bpm</span>
            </div>
            <input
              type="range"
              id="slider-heartRate"
              min="40"
              max="160"
              value={sensors.heartRate}
              onChange={(e) => handleSliderChange("heartRate", parseInt(e.target.value))}
              className="h-1 w-full rounded-lg bg-gray-200 accent-teal-600 appearance-none cursor-pointer"
            />
            <span className="block text-[10px] text-gray-400">Resting heart cycle indicator. High rates elevate threat assessment.</span>
          </div>

          {/* HRV */}
          <div className="space-y-1.5 p-3 rounded-lg border border-gray-50 bg-gray-50/20">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-gray-700">Heart Rate Variability (HRV)</span>
              <span className="font-mono text-gray-900">{sensors.hrv} ms</span>
            </div>
            <input
              type="range"
              id="slider-hrv"
              min="10"
              max="120"
              value={sensors.hrv}
              onChange={(e) => handleSliderChange("hrv", parseInt(e.target.value))}
              className="h-1 w-full rounded-lg bg-gray-200 accent-teal-600 appearance-none cursor-pointer"
            />
            <span className="block text-[10px] text-gray-400">Vagal modulation biomarker. Low indices correlate with stress exposure.</span>
          </div>

          {/* GSR */}
          <div className="space-y-1.5 p-3 rounded-lg border border-gray-50 bg-gray-50/20">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-gray-700">Galvanic Skin Response (GSR)</span>
              <span className="font-mono text-gray-900">{sensors.gsr.toFixed(1)} μS</span>
            </div>
            <input
              type="range"
              id="slider-gsr"
              min="0.5"
              max="10"
              step="0.1"
              value={sensors.gsr}
              onChange={(e) => handleSliderChange("gsr", parseFloat(e.target.value))}
              className="h-1 w-full rounded-lg bg-gray-200 accent-teal-600 appearance-none cursor-pointer"
            />
            <span className="block text-[10px] text-gray-400">Sweating conductance level. Standard somatic signature of anxiety arousal.</span>
          </div>

          {/* Skin Temperature */}
          <div className="space-y-1.5 p-3 rounded-lg border border-gray-50 bg-gray-50/20">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-gray-700">Skin Temperature</span>
              <span className="font-mono text-gray-900">{sensors.skinTemp.toFixed(1)} °C</span>
            </div>
            <input
              type="range"
              id="slider-skinTemp"
              min="34"
              max="38"
              step="0.1"
              value={sensors.skinTemp}
              onChange={(e) => handleSliderChange("skinTemp", parseFloat(e.target.value))}
              className="h-1 w-full rounded-lg bg-gray-200 accent-teal-600 appearance-none cursor-pointer"
            />
            <span className="block text-[10px] text-gray-400">Peripheral vasoconstriction metric. Dropping values show fight/flight shift.</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Sleep duration */}
            <div className="space-y-1.5 p-3 rounded-lg border border-gray-50 bg-gray-50/20">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-gray-700">Sleep Sleep</span>
                <span className="font-mono text-gray-900">{sleepHours.toFixed(1)} hrs</span>
              </div>
              <input
                type="range"
                id="slider-sleepHours"
                min="3"
                max="10"
                step="0.5"
                value={sleepHours}
                onChange={(e) => {
                  setSleepHours(parseFloat(e.target.value));
                  computePrediction(sensors, parseFloat(e.target.value), activeMinutes);
                }}
                className="h-1 w-full rounded-lg bg-gray-200 accent-teal-600 appearance-none cursor-pointer"
              />
            </div>

            {/* Active minutes */}
            <div className="space-y-1.5 p-3 rounded-lg border border-gray-50 bg-gray-50/20">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-gray-700">Active Min</span>
                <span className="font-mono text-gray-900">{activeMinutes} min</span>
              </div>
              <input
                type="range"
                id="slider-activeMinutes"
                min="0"
                max="180"
                step="5"
                value={activeMinutes}
                onChange={(e) => {
                  setActiveMinutes(parseInt(e.target.value));
                  computePrediction(sensors, sleepHours, parseInt(e.target.value));
                }}
                className="h-1 w-full rounded-lg bg-gray-200 accent-teal-600 appearance-none cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Prediction Outputs Area (5 cols) */}
        <div className="xl:col-span-5 flex flex-col justify-between space-y-4">
          <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-5 space-y-4 flex-1">
            <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
              <Cpu className="h-4 w-4 text-indigo-500" />
              Machine Learning Inference
            </h3>

            {loading ? (
              <div className="flex h-40 flex-col items-center justify-center space-y-2 text-gray-400">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                <span className="text-xs">Computing feature importances...</span>
              </div>
            ) : prediction ? (
              <div className="space-y-5">
                {/* Score Visual Block */}
                <div className="text-center p-4 bg-white rounded-xl border border-gray-100 shadow-sm">
                  <span className="block text-[10px] font-medium text-gray-400 uppercase tracking-widest mb-1">
                    Physiological Stress Index
                  </span>
                  <div className="flex justify-center items-baseline gap-1">
                    <span className={`text-5xl font-black tracking-tight ${getStressColor(prediction.stressScore).split(" ")[0]}`}>
                      {prediction.stressScore}
                    </span>
                    <span className="text-sm font-semibold text-gray-400">/ 100</span>
                  </div>

                  <span className={`inline-flex items-center gap-1 mt-3 px-3 py-1 rounded-full text-xs font-semibold border ${getStressColor(prediction.stressScore)}`}>
                    {prediction.classification === "Low Stress" && <ThumbsUp className="h-3 w-3" />}
                    {prediction.classification !== "Low Stress" && <AlertTriangle className="h-3 w-3" />}
                    {prediction.classification}
                  </span>
                </div>

                {/* Explainable AI (XAI) feature values contributions */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700">SHAP Variance Contributions</span>
                    <span className="text-[10px] font-mono text-gray-400">Confidence: {prediction.confidence}%</span>
                  </div>

                  <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1">
                    {prediction.featureContributions.map((fc) => (
                      <div key={fc.feature} className="p-2 bg-white rounded-lg border border-gray-100 text-xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-gray-800">{fc.feature}</span>
                          <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                            fc.contributionType === "elevates" 
                              ? "bg-rose-50 text-rose-600 font-bold" 
                              : fc.contributionType === "reduces" 
                              ? "bg-emerald-50 text-emerald-600 font-bold" 
                              : "bg-gray-100 text-gray-500"
                          }`}>
                            {fc.contributionType === "elevates" ? "+ Elevates" : fc.contributionType === "reduces" ? "- Reduces" : "Neutral"}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-500 leading-normal">{fc.desc}</p>
                        
                        {/* Shabby progress bar reflecting Random Forest weighting */}
                        <div className="mt-1.5 h-1 w-full bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${fc.contributionType === "elevates" ? "bg-rose-400" : fc.contributionType === "reduces" ? "bg-emerald-400" : "bg-gray-300"}`}
                            style={{ width: `${fc.importance * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center p-4">No prediction compiled.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
