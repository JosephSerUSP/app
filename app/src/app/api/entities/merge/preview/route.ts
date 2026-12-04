import { errMsg } from "@/lib/errmsg";
import { NextResponse } from "next/server";
import { planMerge } from "@/lib/merge";

// Dry run: does all the LLM composition work and returns the proposed result without writing
// anything, so the user can inspect (and reject) the merge before it happens.
export async function POST(req: Request) {
  const { sourceId, targetId } = await req.json();
  if (!sourceId || !targetId) return NextResponse.json({ error: "Missing sourceId or targetId" }, { status: 400 });
  try {
    const plan = await planMerge(sourceId, targetId);
    return NextResponse.json({ plan });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 502 });
  }
}
