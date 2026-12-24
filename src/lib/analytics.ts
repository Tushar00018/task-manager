import type { UpdateRecord } from "@/components/UpdatesHistory";

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  totalDaysShared: number;
  thirtyDayRate: number;
}

export interface HeatmapDay {
  date: string;
  mode: "automatic" | "manual" | "both" | null;
  summary: string;
}

function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export function computeStreaks(
  updates: UpdateRecord[],
  todayDate: string
): StreakStats {
  if (!todayDate || updates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      totalDaysShared: updates.length,
      thirtyDayRate: 0,
    };
  }

  const dateSet = new Set(updates.map((u) => u.date));

  // Current streak: count backwards from today (or yesterday if today not yet shared)
  let currentStreak = 0;
  let cursor = dateSet.has(todayDate) ? todayDate : addDays(todayDate, -1);
  while (dateSet.has(cursor)) {
    currentStreak++;
    cursor = addDays(cursor, -1);
  }

  // Longest streak across all sorted unique dates
  const sortedDates = Array.from(dateSet).sort();
  let longestStreak = 0;
  let run = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0 || addDays(sortedDates[i - 1], 1) === sortedDates[i]) {
      run++;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
  }

  // 30-day consistency
  let hitsIn30 = 0;
  for (let i = 0; i < 30; i++) {
    if (dateSet.has(addDays(todayDate, -i))) {
      hitsIn30++;
    }
  }

  return {
    currentStreak,
    longestStreak,
    totalDaysShared: dateSet.size,
    thirtyDayRate: Math.round((hitsIn30 / 30) * 100),
  };
}

export function computeHeatmapDays(
  updates: UpdateRecord[],
  todayDate: string,
  daysCount: number = 84
): HeatmapDay[] {
  if (!todayDate) return [];
  const byDate = new Map(updates.map((u) => [u.date, u]));
  const result: HeatmapDay[] = [];

  for (let i = daysCount - 1; i >= 0; i--) {
    const date = addDays(todayDate, -i);
    const upd = byDate.get(date);
    if (!upd) {
      result.push({ date, mode: null, summary: "No update" });
    } else if (upd.mode === "both") {
      const autoCount = upd.automaticItems?.length || 0;
      const manCount = upd.manualItems?.length || 0;
      result.push({
        date,
        mode: "both",
        summary: `${autoCount} topic + ${manCount} manual`,
      });
    } else if (upd.mode === "automatic") {
      const count = upd.automaticItems?.length || 0;
      result.push({
        date,
        mode: "automatic",
        summary: `${count} topic item${count === 1 ? "" : "s"} completed`,
      });
    } else {
      const count = upd.manualItems?.length || 0;
      result.push({
        date,
        mode: "manual",
        summary: `${count} manual entr${count === 1 ? "y" : "ies"}`,
      });
    }
  }

  return result;
}

export function computePaceETA(
  updates: UpdateRecord[],
  remainingCount: number,
  todayDate: string
): { avgPerDay: number; estimatedDate: string | null } {
  if (!todayDate || remainingCount <= 0) {
    return { avgPerDay: 0, estimatedDate: null };
  }

  const autoUpdates = updates.filter(
    (u) => u.mode === "automatic" || u.mode === "both"
  );
  if (autoUpdates.length === 0) {
    return { avgPerDay: 0, estimatedDate: null };
  }

  const totalAutoItems = autoUpdates.reduce(
    (sum, u) => sum + (u.automaticItems?.length || 0),
    0
  );
  const avgPerDay = totalAutoItems / autoUpdates.length;
  if (avgPerDay <= 0) return { avgPerDay: 0, estimatedDate: null };

  const daysNeeded = Math.ceil(remainingCount / avgPerDay);
  return {
    avgPerDay: Number(avgPerDay.toFixed(1)),
    estimatedDate: addDays(todayDate, daysNeeded),
  };
}

export function formatUpdateAsMarkdown(update: UpdateRecord): string {
  const lines: string[] = [`### Daily Update — ${update.date} (${update.mode})`];

  if (update.automaticItems && update.automaticItems.length > 0) {
    for (const item of update.automaticItems) {
      const sub = item.subheadingTitle ? ` > ${item.subheadingTitle}` : "";
      lines.push(
        `- **#${item.sequenceOrder}** ${item.topicTitle} > ${item.chapterTitle}${sub}`
      );
    }
  }
  if (update.manualItems && update.manualItems.length > 0) {
    for (const item of update.manualItems) {
      lines.push(`- **${item.key}**: ${item.value}`);
    }
  }

  if (update.remark) {
    lines.push("", `> **Remark:** ${update.remark}`);
  }

  return lines.join("\n");
}
