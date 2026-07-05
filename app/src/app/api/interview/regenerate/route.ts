import { NextResponse } from "next/server";
import { regenerateInterviewEdit } from "@/lib/interviewPlan";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { questionId, answer, entityId, guidance } = await req.json();
  if (!questionId || !answer || !entityId || !guidance) {
    return NextResponse.json({ error: "Missing questionId, answer, entityId, or guidance" }, { status: 400 });
  }
  try {
    const edit = await regenerateInterviewEdit(questionId, answer, entityId, guidance);
    return NextResponse.json({ edit });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? String(err) }, { status: 502 });
  }
}
