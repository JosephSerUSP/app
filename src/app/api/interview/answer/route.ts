import { NextResponse } from "next/server";
import { answerQuestion, getQuestion } from "@/lib/db";

// Only handles skip now — actually answering a question goes through /api/interview/plan (propose
// a reviewable diff) and /api/interview/apply (commit only what was accepted), so a bad or
// overreaching edit is never written sight-unseen.
export async function POST(req: Request) {
  const { questionId, skip } = await req.json();
  if (!questionId || !skip) return NextResponse.json({ error: "Missing questionId" }, { status: 400 });

  const question = getQuestion(questionId);
  if (!question) return NextResponse.json({ error: "Question not found" }, { status: 404 });

  answerQuestion(questionId, "(skipped)");
  return NextResponse.json({ ok: true });
}
