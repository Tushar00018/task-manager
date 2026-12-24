import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Topic } from "@/models/Topic";
import { JAVA_BACKEND_ROADMAP_TOPIC } from "@/lib/defaultTopics";

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const existing = await Topic.findOne({
      userId: user.userId,
      title: JAVA_BACKEND_ROADMAP_TOPIC.title,
    }).lean();

    if (existing) {
      return NextResponse.json(
        { error: "Java Backend Engineering roadmap is already in your topics." },
        { status: 409 }
      );
    }

    const lastTopic = await Topic.findOne({ userId: user.userId })
      .sort({ order: -1 })
      .lean();
    const nextOrder = lastTopic ? lastTopic.order + 1 : 1;

    const created = await Topic.create({
      userId: user.userId,
      title: JAVA_BACKEND_ROADMAP_TOPIC.title,
      order: nextOrder,
      chapters: JAVA_BACKEND_ROADMAP_TOPIC.chapters.map((ch, cIdx) => ({
        title: ch.title,
        order: cIdx + 1,
        subheadings: ch.subheadings.map((sub, sIdx) => ({
          title: sub,
          order: sIdx + 1,
        })),
      })),
    });

    return NextResponse.json({ topic: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/topics/seed error:", error);
    return NextResponse.json(
      { error: "Failed to import roadmap topics." },
      { status: 500 }
    );
  }
}
