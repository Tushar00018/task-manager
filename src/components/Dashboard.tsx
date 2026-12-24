"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Clock,
  LogOut,
  PlusCircle,
} from "lucide-react";
import AuthPanel, { type AuthUser } from "./AuthPanel";
import TopicsManager, { type TopicItem } from "./TopicsManager";
import UpdatesHistory, { type UpdateRecord } from "./UpdatesHistory";
import AddUpdateModal from "./AddUpdateModal";
import RemindersManager, { type ReminderItem } from "./RemindersManager";
import AlertSettingsModal from "./AlertSettingsModal";
import InsightsBar from "./InsightsBar";
import FocusTimer from "./FocusTimer";
import { getLocalDateString } from "@/lib/date";
import type { SequentialOption } from "@/lib/sequence";

export default function Dashboard() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<"updates" | "topics" | "reminders">(
    "updates"
  );

  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [updates, setUpdates] = useState<UpdateRecord[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [availableOptions, setAvailableOptions] = useState<SequentialOption[]>(
    []
  );
  const [hasUpdatedToday, setHasUpdatedToday] = useState(false);
  const [totalSequenceCount, setTotalSequenceCount] = useState(0);
  const [completedSequenceCount, setCompletedSequenceCount] = useState(0);
  const [todayDate, setTodayDate] = useState("");
  const [loadingData, setLoadingData] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [preselectNext, setPreselectNext] = useState(false);
  const [showRemindersPopover, setShowRemindersPopover] = useState(false);
  const [showAlertSettings, setShowAlertSettings] = useState(false);

  const loadData = useCallback(async () => {
    const currentLocalDate = getLocalDateString();
    const [topicsRes, updatesRes, remindersRes] = await Promise.all([
      fetch("/api/topics"),
      fetch(`/api/updates?date=${currentLocalDate}`),
      fetch("/api/reminders"),
    ]);

    setTodayDate(currentLocalDate);

    if (topicsRes.ok) {
      const tData = await topicsRes.json();
      setTopics(tData.topics || []);
    }

    if (updatesRes.ok) {
      const uData = await updatesRes.json();
      setUpdates(uData.updates || []);
      setAvailableOptions(uData.availableOptions || []);
      setHasUpdatedToday(Boolean(uData.hasUpdatedToday));
      setTotalSequenceCount(uData.totalSequenceCount || 0);
      setCompletedSequenceCount(uData.completedSequenceCount || 0);
    }

    if (remindersRes.ok) {
      const rData = await remindersRes.json();
      setReminders(rData.reminders || []);
    }
    setLoadingData(false);
  }, []);

  useEffect(() => {
    async function checkSession() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          setUser(data.user || null);
        }
      } finally {
        setAuthChecked(true);
      }
    }
    checkSession();
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const currentLocalDate = getLocalDateString();
      const [topicsRes, updatesRes, remindersRes] = await Promise.all([
        fetch("/api/topics"),
        fetch(`/api/updates?date=${currentLocalDate}`),
        fetch("/api/reminders"),
      ]);
      if (cancelled) return;
      setTodayDate(currentLocalDate);
      if (topicsRes.ok) {
        const tData = await topicsRes.json();
        setTopics(tData.topics || []);
      }
      if (updatesRes.ok) {
        const uData = await updatesRes.json();
        setUpdates(uData.updates || []);
        setAvailableOptions(uData.availableOptions || []);
        setHasUpdatedToday(Boolean(uData.hasUpdatedToday));
        setTotalSequenceCount(uData.totalSequenceCount || 0);
        setCompletedSequenceCount(uData.completedSequenceCount || 0);
      }
      if (remindersRes.ok) {
        const rData = await remindersRes.json();
        setReminders(rData.reminders || []);
      }
      setLoadingData(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const pendingReminders = useMemo(
    () => reminders.filter((r) => r.status === "pending"),
    [reminders]
  );

  async function handleQuickMarkDone(id: string) {
    const res = await fetch("/api/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "done" }),
    });
    if (res.ok) {
      await loadData();
    }
  }

  const completedKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const upd of updates) {
      if (upd.mode !== "automatic" && upd.mode !== "both") continue;
      for (const item of upd.automaticItems || []) {
        const k = item.subheadingId
          ? `${item.topicId}:${item.chapterId}:${item.subheadingId}`
          : `${item.topicId}:${item.chapterId}`;
        keys.add(k);
      }
    }
    return keys;
  }, [updates]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setTopics([]);
    setUpdates([]);
    setReminders([]);
    setAvailableOptions([]);
    setHasUpdatedToday(false);
    setShowRemindersPopover(false);
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 text-sm">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <AuthPanel onSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold leading-tight truncate">
                Task & Daily Updates
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {user.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* 10:00 PM Mobile Alert Settings */}
            <button
              type="button"
              onClick={() => setShowAlertSettings(true)}
              title="10:00 PM Mobile Alert Settings"
              aria-label="10:00 PM Mobile Alert Settings"
              className="inline-flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <Bell className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">10 PM Alert</span>
            </button>

            {/* Navbar Danger Sign Reminder Icon with Badge */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowRemindersPopover((prev) => !prev)}
                title="View Pending Reminders"
                aria-label="View Pending Reminders"
                className={`relative p-2 rounded-lg border transition cursor-pointer ${
                  pendingReminders.length > 0
                    ? "border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50"
                    : "border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5" />
                {pendingReminders.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center shadow-xs">
                    {pendingReminders.length}
                  </span>
                )}
              </button>

              {showRemindersPopover && (
                <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg z-40 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="text-sm font-semibold flex items-center gap-1.5 text-slate-900 dark:text-white">
                      <AlertTriangle className="h-4 w-4 text-red-500" />
                      Reminders ({pendingReminders.length} pending)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("reminders");
                        setShowRemindersPopover(false);
                      }}
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Open tab
                    </button>
                  </div>

                  {pendingReminders.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
                      All reminders are done!
                    </p>
                  ) : (
                    <div className="max-h-64 overflow-y-auto space-y-2">
                      {pendingReminders.map((r) => (
                        <div
                          key={r._id}
                          className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <span className="inline-block text-[11px] font-semibold px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300">
                              {r.key}
                            </span>
                            <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 break-words">
                              {r.value}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickMarkDone(r._id)}
                            className="shrink-0 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium cursor-pointer"
                          >
                            Done
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* Top Action & Stats Banner */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Today ({todayDate})
              </p>
              <p className="text-lg font-semibold mt-1 flex items-center gap-2">
                {hasUpdatedToday ? (
                  <>
                    <CalendarCheck className="h-5 w-5 text-emerald-600" />
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Update Shared
                    </span>
                  </>
                ) : (
                  <>
                    <Clock className="h-5 w-5 text-amber-500" />
                    <span>Pending Update</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Topic Sequence Progress
            </p>
            <p className="text-lg font-semibold mt-1">
              {completedSequenceCount} / {totalSequenceCount}{" "}
              <span className="text-sm font-normal text-slate-500">
                items covered
              </span>
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-center">
            <button
              type="button"
              disabled={hasUpdatedToday || loadingData}
              onClick={() => setShowAddModal(true)}
              title={
                hasUpdatedToday
                  ? "You have already shared an update today. Available again tomorrow."
                  : "Share your daily update"
              }
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 dark:disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-medium transition cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              {hasUpdatedToday ? "Updated for Today" : "Add Updates"}
            </button>
            {hasUpdatedToday && (
              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 mt-1.5">
                Next update unlocks tomorrow
              </p>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 sm:gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
          <button
            type="button"
            onClick={() => setActiveTab("updates")}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap shrink-0 transition cursor-pointer ${
              activeTab === "updates"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <CalendarCheck className="h-4 w-4" />
            Daily Updates ({updates.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("topics")}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap shrink-0 transition cursor-pointer ${
              activeTab === "topics"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Topics & Chapters ({topics.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reminders")}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap shrink-0 transition cursor-pointer ${
              activeTab === "reminders"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <AlertTriangle className="h-4 w-4 text-red-500" />
            Reminders ({pendingReminders.length})
          </button>
        </div>

        {/* Tab Content */}
        {loadingData && updates.length === 0 && topics.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading your workspace...
          </div>
        ) : activeTab === "updates" ? (
          <div className="space-y-6">
            <InsightsBar
              updates={updates}
              availableOptions={availableOptions}
              todayDate={todayDate}
              hasUpdatedToday={hasUpdatedToday}
              onQuickCompleteNext={() => {
                setPreselectNext(true);
                setShowAddModal(true);
              }}
            />
            <FocusTimer
              focusLabel={
                availableOptions[0]
                  ? `#${availableOptions[0].sequenceOrder}: ${
                      availableOptions[0].subheadingTitle ||
                      availableOptions[0].chapterTitle
                    }`
                  : pendingReminders[0]?.key
              }
            />
            <UpdatesHistory
              updates={updates}
              todayDate={todayDate}
              onRefresh={loadData}
            />
          </div>
        ) : activeTab === "topics" ? (
          <TopicsManager
            topics={topics}
            completedKeys={completedKeys}
            onRefresh={loadData}
          />
        ) : (
          <RemindersManager reminders={reminders} onRefresh={loadData} />
        )}
      </main>

      {showAddModal && (
        <AddUpdateModal
          todayDate={todayDate}
          availableOptions={availableOptions}
          preselectNext={preselectNext}
          onClose={() => {
            setShowAddModal(false);
            setPreselectNext(false);
          }}
          onSaved={loadData}
        />
      )}

      {showAlertSettings && (
        <AlertSettingsModal onClose={() => setShowAlertSettings(false)} />
      )}
    </div>
  );
}
