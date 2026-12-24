import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { getLocalDateString } from "@/lib/date";
import { Reminder } from "@/models/Reminder";

function addDaysToDateStr(dateStr: string, days: number): string {
  const base =
    /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : getLocalDateString();
  const [y, m, d] = base.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const reminders = await Reminder.find({ userId: user.userId })
      .sort({ status: -1, createdAt: -1 })
      .lean();

    const normalized = reminders.map((r) => ({
      ...r,
      _id: r._id.toString(),
      userId: r.userId.toString(),
      priority: r.priority || "medium",
      effort: r.effort || "medium",
      dueDate: r.dueDate || "",
      pinnedDate: r.pinnedDate || "",
      snoozeCount: r.snoozeCount || 0,
      recurrence: r.recurrence || "none",
      completedCount: r.completedCount || 0,
    }));

    return NextResponse.json({ reminders: normalized }, { status: 200 });
  } catch (error) {
    console.error("GET /api/reminders error:", error);
    return NextResponse.json(
      { error: "Failed to load reminders." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const key = typeof body.key === "string" ? body.key.trim() : "";
    const value = typeof body.value === "string" ? body.value.trim() : "";
    const priority =
      body.priority === "high" || body.priority === "low"
        ? body.priority
        : "medium";
    const effort =
      body.effort === "quick" || body.effort === "deep"
        ? body.effort
        : "medium";
    const dueDate =
      typeof body.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)
        ? body.dueDate
        : "";
    const recurrence =
      body.recurrence === "daily" || body.recurrence === "weekly"
        ? body.recurrence
        : "none";

    if (!key || key.length > 40) {
      return NextResponse.json(
        { error: "Reminder key is required (max 40 characters)." },
        { status: 400 }
      );
    }

    if (!value || value.length > 1000) {
      return NextResponse.json(
        { error: "Reminder value is required (max 1000 characters)." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const created = await Reminder.create({
      userId: user.userId,
      key,
      value,
      status: "pending",
      priority,
      effort,
      dueDate,
      pinnedDate: "",
      snoozeCount: 0,
      recurrence,
      completedCount: 0,
    });

    return NextResponse.json({ reminder: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/reminders error:", error);
    return NextResponse.json(
      { error: "Failed to create reminder." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid reminder ID." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const existing = await Reminder.findOne({ _id: id, userId: user.userId });
    if (!existing) {
      return NextResponse.json(
        { error: "Reminder not found." },
        { status: 404 }
      );
    }

    if (typeof body.key === "string" && body.key.trim()) {
      existing.key = body.key.trim().slice(0, 40);
    }
    if (typeof body.value === "string" && body.value.trim()) {
      existing.value = body.value.trim().slice(0, 1000);
    }
    if (
      body.priority === "high" ||
      body.priority === "medium" ||
      body.priority === "low"
    ) {
      existing.priority = body.priority;
    }
    if (
      body.effort === "quick" ||
      body.effort === "medium" ||
      body.effort === "deep"
    ) {
      existing.effort = body.effort;
    }
    if (typeof body.pinnedDate === "string") {
      if (body.pinnedDate && /^\d{4}-\d{2}-\d{2}$/.test(body.pinnedDate)) {
        const pinnedCount = await Reminder.countDocuments({
          userId: user.userId,
          status: "pending",
          pinnedDate: body.pinnedDate,
          _id: { $ne: existing._id },
        });
        if (pinnedCount >= 3) {
          return NextResponse.json(
            {
              error:
                "Today's Top 3 limit reached. Unpin one task before pinning another.",
            },
            { status: 400 }
          );
        }
        existing.pinnedDate = body.pinnedDate;
      } else {
        existing.pinnedDate = "";
      }
    }
    if (body.action === "snooze_tomorrow") {
      const today = getLocalDateString();
      const base =
        existing.dueDate && existing.dueDate > today ? existing.dueDate : today;
      existing.dueDate = addDaysToDateStr(base, 1);
      existing.snoozeCount = (existing.snoozeCount || 0) + 1;
      existing.pinnedDate = "";
    }
    if (typeof body.dueDate === "string") {
      existing.dueDate = /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)
        ? body.dueDate
        : "";
    }
    if (
      body.recurrence === "none" ||
      body.recurrence === "daily" ||
      body.recurrence === "weekly"
    ) {
      existing.recurrence = body.recurrence;
    }

    let recurringRescheduled = false;
    if (body.status === "done") {
      existing.completedCount = (existing.completedCount || 0) + 1;
      existing.lastCompletedAt = new Date();

      if (existing.recurrence === "daily" || existing.recurrence === "weekly") {
        const stepDays = existing.recurrence === "daily" ? 1 : 7;
        const today = getLocalDateString();
        const baseDate =
          existing.dueDate && existing.dueDate > today
            ? existing.dueDate
            : today;
        existing.dueDate = addDaysToDateStr(baseDate, stepDays);
        existing.status = "pending";
        recurringRescheduled = true;
      } else {
        existing.status = "done";
      }
    } else if (body.status === "pending") {
      existing.status = "pending";
    }

    await existing.save();

    return NextResponse.json(
      { reminder: existing, recurringRescheduled },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/reminders error:", error);
    return NextResponse.json(
      { error: "Failed to update reminder." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid reminder ID." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    await Reminder.deleteOne({ _id: id, userId: user.userId });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/reminders error:", error);
    return NextResponse.json(
      { error: "Failed to delete reminder." },
      { status: 500 }
    );
  }
}
