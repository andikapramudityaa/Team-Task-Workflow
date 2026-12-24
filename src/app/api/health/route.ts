import { NextResponse } from "next/server";
import { sqlite } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const row = sqlite.prepare("select 1 as ok").get() as { ok: number };
    return NextResponse.json({ status: "ok", database: row.ok === 1 });
  } catch {
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}
