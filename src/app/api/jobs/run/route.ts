import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { runAllJobs, runDailyJobs, runMonthlyJobs, runWeeklyJobs } from "@/lib/jobs";

async function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization");
  if (secret && header === `Bearer ${secret}`) return true;
  if (await getSession()) return true;
  if (!secret && process.env.NODE_ENV !== "production") return true;
  return false;
}

export async function GET(request: NextRequest) {
  if (!(await authorized(request))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const job = request.nextUrl.searchParams.get("job") || "daily";
  const result =
    job === "weekly"
      ? await runWeeklyJobs()
      : job === "monthly"
        ? await runMonthlyJobs()
        : job === "all"
          ? await runAllJobs()
          : await runDailyJobs();
  return NextResponse.json({ ok: true, job, result });
}

export async function POST(request: NextRequest) {
  return GET(request);
}
