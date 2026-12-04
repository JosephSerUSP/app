import { errMsg } from "@/lib/errmsg";
import { NextResponse } from "next/server";
import { applyInterviewAnswer, EditToApply } from "@/lib/interviewPlan";

export async function POST(req: Request) {
  const { questionId, answer, edits, newQuestions } = (await req.json()) as {
    questionId: string;
    answer: string;
    edits: EditToApply[];
    newQuestions: string[];
  };
  if (!questionId || !answer) return NextResponse.json({ error: "Missing questionId or answer" }, { status: 400 });
  try {
    const applied = await applyInterviewAnswer(questionId, answer, edits ?? [], newQuestions ?? []);
    return NextResponse.json({ ok: true, applied });
  } catch (err) {
    return NextResponse.json({ error: errMsg(err) }, { status: 502 });
  }
}
