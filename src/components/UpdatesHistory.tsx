"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  Copy,
  Download,
  Layers,
  ListChecks,
  MessageSquareText,
  Pencil,
  Search,
} from "lucide-react";
import { formatUpdateAsMarkdown } from "@/lib/analytics";

export interface UpdateRecord {
  _id: string;
  date: string;
  mode: "automatic" | "manual" | "both";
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
  onRefresh?: () => Promise<void>;
}

export default function UpdatesHistory({
  updates,
  todayDate,
  onRefresh,
}: UpdatesHistoryProps) {
  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState<
    "all" | "automatic" | "manual" | "both"
  >("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRemark, setEditRemark] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const filteredUpdates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return updates.filter((u) => {
      if (modeFilter !== "all" && u.mode !== modeFilter) return false;
      if (!q) return true;

      if (u.date.toLowerCase().includes(q)) return true;
      if (u.remark && u.remark.toLowerCase().includes(q)) return true;

      const matchesAuto = (u.automaticItems || []).some(
        (item) =>
          item.topicTitle.toLowerCase().includes(q) ||
          item.chapterTitle.toLowerCase().includes(q) ||
          (item.subheadingTitle || "").toLowerCase().includes(q)
      );
      const matchesManual = (u.manualItems || []).some(
        (item) =>
          item.key.toLowerCase().includes(q) ||
          item.value.toLowerCase().includes(q)
      );
      return matchesAuto || matchesManual;
    });
  }, [updates, query, modeFilter]);

  async function handleCopyStandup(update: UpdateRecord) {
    const md = formatUpdateAsMarkdown(update);
    await navigator.clipboard.writeText(md);
    setCopiedId(update._id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function handleExportMarkdown() {
    const content = filteredUpdates.map(formatUpdateAsMarkdown).join("\n\n---\n\n");
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `daily-updates-${todayDate || "export"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSaveRemark(id: string) {
    setSavingEdit(true);
    try {
      const res = await fetch("/api/updates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, remark: editRemark }),
      });
      if (res.ok) {
        setEditingId(null);
        if (onRefresh) await onRefresh();
      }
    } finally {
      setSavingEdit(false);
    }
  }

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
      {/* Search, Filter & Export Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="relative flex-1 min-w-0">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search updates by topic, key, remark, or date..."
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-medium">
            {(["all", "automatic", "manual", "both"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-2.5 py-1 rounded-md capitalize transition cursor-pointer ${
                  modeFilter === m
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={filteredUpdates.length === 0}
            onClick={handleExportMarkdown}
            title="Export filtered updates as Markdown"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export .md
          </button>
        </div>
      </div>

      {filteredUpdates.length === 0 ? (
        <div className="text-center py-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-500">
          No updates match your search or filter.
        </div>
      ) : (
        filteredUpdates.map((update) => {
          const isToday = update.date === todayDate;
          const isCopied = copiedId === update._id;
          return (
            <div
              key={update._id}
              className={`bg-white dark:bg-slate-900 border rounded-xl p-4 sm:p-5 space-y-3 ${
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

                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full ${
                      update.mode === "both"
                        ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                        : update.mode === "automatic"
                        ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    <Layers className="h-3 w-3" />
                    {update.mode === "both"
                      ? "Auto + Manual"
                      : update.mode === "automatic"
                      ? "Automatic"
                      : "Manual"}
                  </span>

                  {isToday && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(update._id);
                        setEditRemark(update.remark || "");
                      }}
                      title="Edit today's remark"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopyStandup(update)}
                    title="Copy formatted standup summary"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-600">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {update.automaticItems && update.automaticItems.length > 0 && (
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

              {update.manualItems && update.manualItems.length > 0 && (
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

              {editingId === update._id ? (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <textarea
                    rows={2}
                    maxLength={3000}
                    value={editRemark}
                    onChange={(e) => setEditRemark(e.target.value)}
                    placeholder="Update today's remark..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1 text-xs rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => handleSaveRemark(update._id)}
                      className="px-3 py-1 text-xs rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-medium disabled:opacity-50 cursor-pointer"
                    >
                      {savingEdit ? "Saving..." : "Save Remark"}
                    </button>
                  </div>
                </div>
              ) : (
                update.remark && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <MessageSquareText className="h-4 w-4 mt-0.5 shrink-0 text-slate-400" />
                    <p className="whitespace-pre-wrap">{update.remark}</p>
                  </div>
                )
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
