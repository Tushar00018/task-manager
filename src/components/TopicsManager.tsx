"use client";

import React, { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FolderPlus,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

export interface SubheadingItem {
  _id: string;
  title: string;
  order: number;
}

export interface ChapterItem {
  _id: string;
  title: string;
  order: number;
  subheadings: SubheadingItem[];
}

export interface TopicItem {
  _id: string;
  title: string;
  order: number;
  chapters: ChapterItem[];
}

interface TopicsManagerProps {
  topics: TopicItem[];
  completedKeys: Set<string>;
  onRefresh: () => Promise<void>;
}

export default function TopicsManager({
  topics,
  completedKeys,
  onRefresh,
}: TopicsManagerProps) {
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [chapterInputs, setChapterInputs] = useState<Record<string, string>>(
    {}
  );
  const [subheadingInputs, setSubheadingInputs] = useState<
    Record<string, string>
  >({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "done">(
    "all"
  );
  const [collapsedChapters, setCollapsedChapters] = useState<
    Record<string, boolean>
  >({});

  function toggleChapter(chapterId: string) {
    setCollapsedChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  }

  async function handleCreateTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_topic",
          title: newTopicTitle.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add topic.");
        return;
      }
      setNewTopicTitle("");
      await onRefresh();
    } catch {
      setError("Network error while adding topic.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddChapter(topicId: string) {
    const title = (chapterInputs[topicId] || "").trim();
    if (!title) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add_chapter", topicId, title }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add chapter.");
        return;
      }
      setChapterInputs((prev) => ({ ...prev, [topicId]: "" }));
      await onRefresh();
    } catch {
      setError("Network error while adding chapter.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddSubheading(topicId: string, chapterId: string) {
    const key = `${topicId}:${chapterId}`;
    const title = (subheadingInputs[key] || "").trim();
    if (!title) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_subheading",
          topicId,
          chapterId,
          title,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add subheading.");
        return;
      }
      setSubheadingInputs((prev) => ({ ...prev, [key]: "" }));
      await onRefresh();
    } catch {
      setError("Network error while adding subheading.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(payload: {
    type: "topic" | "chapter" | "subheading";
    topicId: string;
    chapterId?: string;
    subheadingId?: string;
  }) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/topics", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to delete item.");
        return;
      }
      await onRefresh();
    } catch {
      setError("Network error while deleting.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSeedRoadmap() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/topics/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to import roadmap.");
        return;
      }
      await onRefresh();
    } catch {
      setError("Network error while importing roadmap.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Add Topic Heading Form */}
      <form
        onSubmit={handleCreateTopic}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <FolderPlus className="h-4 w-4 text-indigo-600" />
            Add New Topic (Heading)
          </h2>
          {!topics.some((t) => t.title === "Java Backend Engineering") && (
            <button
              type="button"
              disabled={busy}
              onClick={handleSeedRoadmap}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-medium border border-emerald-200 dark:border-emerald-800 transition cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Import Java Backend Roadmap (8 Phases)
            </button>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newTopicTitle}
            onChange={(e) => setNewTopicTitle(e.target.value)}
            maxLength={150}
            placeholder="e.g., System Design, React Fundamentals, Backend APIs..."
            className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={busy || !newTopicTitle.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Topic
          </button>
        </div>
        {error && (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
      </form>

      {/* Search & Status Filter Bar */}
      {topics.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
          <div className="relative flex-1 min-w-0">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics, chapters, or subheadings..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-medium self-start sm:self-auto">
            {(["all", "pending", "done"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-md capitalize transition cursor-pointer ${
                  statusFilter === st
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Topics List */}
      {topics.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
          <BookOpen className="h-8 w-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No topics added yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add a topic heading above, then add sequential chapters and
            subheadings.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {topics.map((topic, tIdx) => {
            const topicItemKeys: string[] = [];
            for (const ch of topic.chapters) {
              if (ch.subheadings.length > 0) {
                for (const sub of ch.subheadings) {
                  topicItemKeys.push(`${topic._id}:${ch._id}:${sub._id}`);
                }
              } else {
                topicItemKeys.push(`${topic._id}:${ch._id}`);
              }
            }
            const topicDoneCount = topicItemKeys.filter((k) =>
              completedKeys.has(k)
            ).length;
            const topicTotalCount = topicItemKeys.length;
            const topicPct =
              topicTotalCount > 0
                ? Math.round((topicDoneCount / topicTotalCount) * 100)
                : 0;
            const topicDone =
              topicTotalCount > 0 && topicDoneCount === topicTotalCount;

            return (
              <div
                key={topic._id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center justify-center h-6 px-2 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
                        Topic {tIdx + 1}
                      </span>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {topic.title}
                      </h3>
                      {topicDone ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="h-3 w-3" />
                          Done
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 rounded-full">
                          <Clock className="h-3 w-3" />
                          Pending
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleDelete({ type: "topic", topicId: topic._id })
                      }
                      title="Delete topic"
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {topicTotalCount > 0 && (
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                          style={{ width: `${topicPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                        {topicDoneCount}/{topicTotalCount} ({topicPct}%)
                      </span>
                    </div>
                  )}
                </div>

                {/* Chapters */}
                <div className="pl-3 sm:pl-5 border-l-2 border-slate-200 dark:border-slate-800 space-y-3">
                  {topic.chapters.map((chapter, cIdx) => {
                    const chapterKey = `${topic._id}:${chapter._id}`;
                    const chapterCompleted =
                      chapter.subheadings.length === 0
                        ? completedKeys.has(chapterKey)
                        : chapter.subheadings.every((sub) =>
                            completedKeys.has(
                              `${topic._id}:${chapter._id}:${sub._id}`
                            )
                          );

                    const q = searchQuery.trim().toLowerCase();
                    const chapterMatchesQuery =
                      !q ||
                      topic.title.toLowerCase().includes(q) ||
                      chapter.title.toLowerCase().includes(q) ||
                      chapter.subheadings.some((s) =>
                        s.title.toLowerCase().includes(q)
                      );
                    if (!chapterMatchesQuery) return null;

                    if (statusFilter === "done" && !chapterCompleted && chapter.subheadings.length === 0) {
                      return null;
                    }
                    if (statusFilter === "pending" && chapterCompleted) {
                      return null;
                    }

                    const isCollapsed = Boolean(collapsedChapters[chapter._id]);

                    return (
                      <div
                        key={chapter._id}
                        className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleChapter(chapter._id)}
                            className="flex flex-wrap items-center gap-2 text-left cursor-pointer min-w-0"
                          >
                            {isCollapsed ? (
                              <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                            )}
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              Ch {cIdx + 1}.
                            </span>
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                              {chapter.title}
                            </span>
                            {chapterCompleted ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                                <CheckCircle2 className="h-3 w-3" />
                                Done
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-full">
                                <Clock className="h-3 w-3" />
                                Pending
                              </span>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleDelete({
                                type: "chapter",
                                topicId: topic._id,
                                chapterId: chapter._id,
                              })
                            }
                            title="Delete chapter"
                            className="p-1 text-slate-400 hover:text-red-600 rounded transition cursor-pointer shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Subheadings */}
                        {!isCollapsed && chapter.subheadings.length > 0 && (
                          <ul className="space-y-1.5 pl-4">
                            {chapter.subheadings.map((sub, sIdx) => {
                              const subKey = `${topic._id}:${chapter._id}:${sub._id}`;
                              const isDone = completedKeys.has(subKey);
                              if (statusFilter === "done" && !isDone) return null;
                              if (statusFilter === "pending" && isDone) return null;
                              if (
                                q &&
                                !topic.title.toLowerCase().includes(q) &&
                                !chapter.title.toLowerCase().includes(q) &&
                                !sub.title.toLowerCase().includes(q)
                              ) {
                                return null;
                              }
                              return (
                                <li
                                  key={sub._id}
                                  className="flex items-center justify-between gap-2 text-sm text-slate-700 dark:text-slate-300"
                                >
                                  <div className="flex flex-wrap items-center gap-2">
                                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                                    <span className="text-xs text-slate-400">
                                      {cIdx + 1}.{sIdx + 1}
                                    </span>
                                    <span>{sub.title}</span>
                                    {isDone ? (
                                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                                        <CheckCircle2 className="h-3 w-3" />
                                        Done
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-full">
                                        <Clock className="h-3 w-3" />
                                        Pending
                                      </span>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      handleDelete({
                                        type: "subheading",
                                        topicId: topic._id,
                                        chapterId: chapter._id,
                                        subheadingId: sub._id,
                                      })
                                    }
                                    title="Delete subheading"
                                    className="p-1 text-slate-400 hover:text-red-600 rounded transition cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}

                        {/* Add Subheading Input */}
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={subheadingInputs[chapterKey] || ""}
                            onChange={(e) =>
                              setSubheadingInputs((prev) => ({
                                ...prev,
                                [chapterKey]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddSubheading(topic._id, chapter._id);
                              }
                            }}
                            maxLength={150}
                            placeholder="Add sequential subheading..."
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                          <button
                            type="button"
                            disabled={
                              busy ||
                              !(subheadingInputs[chapterKey] || "").trim()
                            }
                            onClick={() =>
                              handleAddSubheading(topic._id, chapter._id)
                            }
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 disabled:opacity-40 transition cursor-pointer"
                          >
                            + Subheading
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add Chapter Input */}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={chapterInputs[topic._id] || ""}
                      onChange={(e) =>
                        setChapterInputs((prev) => ({
                          ...prev,
                          [topic._id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddChapter(topic._id);
                        }
                      }}
                      maxLength={150}
                      placeholder="Add next sequential chapter..."
                      className="flex-1 min-w-0 px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      disabled={
                        busy || !(chapterInputs[topic._id] || "").trim()
                      }
                      onClick={() => handleAddChapter(topic._id)}
                      className="px-3 py-1.5 text-sm font-medium rounded-lg bg-indigo-50 dark:bg-indigo-950 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 disabled:opacity-40 transition cursor-pointer"
                    >
                      + Chapter
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
