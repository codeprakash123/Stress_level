/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { UserRole } from "../types";
import { Activity, ShieldCheck, Database, RefreshCw, Calendar, Clock, Sparkles } from "lucide-react";

interface HeaderProps {
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  geminiActive: boolean;
  onRefreshData?: () => void;
  isRefreshing?: boolean;
}

export default function Header({
  currentRole,
  onChangeRole,
  geminiActive,
  onRefreshData,
  isRefreshing = false
}: HeaderProps) {
  const [time, setTime] = useState<string>("14:36:21");

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setTime(now.toISOString().substring(11, 19));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const roles = [
    { value: "user" as UserRole, label: "Personal Dashboard (User)", desc: "Sensors, journaling, coaching" },
    { value: "coach" as UserRole, label: "Coach Directory (Practitioner)", desc: "Manage therapeutic clients & logs" },
    { value: "researcher" as UserRole, label: "Analytics Lab (Researcher)", desc: "Population distributions & algorithms" },
    { value: "clinician" as UserRole, label: "Clinical Terminal (Clinician)", desc: "Diagnostic testing & risk-triggers" }
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand signature */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-teal-600 to-indigo-600 text-white shadow-md shadow-teal-500/15">
            <Activity className="h-5. w-5 animate-pulse" />
            <span className="absolute -top-1 -right-1 flex h-3. w-3.">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-3. w-3. rounded-full bg-emerald-500"></span>
            </span>
          </div>
          <div>
            <span className="font-sans text-lg font-semibold tracking-tight text-gray-900">
              StressSphere
            </span>
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-gray-400">
              <span>FUSION ML-HEALTH v1.4</span>
            </div>
          </div>
        </div>

        {/* Center Role Toggle */}
        <div className="hidden md:flex items-center gap-1.2 rounded-xl bg-gray-50 p-1 border border-gray-100">
          {roles.map((r) => {
            const active = currentRole === r.value;
            return (
              <button
                key={r.value}
                id={`role-btn-${r.value}`}
                onClick={() => onChangeRole(r.value)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? "bg-white text-gray-950 shadow-sm border border-gray-200/50"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                {r.value === "user" && "User"}
                {r.value === "coach" && "Coach"}
                {r.value === "researcher" && "Researcher"}
                {r.value === "clinician" && "Clinician"}
              </button>
            );
          })}
        </div>

        {/* Mobile dropdown / Status items */}
        <div className="flex items-center gap-3">
          {/* Mobile switcher label (only on mobile) */}
          <div className="block md:hidden">
            <select
              id="mobile-role-select"
              value={currentRole}
              onChange={(e) => onChangeRole(e.target.value as UserRole)}
              className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 shadow-sm"
            >
              {roles.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label.split(" (")[0]}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden lg:flex items-center gap-4 border-l border-gray-100 pl-4">
            {/* Clock telemetry */}
            <div className="flex items-center gap-1.5 font-mono text-xs text-gray-500">
              <Clock className="h-3.5 w-3.5 text-gray-400" />
              <span>{time} UTC</span>
            </div>

            {/* AI Status node */}
            <div className="flex items-center gap-1.5 rounded-full bg-indigo-50/75 px-3 py-1 border border-indigo-100/60 font-mono text-[10px] text-indigo-600">
              <Sparkles className="h-3 w-3 text-indigo-500" />
              <span>Gemini: Active</span>
            </div>
          </div>

          {onRefreshData && (
            <button
              id="refresh-data-btn"
              onClick={onRefreshData}
              disabled={isRefreshing}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-500 hover:text-gray-900 transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
