import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Reminder } from "@/models/Reminder";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const reminders = await Reminder.find({ userId: user.userId })
      .sort({ status: -1, createdAt: -1 }) // "pending" before "done"
      .lean();

    const normalized = reminders.map((r) => ({
      ...r,
      _id: r._id.toString(),
      userId: r.userId.toString(),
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
    const status = body.status;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid reminder ID." },
        { status: 400 }
      );
    }

    if (status !== "pending" && status !== "done") {
      return NextResponse.json(
        { error: "Status must be 'pending' or 'done'." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const updated = await Reminder.findOneAndUpdate(
      { _id: id, userId: user.userId },
      { status },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Reminder not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ reminder: updated }, { status: 200 });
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
