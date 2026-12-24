"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCircle2, Send, Smartphone, X } from "lucide-react";

interface AlertSettingsModalProps {
  onClose: () => void;
}

export default function AlertSettingsModal({
  onClose,
}: AlertSettingsModalProps) {
  const [ntfyTopic, setNtfyTopic] = useState("");
  const [alertEnabled, setAlertEnabled] = useState(false);
  const [alertTimezone, setAlertTimezone] = useState("Asia/Kolkata");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/alerts/settings");
        if (res.ok) {
          const data = await res.json();
          setNtfyTopic(data.ntfyTopic || "");
          setAlertEnabled(Boolean(data.alertEnabled));
          setAlertTimezone(data.alertTimezone || "Asia/Kolkata");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const res = await fetch("/api/alerts/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ntfyTopic, alertEnabled, alertTimezone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save settings.");
        return;
      }
      setNtfyTopic(data.ntfyTopic);
      setMessage("Settings saved! Install the ntfy app and subscribe to this topic.");
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSendTest() {
    setError("");
    setMessage("");
    setTesting(true);
    try {
      const res = await fetch("/api/alerts/settings", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send test alert.");
        return;
      }
      setMessage("Test notification sent! Check your ntfy mobile app.");
    } catch {
      setError("Network error while sending test notification.");
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                10:00 PM Mobile Alert (Free)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Get notified on your phone if today&apos;s update is missing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Loading settings...
          </div>
        ) : (
          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 rounded-lg p-3 text-xs text-indigo-900 dark:text-indigo-200 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5" />
                100% Free Setup with ntfy.sh:
              </p>
              <p>
                1. Install the free <strong>ntfy</strong> app on Android or iOS.
              </p>
              <p>2. Pick a unique private topic name below and subscribe to it in the app.</p>
              <p>3. At 10:00 PM, if you haven&apos;t shared an update, you&apos;ll get a push alert!</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                ntfy.sh Topic Name
              </label>
              <input
                type="text"
                maxLength={100}
                value={ntfyTopic}
                onChange={(e) => setNtfyTopic(e.target.value)}
                placeholder="e.g., tushar-task-manager-10pm"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Timezone
              </label>
              <select
                value={alertTimezone}
                onChange={(e) => setAlertTimezone(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">
                  America/Los_Angeles (PST)
                </option>
                <option value="Europe/London">Europe/London (GMT)</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={alertEnabled}
                onChange={(e) => setAlertEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-slate-700 dark:text-slate-300">
                Enable daily 10:00 PM missed-update alert
              </span>
            </label>

            {error && (
              <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            {message && (
              <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg px-3 py-2 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled={testing || !ntfyTopic.trim()}
                onClick={handleSendTest}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {testing ? "Sending..." : "Send Test Alert"}
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white cursor-pointer"
              >
                {saving ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
