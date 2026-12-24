import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { User } from "@/models/User";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const user = await User.findById(session.userId)
      .select("ntfyTopic alertEnabled alertTimezone lastAlertSentDate")
      .lean();

    return NextResponse.json(
      {
        ntfyTopic: user?.ntfyTopic || "",
        alertEnabled: Boolean(user?.alertEnabled),
        alertTimezone: user?.alertTimezone || "Asia/Kolkata",
        lastAlertSentDate: user?.lastAlertSentDate || "",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/alerts/settings error:", error);
    return NextResponse.json(
      { error: "Failed to load alert settings." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const ntfyTopic =
      typeof body.ntfyTopic === "string"
        ? body.ntfyTopic.trim().replace(/\s+/g, "-")
        : "";
    const alertEnabled = Boolean(body.alertEnabled);
    const alertTimezone =
      typeof body.alertTimezone === "string" && body.alertTimezone.trim()
        ? body.alertTimezone.trim()
        : "Asia/Kolkata";

    if (alertEnabled && !ntfyTopic) {
      return NextResponse.json(
        { error: "Please enter an ntfy.sh topic name to enable mobile alerts." },
        { status: 400 }
      );
    }

    if (ntfyTopic.length > 100) {
      return NextResponse.json(
        { error: "Topic name must be 100 characters or fewer." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    await User.updateOne(
      { _id: session.userId },
      { ntfyTopic, alertEnabled, alertTimezone }
    );

    return NextResponse.json(
      { ntfyTopic, alertEnabled, alertTimezone },
      { status: 200 }
    );
  } catch (error) {
    console.error("PUT /api/alerts/settings error:", error);
    return NextResponse.json(
      { error: "Failed to save alert settings." },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const user = await User.findById(session.userId)
      .select("ntfyTopic name")
      .lean();

    if (!user?.ntfyTopic) {
      return NextResponse.json(
        { error: "Save an ntfy.sh topic first before sending a test alert." },
        { status: 400 }
      );
    }

    const res = await fetch(
      `https://ntfy.sh/${encodeURIComponent(user.ntfyTopic)}`,
      {
        method: "POST",
        headers: {
          Title: "Task Manager - Test Alert",
          Priority: "high",
          Tags: "bell",
        },
        body: `Hi ${user.name}, your 10:00 PM mobile alert is connected!`,
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to reach ntfy.sh." },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("POST /api/alerts/settings test error:", error);
    return NextResponse.json(
      { error: "Failed to send test alert." },
      { status: 500 }
    );
  }
}
