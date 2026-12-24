import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getDateStringInTimezone } from "@/lib/date";
import { User } from "@/models/User";
import { Update } from "@/models/Update";

async function runDailyAlertCheck(request: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
      const authHeader = request.headers.get("authorization");
      const querySecret = request.nextUrl.searchParams.get("secret");
      if (authHeader !== `Bearer ${cronSecret}` && querySecret !== cronSecret) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    await connectToDatabase();

    const users = await User.find({
      alertEnabled: true,
      ntfyTopic: { $exists: true, $ne: "" },
    }).lean();

    let alerted = 0;
    let skipped = 0;

    for (const user of users) {
      const tz = user.alertTimezone || "Asia/Kolkata";
      const todayDate = getDateStringInTimezone(tz);

      if (user.lastAlertSentDate === todayDate) {
        skipped++;
        continue;
      }

      const existingUpdate = await Update.findOne({
        userId: user._id,
        date: todayDate,
      }).lean();

      if (existingUpdate) {
        skipped++;
        continue;
      }

      const topic = user.ntfyTopic!.trim();
      const pushRes = await fetch(
        `https://ntfy.sh/${encodeURIComponent(topic)}`,
        {
          method: "POST",
          headers: {
            Title: "Daily Update Missing (10:00 PM)",
            Priority: "high",
            Tags: "warning",
          },
          body: `Hi ${user.name}, it's 10:00 PM and you haven't shared your daily update for ${todayDate} yet!`,
        }
      );

      if (pushRes.ok) {
        await User.updateOne(
          { _id: user._id },
          { lastAlertSentDate: todayDate }
        );
        alerted++;
      }
    }

    return NextResponse.json(
      {
        checked: users.length,
        alerted,
        skipped,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Daily alert cron error:", error);
    return NextResponse.json(
      { error: "Failed to process daily alerts." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return runDailyAlertCheck(request);
}

export async function POST(request: NextRequest) {
  return runDailyAlertCheck(request);
}
