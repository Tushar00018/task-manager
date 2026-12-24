"use client";

import React, { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import type { SequentialOption } from "@/lib/sequence";

interface ManualPair {
  key: string;
  value: string;
}

interface AddUpdateModalProps {
  todayDate: string;
  availableOptions: SequentialOption[];
  preselectNext?: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export default function AddUpdateModal({
  todayDate,
  availableOptions,
  preselectNext = false,
  onClose,
  onSaved,
}: AddUpdateModalProps) {
  const [mode, setMode] = useState<"" | "automatic" | "manual">(
    preselectNext && availableOptions.length > 0 ? "automatic" : ""
  );
  const [selectedKeys, setSelectedKeys] = useState<string[]>(
    preselectNext && availableOptions.length > 0
      ? [availableOptions[0].itemKey]
      : [""]
  );
  const [manualItems, setManualItems] = useState<ManualPair[]>([
    { key: "", value: "" },
  ]);
  const [remark, setRemark] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleSelectChange(index: number, value: string) {
    setSelectedKeys((prev) => {
      const next = [...prev];
      next[index] = value;
      // If an earlier row is cleared, clear subsequent rows to preserve strict sequence
      if (!value) {
        for (let i = index + 1; i < next.length; i++) {
          next[i] = "";
        }
      }
      return next;
    });
  }

  function addAutomaticSelectRow() {
    if (selectedKeys.length >= availableOptions.length) return;
    setSelectedKeys((prev) => [...prev, ""]);
  }

  function removeAutomaticSelectRow(index: number) {
    // Removing a row truncates from that index onward so no item is skipped
    setSelectedKeys((prev) => prev.slice(0, index));
  }

  function handleManualChange(
    index: number,
    field: "key" | "value",
    val: string
  ) {
    setManualItems((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, [field]: field === "key" ? val.slice(0, 20) : val }
          : item
      )
    );
  }

  function addManualRow() {
    setManualItems((prev) => [...prev, { key: "", value: "" }]);
  }

  function removeManualRow(index: number) {
    setManualItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!mode) {
      setError("Please select an update mode (Automatic or Manual).");
      return;
    }

    if (mode === "automatic") {
      const chosen = Array.from(
        new Set(selectedKeys.filter((k) => k.trim() !== ""))
      );
      if (chosen.length === 0) {
        setError("Please select at least one topic item from the sequence.");
        return;
      }

      setSaving(true);
      try {
        const res = await fetch("/api/updates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date: todayDate,
            mode: "automatic",
            selectedKeys: chosen,
            remark,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Failed to save update.");
          return;
        }
        await onSaved();
        onClose();
      } catch {
        setError("Network error while saving update.");
      } finally {
        setSaving(false);
      }
      return;
    }

    // Manual validation
    for (let i = 0; i < manualItems.length; i++) {
      const k = manualItems[i].key.trim();
      const v = manualItems[i].value.trim();
      if (!k) {
        setError(`Row #${i + 1}: Key is required.`);
        return;
      }
      if (k.length > 20) {
        setError(`Row #${i + 1}: Key must be 20 characters or fewer.`);
        return;
      }
      if (!v) {
        setError(`Row #${i + 1}: Description is required.`);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch("/api/updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: todayDate,
          mode: "manual",
          manualItems,
          remark,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save update.");
        return;
      }
      await onSaved();
      onClose();
    } catch {
      setError("Network error while saving update.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-4 sm:p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Share your updates
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Date: {todayDate} (One update allowed per day)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Initial single select field: Automatic vs Manual */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Update Type
            </label>
            <select
              value={mode}
              onChange={(e) => {
                setMode(e.target.value as "" | "automatic" | "manual");
                setError("");
              }}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select update mode...</option>
              <option value="automatic">Automatic (From Topics Sequence)</option>
              <option value="manual">Manual (Key-Value Entries)</option>
            </select>
          </div>

          {/* Automatic Mode */}
          {mode === "automatic" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Select Topic / Chapter / Subheading (Sequential)
                </label>
                {availableOptions.length > selectedKeys.length &&
                  selectedKeys[selectedKeys.length - 1] !== "" && (
                    <button
                      type="button"
                      onClick={addAutomaticSelectRow}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add next in sequence
                    </button>
                  )}
              </div>

              {availableOptions.length === 0 ? (
                <div className="text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg p-3">
                  No remaining sequential items found. Please add more topics,
                  chapters, or subheadings in the Topics tab, or switch to
                  Manual mode.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedKeys.map((val, idx) => {
                    const nextSequentialOption = availableOptions[idx];
                    if (!nextSequentialOption) return null;
                    const prevSelected =
                      idx === 0 || selectedKeys[idx - 1] !== "";

                    return (
                      <div key={idx} className="flex items-center gap-2">
                        <select
                          value={val}
                          disabled={!prevSelected}
                          onChange={(e) =>
                            handleSelectChange(idx, e.target.value)
                          }
                          className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">
                            Select #{nextSequentialOption.sequenceOrder} in
                            sequence...
                          </option>
                          <option value={nextSequentialOption.itemKey}>
                            #{nextSequentialOption.sequenceOrder} —{" "}
                            {nextSequentialOption.label}
                          </option>
                        </select>
                        {selectedKeys.length > 1 && idx > 0 && (
                          <button
                            type="button"
                            onClick={() => removeAutomaticSelectRow(idx)}
                            className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                            title="Remove from here"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Strict sequential order: each step unlocks only the
                    immediate next item after your previous selection.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Manual Mode */}
          {mode === "manual" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Key-Value Updates
                </label>
                <button
                  type="button"
                  onClick={addManualRow}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Key-Value
                </button>
              </div>

              <div className="space-y-3">
                {manualItems.map((pair, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                            Key (Short topic/chapter label)
                          </span>
                          <span
                            className={`text-xs ${
                              pair.key.length >= 20
                                ? "text-amber-600 font-medium"
                                : "text-slate-400"
                            }`}
                          >
                            {pair.key.length}/20
                          </span>
                        </div>
                        <input
                          type="text"
                          maxLength={20}
                          value={pair.key}
                          onChange={(e) =>
                            handleManualChange(idx, "key", e.target.value)
                          }
                          placeholder="e.g., Auth API (max 20)"
                          className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      {manualItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeManualRow(idx)}
                          className="mt-5 p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Remove row"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Value (Description of work done today)
                      </span>
                      <textarea
                        rows={2}
                        value={pair.value}
                        onChange={(e) =>
                          handleManualChange(idx, "value", e.target.value)
                        }
                        placeholder="Describe what you completed for this key..."
                        className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Common Remark Field */}
          {mode !== "" && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Common Remark for {todayDate}
              </label>
              <textarea
                rows={3}
                maxLength={3000}
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="Add any overall notes, blockers, or remarks for today..."
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {error && (
            <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || mode === ""}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition cursor-pointer"
            >
              {saving ? "Saving..." : "Share Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
