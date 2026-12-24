"use client";

import React, { useMemo } from "react";
import { ArrowRight, Flame, Sparkles, Target, Trophy } from "lucide-react";
import type { SequentialOption } from "@/lib/sequence";
import type { UpdateRecord } from "./UpdatesHistory";
import {
  computeHeatmapDays,
  computePaceETA,
  computeStreaks,
} from "@/lib/analytics";

interface InsightsBarProps {
  updates: UpdateRecord[];
  availableOptions: SequentialOption[];
  todayDate: string;
  hasUpdatedToday: boolean;
  onQuickCompleteNext: () => void;
}

export default function InsightsBar({
  updates,
  availableOptions,
  todayDate,
  hasUpdatedToday,
  onQuickCompleteNext,
}: InsightsBarProps) {
  const streaks = useMemo(
    () => computeStreaks(updates, todayDate),
    [updates, todayDate]
  );

  const heatmap = useMemo(
    () => computeHeatmapDays(updates, todayDate, 84),
    [updates, todayDate]
  );

  const pace = useMemo(
    () => computePaceETA(updates, availableOptions.length, todayDate),
    [updates, availableOptions.length, todayDate]
  );

  const nextOption = availableOptions[0] || null;

  return (
    <div className="space-y-4">
      {/* Up Next Focus Card + Streak & Pace Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Up Next in Sequence */}
        <div className="lg:col-span-2 bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-100 uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              Up Next in Your Sequence
            </div>
            {nextOption ? (
              <>
                <p className="text-base sm:text-lg font-semibold leading-snug break-words">
                  #{nextOption.sequenceOrder} —{" "}
                  {nextOption.subheadingTitle || nextOption.chapterTitle}
                </p>
                <p className="text-xs text-indigo-100 truncate">
                  {nextOption.topicTitle} / {nextOption.chapterTitle}
                </p>
              </>
            ) : (
              <p className="text-base font-semibold">
                All sequential topic items completed!
              </p>
            )}
          </div>

          {nextOption && !hasUpdatedToday && (
            <button
              type="button"
              onClick={onQuickCompleteNext}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-white text-indigo-700 hover:bg-indigo-50 text-xs sm:text-sm font-semibold shrink-0 transition cursor-pointer shadow-xs"
            >
              Complete Today
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Streak & Pace Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                <Flame className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Current Streak
                </p>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {streaks.currentStreak} day
                  {streaks.currentStreak === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-end gap-1">
                <Trophy className="h-3 w-3 text-amber-500" />
                Best
              </p>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {streaks.longestStreak}d · {streaks.thirtyDayRate}% (30d)
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Target className="h-3.5 w-3.5 text-indigo-500" />
              Roadmap ETA
            </span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {pace.estimatedDate
                ? `${pace.estimatedDate} (${pace.avgPerDay}/day)`
                : availableOptions.length === 0
                ? "Completed!"
                : "Share 1st topic update"}
            </span>
          </div>
        </div>
      </div>

      {/* 12-Week Activity Heatmap */}
      {heatmap.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              12-Week Consistency Heatmap
            </span>
            <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-slate-200 dark:bg-slate-800 inline-block" />
                Missed
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500 inline-block" />
                Automatic
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500 inline-block" />
                Manual
              </span>
            </div>
          </div>

          <div className="grid grid-cols-12 sm:grid-cols-[repeat(28,minmax(0,1fr))] gap-1">
            {heatmap.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.summary}`}
                className={`h-3 sm:h-3.5 rounded-xs transition ${
                  day.mode === "both"
                    ? "bg-indigo-500"
                    : day.mode === "automatic"
                    ? "bg-emerald-500"
                    : day.mode === "manual"
                    ? "bg-amber-500"
                    : "bg-slate-100 dark:bg-slate-800"
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
