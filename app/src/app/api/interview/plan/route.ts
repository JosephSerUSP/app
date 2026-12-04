import { errMsg } from "@/lib/errmsg";
import { NextResponse } from "next/server";
import { planInterviewAnswer } from "@/lib/interviewPlan";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { questionId, answer } = await req.json();
  if (!questionId || !answer) return NextResponse.json({ error: "Missing questionId or answer" }, { status: 400 });
  try {
    const plan = await planInterviewAnswer(questionId, answer);
    return NextResponse.json({ plan });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 502 });
  }
}
