"use client";

import React from "react";
import { Calendar, Layers, ListChecks, MessageSquareText } from "lucide-react";

export interface UpdateRecord {
  _id: string;
  date: string;
  mode: "automatic" | "manual";
  automaticItems: Array<{
    topicId: string;
    topicTitle: string;
    chapterId: string;
    chapterTitle: string;
    subheadingId?: string;
    subheadingTitle?: string;
    sequenceOrder: number;
  }>;
  manualItems: Array<{
    key: string;
    value: string;
  }>;
  remark: string;
  createdAt: string;
}

interface UpdatesHistoryProps {
  updates: UpdateRecord[];
  todayDate: string;
}

export default function UpdatesHistory({
  updates,
  todayDate,
}: UpdatesHistoryProps) {
  if (updates.length === 0) {
    return (
      <div className="text-center py-12 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
        <ListChecks className="h-8 w-8 text-slate-400 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          No daily updates shared yet
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Click &ldquo;Add Updates&rdquo; to share your progress for {todayDate}.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {updates.map((update) => {
        const isToday = update.date === todayDate;
        return (
          <div
            key={update._id}
            className={`bg-white dark:bg-slate-900 border rounded-xl p-5 space-y-3 ${
              isToday
                ? "border-indigo-300 dark:border-indigo-800 ring-1 ring-indigo-500/20"
                : "border-slate-200 dark:border-slate-800"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {update.date}
                </span>
                {isToday && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                    Today
                  </span>
                )}
              </div>

              <span
                className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full ${
                  update.mode === "automatic"
                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                }`}
              >
                <Layers className="h-3 w-3" />
                {update.mode === "automatic" ? "Automatic" : "Manual"}
              </span>
            </div>

            {update.mode === "automatic" && update.automaticItems.length > 0 && (
              <div className="space-y-1.5">
                {update.automaticItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="text-sm bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 flex flex-wrap items-center gap-1.5"
                  >
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      #{item.sequenceOrder}
                    </span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {item.topicTitle}
                    </span>
                    <span className="text-slate-400">/</span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {item.chapterTitle}
                    </span>
                    {item.subheadingTitle && (
                      <>
                        <span className="text-slate-400">/</span>
                        <span className="font-medium text-slate-900 dark:text-white">
                          {item.subheadingTitle}
                        </span>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}

            {update.mode === "manual" && update.manualItems.length > 0 && (
              <div className="space-y-2">
                {update.manualItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2.5"
                  >
                    <span className="inline-block text-xs font-semibold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 mb-1">
                      {item.key}
                    </span>
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {update.remark && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400">
                <MessageSquareText className="h-4 w-4 mt-0.5 shrink-0 text-slate-400" />
                <p className="whitespace-pre-wrap">{update.remark}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
