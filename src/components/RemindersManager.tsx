"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Pin,
  Plus,
  Repeat,
  RotateCcw,
  SkipForward,
  Trash2,
  Zap,
} from "lucide-react";
import { getLocalDateString } from "@/lib/date";

export interface ReminderItem {
  _id: string;
  key: string;
  value: string;
  status: "pending" | "done";
  priority: "low" | "medium" | "high";
  effort?: "quick" | "medium" | "deep";
  dueDate?: string;
  pinnedDate?: string;
  snoozeCount?: number;
  recurrence: "none" | "daily" | "weekly";
  completedCount: number;
  createdAt: string;
}

interface RemindersManagerProps {
  reminders: ReminderItem[];
  onRefresh: () => Promise<void>;
}

const PRIORITY_RANK: Record<string, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export default function RemindersManager({
  reminders,
  onRefresh,
}: RemindersManagerProps) {
  const [keyInput, setKeyInput] = useState("");
  const [valueInput, setValueInput] = useState("");
  const [priorityInput, setPriorityInput] = useState<"low" | "medium" | "high">(
    "medium"
  );
  const [effortInput, setEffortInput] = useState<"quick" | "medium" | "deep">(
    "medium"
  );
  const [effortFilter, setEffortFilter] = useState<
    "all" | "quick" | "medium" | "deep"
  >("all");
  const [dueDateInput, setDueDateInput] = useState("");
  const [recurrenceInput, setRecurrenceInput] = useState<
    "none" | "daily" | "weekly"
  >("none");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const today = getLocalDateString();

  async function handleAddReminder(e: React.FormEvent) {
    e.preventDefault();
    if (!keyInput.trim() || !valueInput.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: keyInput.trim(),
          value: valueInput.trim(),
          priority: priorityInput,
          effort: effortInput,
          dueDate: dueDateInput,
          recurrence: recurrenceInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add reminder.");
        return;
      }
      setKeyInput("");
      setValueInput("");
      setPriorityInput("medium");
      setEffortInput("medium");
      setDueDateInput("");
      setRecurrenceInput("none");
      await onRefresh();
    } catch {
      setError("Network error while adding reminder.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleStatus(
    id: string,
    nextStatus: "pending" | "done"
  ) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/reminders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update reminder.");
        return;
      }
      if (data.recurringRescheduled && data.reminder?.dueDate) {
        setNotice(
          `Completed! Next recurring occurrence scheduled for ${data.reminder.dueDate}.`
        );
      }
      await onRefresh();
    } catch {
      setError("Network error while updating reminder.");
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePriority(
    id: string,
    priority: "low" | "medium" | "high"
  ) {
    setBusy(true);
    try {
      const res = await fetch("/api/reminders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, priority }),
      });
      if (res.ok) await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePin(r: ReminderItem) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const nextPin = r.pinnedDate === today ? "" : today;
      const res = await fetch("/api/reminders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: r._id, pinnedDate: nextPin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to pin task.");
        return;
      }
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSnoozeTomorrow(id: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/reminders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "snooze_tomorrow" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to snooze task.");
        return;
      }
      if (data.reminder?.dueDate) {
        setNotice(`Snoozed to ${data.reminder.dueDate}.`);
      }
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/reminders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to delete reminder.");
        return;
      }
      await onRefresh();
    } catch {
      setError("Network error while deleting reminder.");
    } finally {
      setBusy(false);
    }
  }

  const pendingReminders = useMemo(() => {
    return reminders
      .filter((r) => r.status === "pending")
      .filter((r) =>
        effortFilter === "all" ? true : (r.effort || "medium") === effortFilter
      )
      .sort((a, b) => {
        const aPinned = a.pinnedDate === today ? 0 : 1;
        const bPinned = b.pinnedDate === today ? 0 : 1;
        if (aPinned !== bPinned) return aPinned - bPinned;

        const aOverdue = a.dueDate && a.dueDate < today ? 0 : 1;
        const bOverdue = b.dueDate && b.dueDate < today ? 0 : 1;
        if (aOverdue !== bOverdue) return aOverdue - bOverdue;

        const pDiff =
          (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
        if (pDiff !== 0) return pDiff;

        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return 0;
      });
  }, [reminders, today, effortFilter]);

  const pinnedCount = useMemo(
    () =>
      reminders.filter(
        (r) => r.status === "pending" && r.pinnedDate === today
      ).length,
    [reminders, today]
  );

  const doneReminders = useMemo(
    () => reminders.filter((r) => r.status === "done"),
    [reminders]
  );

  return (
    <div className="space-y-6">
      {/* Add Smart Task / Reminder Form */}
      <form
        onSubmit={handleAddReminder}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          Add Task / Reminder
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Key
              </label>
              <span className="text-xs text-slate-400">
                {keyInput.length}/40
              </span>
            </div>
            <input
              type="text"
              maxLength={40}
              required
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="e.g., Deploy Hotfix"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Description
            </label>
            <input
              type="text"
              maxLength={1000}
              required
              value={valueInput}
              onChange={(e) => setValueInput(e.target.value)}
              placeholder="What needs to be done..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Priority
            </label>
            <select
              value={priorityInput}
              onChange={(e) =>
                setPriorityInput(e.target.value as "low" | "medium" | "high")
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Effort / Time
            </label>
            <select
              value={effortInput}
              onChange={(e) =>
                setEffortInput(e.target.value as "quick" | "medium" | "deep")
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="quick">Quick (&lt;15m)</option>
              <option value="medium">Medium (~30m)</option>
              <option value="deep">Deep (60m+)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Due Date (Optional)
            </label>
            <input
              type="date"
              value={dueDateInput}
              onChange={(e) => setDueDateInput(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Repeat
            </label>
            <select
              value={recurrenceInput}
              onChange={(e) =>
                setRecurrenceInput(
                  e.target.value as "none" | "daily" | "weekly"
                )
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="none">One-time</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={busy || !keyInput.trim() || !valueInput.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium transition cursor-pointer w-full"
          >
            <Plus className="h-4 w-4" />
            Add Reminder
          </button>
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
        {notice && (
          <p className="text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2">
            {notice}
          </p>
        )}
      </form>

      {/* Reminders List */}
      {reminders.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
          <AlertTriangle className="h-8 w-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No reminders yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add tasks with priorities, due dates, or daily/weekly recurrence
            above.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingReminders.length > 0 || effortFilter !== "all" ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
                  Pending ({pendingReminders.length}) · Top 3 Pinned:{" "}
                  {pinnedCount}/3
                </h3>

                <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-medium">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "quick", label: "Quick <15m" },
                      { id: "medium", label: "Medium" },
                      { id: "deep", label: "Deep" },
                    ] as const
                  ).map((ef) => (
                    <button
                      key={ef.id}
                      type="button"
                      onClick={() => setEffortFilter(ef.id)}
                      className={`px-2 py-1 rounded-md transition cursor-pointer ${
                        effortFilter === ef.id
                          ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {ef.label}
                    </button>
                  ))}
                </div>
              </div>
              {pendingReminders.map((r) => {
                const isOverdue = Boolean(r.dueDate && r.dueDate < today);
                const isDueToday = Boolean(r.dueDate && r.dueDate === today);
                const isPinned = r.pinnedDate === today;
                const effortLabel =
                  r.effort === "quick"
                    ? "Quick <15m"
                    : r.effort === "deep"
                    ? "Deep 60m+"
                    : "Medium";

                return (
                  <div
                    key={r._id}
                    className={`bg-white dark:bg-slate-900 border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isPinned
                        ? "border-indigo-400 dark:border-indigo-700 ring-1 ring-indigo-500/20"
                        : isOverdue
                        ? "border-red-300 dark:border-red-800 ring-1 ring-red-500/20"
                        : r.priority === "high"
                        ? "border-amber-300 dark:border-amber-800"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {isPinned && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                            <Pin className="h-3 w-3" />
                            Today&apos;s Focus
                          </span>
                        )}
                        <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
                          {r.key}
                        </span>

                        <select
                          aria-label="Priority"
                          value={r.priority}
                          disabled={busy}
                          onChange={(e) =>
                            handleChangePriority(
                              r._id,
                              e.target.value as "low" | "medium" | "high"
                            )
                          }
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border cursor-pointer focus:outline-none ${
                            r.priority === "high"
                              ? "bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800"
                              : r.priority === "medium"
                              ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>

                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                          <Zap className="h-3 w-3 text-indigo-500" />
                          {effortLabel}
                        </span>

                        {(r.snoozeCount || 0) >= 2 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800 px-2 py-0.5 rounded-full">
                            Postponed {r.snoozeCount}x
                          </span>
                        )}

                        {isOverdue && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950 px-2 py-0.5 rounded-full">
                            <Clock className="h-3 w-3" />
                            Overdue ({r.dueDate})
                          </span>
                        )}
                        {isDueToday && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded-full">
                            <Calendar className="h-3 w-3" />
                            Due Today
                          </span>
                        )}
                        {r.dueDate && !isOverdue && !isDueToday && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <Calendar className="h-3 w-3" />
                            {r.dueDate}
                          </span>
                        )}
                        {r.recurrence !== "none" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-full">
                            <Repeat className="h-3 w-3" />
                            {r.recurrence}
                            {r.completedCount > 0 && ` (${r.completedCount}x)`}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300 break-words">
                        {r.value}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleTogglePin(r)}
                        title={
                          isPinned
                            ? "Remove from Today's Top 3"
                            : "Pin to Today's Top 3"
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                          isPinned
                            ? "bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                            : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                        {isPinned ? "Pinned" : "Pin"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSnoozeTomorrow(r._id)}
                        title="Snooze to tomorrow"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium transition cursor-pointer"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                        Tomorrow
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleStatus(r._id, "done")}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {r.recurrence !== "none" ? "Complete" : "Done"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(r._id)}
                        title="Delete reminder"
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded transition cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {doneReminders.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Completed ({doneReminders.length})
              </h3>
              {doneReminders.map((r) => (
                <div
                  key={r._id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 opacity-80"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 line-through">
                        {r.key}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="h-3 w-3" />
                        Done
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 line-through">
                      {r.value}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleStatus(r._id, "pending")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium transition cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reopen
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(r._id)}
                      title="Delete reminder"
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
