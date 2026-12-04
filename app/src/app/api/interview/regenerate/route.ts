import { errMsg } from "@/lib/errmsg";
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
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 502 });
  }
}
