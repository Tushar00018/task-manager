import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Topic } from "@/models/Topic";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const topics = await Topic.find({ userId: user.userId })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    const normalized = topics.map((t) => ({
      ...t,
      _id: t._id.toString(),
      userId: t.userId.toString(),
      chapters: [...(t.chapters || [])]
        .sort((a, b) => a.order - b.order)
        .map((c) => ({
          ...c,
          _id: c._id.toString(),
          subheadings: [...(c.subheadings || [])]
            .sort((a, b) => a.order - b.order)
            .map((s) => ({
              ...s,
              _id: s._id.toString(),
            })),
        })),
    }));

    return NextResponse.json({ topics: normalized }, { status: 200 });
  } catch (error) {
    console.error("GET /api/topics error:", error);
    return NextResponse.json(
      { error: "Failed to load topics." },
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
    const action = body.action as string | undefined;

    await connectToDatabase();

    if (action === "create_topic" || !action) {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title || title.length > 150) {
        return NextResponse.json(
          { error: "Topic heading is required (max 150 characters)." },
          { status: 400 }
        );
      }

      const lastTopic = await Topic.findOne({ userId: user.userId })
        .sort({ order: -1 })
        .lean();
      const nextOrder = lastTopic ? lastTopic.order + 1 : 1;

      const rawChapters = Array.isArray(body.chapters) ? body.chapters : [];
      const chapters = rawChapters
        .map((ch: { title?: string; subheadings?: Array<{ title?: string }> }, idx: number) => {
          const chTitle = typeof ch?.title === "string" ? ch.title.trim() : "";
          if (!chTitle) return null;
          const rawSubs = Array.isArray(ch.subheadings) ? ch.subheadings : [];
          const subheadings = rawSubs
            .map((sub, subIdx) => {
              const sTitle =
                typeof sub?.title === "string" ? sub.title.trim() : "";
              if (!sTitle) return null;
              return { title: sTitle, order: subIdx + 1 };
            })
            .filter(Boolean);
          return {
            title: chTitle,
            order: idx + 1,
            subheadings,
          };
        })
        .filter(Boolean);

      const created = await Topic.create({
        userId: user.userId,
        title,
        order: nextOrder,
        chapters,
      });

      return NextResponse.json({ topic: created }, { status: 201 });
    }

    if (action === "add_chapter") {
      const topicId = typeof body.topicId === "string" ? body.topicId : "";
      const title = typeof body.title === "string" ? body.title.trim() : "";

      if (!mongoose.Types.ObjectId.isValid(topicId)) {
        return NextResponse.json(
          { error: "Invalid topic ID." },
          { status: 400 }
        );
      }
      if (!title || title.length > 150) {
        return NextResponse.json(
          { error: "Chapter title is required (max 150 characters)." },
          { status: 400 }
        );
      }

      const topic = await Topic.findOne({
        _id: topicId,
        userId: user.userId,
      });
      if (!topic) {
        return NextResponse.json(
          { error: "Topic not found." },
          { status: 404 }
        );
      }

      const maxOrder = topic.chapters.reduce(
        (max, c) => (c.order > max ? c.order : max),
        0
      );
      topic.chapters.push({
        _id: new mongoose.Types.ObjectId(),
        title,
        order: maxOrder + 1,
        subheadings: [],
      });

      await topic.save();
      return NextResponse.json({ topic }, { status: 201 });
    }

    if (action === "add_subheading") {
      const topicId = typeof body.topicId === "string" ? body.topicId : "";
      const chapterId =
        typeof body.chapterId === "string" ? body.chapterId : "";
      const title = typeof body.title === "string" ? body.title.trim() : "";

      if (
        !mongoose.Types.ObjectId.isValid(topicId) ||
        !mongoose.Types.ObjectId.isValid(chapterId)
      ) {
        return NextResponse.json(
          { error: "Invalid topic or chapter ID." },
          { status: 400 }
        );
      }
      if (!title || title.length > 150) {
        return NextResponse.json(
          { error: "Subheading title is required (max 150 characters)." },
          { status: 400 }
        );
      }

      const topic = await Topic.findOne({
        _id: topicId,
        userId: user.userId,
      });
      if (!topic) {
        return NextResponse.json(
          { error: "Topic not found." },
          { status: 404 }
        );
      }

      const chapter = topic.chapters.find(
        (c) => c._id.toString() === chapterId
      );
      if (!chapter) {
        return NextResponse.json(
          { error: "Chapter not found." },
          { status: 404 }
        );
      }

      const maxOrder = chapter.subheadings.reduce(
        (max, s) => (s.order > max ? s.order : max),
        0
      );
      chapter.subheadings.push({
        _id: new mongoose.Types.ObjectId(),
        title,
        order: maxOrder + 1,
      });

      await topic.save();
      return NextResponse.json({ topic }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    console.error("POST /api/topics error:", error);
    return NextResponse.json(
      { error: "Failed to save topic item." },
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
    const type = body.type as string;
    const topicId = typeof body.topicId === "string" ? body.topicId : "";
    const chapterId =
      typeof body.chapterId === "string" ? body.chapterId : "";
    const subheadingId =
      typeof body.subheadingId === "string" ? body.subheadingId : "";

    if (!mongoose.Types.ObjectId.isValid(topicId)) {
      return NextResponse.json({ error: "Invalid topic ID." }, { status: 400 });
    }

    await connectToDatabase();

    if (type === "topic") {
      await Topic.deleteOne({ _id: topicId, userId: user.userId });
      return NextResponse.json({ ok: true });
    }

    const topic = await Topic.findOne({ _id: topicId, userId: user.userId });
    if (!topic) {
      return NextResponse.json({ error: "Topic not found." }, { status: 404 });
    }

    if (type === "chapter") {
      topic.chapters = topic.chapters.filter(
        (c) => c._id.toString() !== chapterId
      );
      await topic.save();
      return NextResponse.json({ ok: true });
    }

    if (type === "subheading") {
      const chapter = topic.chapters.find(
        (c) => c._id.toString() === chapterId
      );
      if (!chapter) {
        return NextResponse.json(
          { error: "Chapter not found." },
          { status: 404 }
        );
      }
      chapter.subheadings = chapter.subheadings.filter(
        (s) => s._id.toString() !== subheadingId
      );
      await topic.save();
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid delete type." }, { status: 400 });
  } catch (error) {
    console.error("DELETE /api/topics error:", error);
    return NextResponse.json(
      { error: "Failed to delete item." },
      { status: 500 }
    );
  }
}
