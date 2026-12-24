"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";

export interface ReminderItem {
  _id: string;
  key: string;
  value: string;
  status: "pending" | "done";
  createdAt: string;
}

interface RemindersManagerProps {
  reminders: ReminderItem[];
  onRefresh: () => Promise<void>;
}

export default function RemindersManager({
  reminders,
  onRefresh,
}: RemindersManagerProps) {
  const [keyInput, setKeyInput] = useState("");
  const [valueInput, setValueInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleAddReminder(e: React.FormEvent) {
    e.preventDefault();
    if (!keyInput.trim() || !valueInput.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: keyInput.trim(),
          value: valueInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add reminder.");
        return;
      }
      setKeyInput("");
      setValueInput("");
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
    try {
      const res = await fetch("/api/reminders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to update reminder.");
        return;
      }
      await onRefresh();
    } catch {
      setError("Network error while updating reminder.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    setError("");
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

  const pendingReminders = reminders.filter((r) => r.status === "pending");
  const doneReminders = reminders.filter((r) => r.status === "done");

  return (
    <div className="space-y-6">
      {/* Add Reminder Form */}
      <form
        onSubmit={handleAddReminder}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          Add Reminder (Key-Value)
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
              Value (Reminder details)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                maxLength={1000}
                required
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                placeholder="What needs to be done..."
                className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={busy || !keyInput.trim() || !valueInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium transition cursor-pointer shrink-0 w-full sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                Add Reminder
              </button>
            </div>
          </div>
        </div>
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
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
            Add a key-value reminder above to track important to-dos.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingReminders.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
                Pending ({pendingReminders.length})
              </h3>
              {pendingReminders.map((r) => (
                <div
                  key={r._id}
                  className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
                        {r.key}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-full">
                        <Clock className="h-3 w-3" />
                        Pending
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">
                      {r.value}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleStatus(r._id, "done")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Done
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
