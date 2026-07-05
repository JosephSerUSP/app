import { NextResponse } from "next/server";
import { nextInterviewQuestion, pendingQuestionCount, getEntityById } from "@/lib/db";

export async function GET() {
  const question = nextInterviewQuestion() as any;
  const remaining = pendingQuestionCount();
  if (!question) return NextResponse.json({ question: null, remaining });

  const entity = question.related_entity_id ? getEntityById(question.related_entity_id) : undefined;
  return NextResponse.json({
    question: {
      id: question.id,
      question: question.question,
      context: question.context,
      relatedEntityTitle: entity?.title ?? null,
    },
    remaining,
  });
}
