import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { getLocalDateString } from "@/lib/date";
import { getNextSequentialOptions } from "@/lib/sequence";
import { Topic } from "@/models/Topic";
import { Update } from "@/models/Update";

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const queryDate = request.nextUrl.searchParams.get("date");
    const todayDate =
      queryDate && /^\d{4}-\d{2}-\d{2}$/.test(queryDate)
        ? queryDate
        : getLocalDateString();

    await connectToDatabase();

    const [topics, updates] = await Promise.all([
      Topic.find({ userId: user.userId }).sort({ order: 1 }).lean(),
      Update.find({ userId: user.userId }).sort({ date: -1, createdAt: -1 }).lean(),
    ]);

    const todayUpdate = updates.find((u) => u.date === todayDate) || null;
    const { allOptions, availableOptions, lastSharedOrder } =
      getNextSequentialOptions(topics, updates);

    return NextResponse.json(
      {
        todayDate,
        hasUpdatedToday: Boolean(todayUpdate),
        todayUpdate,
        updates,
        availableOptions,
        totalSequenceCount: allOptions.length,
        completedSequenceCount: lastSharedOrder,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/updates error:", error);
    return NextResponse.json(
      { error: "Failed to load updates." },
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
    const date =
      typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
        ? body.date
        : getLocalDateString();
    const mode = body.mode;
    const remark = typeof body.remark === "string" ? body.remark.trim() : "";

    if (mode !== "automatic" && mode !== "manual" && mode !== "both") {
      return NextResponse.json(
        { error: "Mode must be 'automatic', 'manual', or 'both'." },
        { status: 400 }
      );
    }

    if (remark.length > 3000) {
      return NextResponse.json(
        { error: "Remark must be at most 3000 characters." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const existingToday = await Update.findOne({
      userId: user.userId,
      date,
    }).lean();

    if (existingToday) {
      return NextResponse.json(
        {
          error: `You have already shared an update for ${date}. Only one update per day is allowed.`,
        },
        { status: 409 }
      );
    }

    const automaticItems = [];
    if (mode === "automatic" || mode === "both") {
      const selectedKeys: string[] = Array.isArray(body.selectedKeys)
        ? body.selectedKeys.filter((k: unknown) => typeof k === "string")
        : [];

      if (selectedKeys.length === 0) {
        return NextResponse.json(
          { error: "Please select at least one topic item." },
          { status: 400 }
        );
      }

      const [topics, pastUpdates] = await Promise.all([
        Topic.find({ userId: user.userId }).sort({ order: 1 }).lean(),
        Update.find({
          userId: user.userId,
          mode: { $in: ["automatic", "both"] },
        }).lean(),
      ]);

      const { availableOptions } = getNextSequentialOptions(
        topics,
        pastUpdates
      );

      const optionMap = new Map(
        availableOptions.map((opt) => [opt.itemKey, opt])
      );

      for (let i = 0; i < selectedKeys.length; i++) {
        const key = selectedKeys[i];
        const expectedOption = availableOptions[i];
        if (!expectedOption || key !== expectedOption.itemKey) {
          return NextResponse.json(
            {
              error:
                "Automatic updates must be selected strictly in sequential order without skipping.",
            },
            { status: 400 }
          );
        }
        const opt = optionMap.get(key)!;
        automaticItems.push({
          topicId: new mongoose.Types.ObjectId(opt.topicId),
          topicTitle: opt.topicTitle,
          chapterId: new mongoose.Types.ObjectId(opt.chapterId),
          chapterTitle: opt.chapterTitle,
          ...(opt.subheadingId
            ? {
                subheadingId: new mongoose.Types.ObjectId(opt.subheadingId),
                subheadingTitle: opt.subheadingTitle,
              }
            : {}),
          sequenceOrder: opt.sequenceOrder,
        });
      }
    }

    const manualItems: Array<{ key: string; value: string }> = [];
    if (mode === "manual" || mode === "both") {
      const rawItems = Array.isArray(body.manualItems) ? body.manualItems : [];
      if (rawItems.length === 0) {
        return NextResponse.json(
          { error: "Please add at least one key-value update." },
          { status: 400 }
        );
      }

      for (let i = 0; i < rawItems.length; i++) {
        const item = rawItems[i];
        const key = typeof item?.key === "string" ? item.key.trim() : "";
        const value = typeof item?.value === "string" ? item.value.trim() : "";

        if (!key) {
          return NextResponse.json(
            { error: `Item #${i + 1}: Key is required.` },
            { status: 400 }
          );
        }
        if (key.length > 20) {
          return NextResponse.json(
            { error: `Item #${i + 1}: Key must be 20 characters or fewer.` },
            { status: 400 }
          );
        }
        if (!value) {
          return NextResponse.json(
            { error: `Item #${i + 1}: Description value is required.` },
            { status: 400 }
          );
        }
        manualItems.push({ key, value });
      }
    }

    const created = await Update.create({
      userId: user.userId,
      date,
      mode,
      automaticItems,
      manualItems,
      remark,
    });

    return NextResponse.json({ update: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/updates error:", error);
    return NextResponse.json(
      { error: "Failed to save daily update." },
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
    const remark = typeof body.remark === "string" ? body.remark.trim() : "";

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid update ID." }, { status: 400 });
    }

    if (remark.length > 3000) {
      return NextResponse.json(
        { error: "Remark must be at most 3000 characters." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const existing = await Update.findOne({ _id: id, userId: user.userId });
    if (!existing) {
      return NextResponse.json({ error: "Update not found." }, { status: 404 });
    }

    if (existing.mode === "manual" && Array.isArray(body.manualItems)) {
      const rawItems = body.manualItems;
      if (rawItems.length === 0) {
        return NextResponse.json(
          { error: "At least one key-value item is required." },
          { status: 400 }
        );
      }

      const manualItems: Array<{ key: string; value: string }> = [];
      for (let i = 0; i < rawItems.length; i++) {
        const item = rawItems[i];
        const key = typeof item?.key === "string" ? item.key.trim() : "";
        const value = typeof item?.value === "string" ? item.value.trim() : "";
        if (!key || key.length > 20 || !value) {
          return NextResponse.json(
            {
              error: `Item #${i + 1}: Key (1-20 chars) and value are required.`,
            },
            { status: 400 }
          );
        }
        manualItems.push({ key, value });
      }
      existing.manualItems = manualItems;
    }

    existing.remark = remark;
    await existing.save();

    return NextResponse.json({ update: existing }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/updates error:", error);
    return NextResponse.json(
      { error: "Failed to update daily entry." },
      { status: 500 }
    );
  }
}
