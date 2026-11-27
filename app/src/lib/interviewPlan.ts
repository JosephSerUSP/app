import { assertWritable } from "./readonly";
import {
  getQuestion,
  answerQuestion,
  addQuestion,
  getEntityById,
  updateEntityFidelity,
  updateEntitySummary,
  setQuestionRelatedEntity,
  EntityStatus,
} from "./db";
import { readPage, writePage, appendChangelog } from "./pages";
import { reembedEntityPage } from "./ingest";
import { mergeInterviewAnswer, resolveQuestionEntity, scopeInterviewAnswer } from "./llm";
import { findRelatedEntities, findRelatedEntitiesForText } from "./related";

export type ProposedEdit = {
  entityId: string;
  entityTitle: string;
  entityType: string;
  oldContent: string;
  newContent: string;
  updatedSummary: string;
  changelogNote: string;
  resultingStatus: EntityStatus;
  confidence: number;
};

export type InterviewAnswerPlan = {
  edits: ProposedEdit[];
  newQuestions: string[];
  // Set when no entity could be resolved and no edits resulted — surfaced in the UI instead of
  // silently offering an empty diff list.
  generalNote: string | null;
};

// Nothing is written here — this composes the resolve -> scope -> per-entity rewrite passes into
// a plan the user reviews as a diff before anything touches disk. Splitting plan from apply is
// the same shape as merge preview: propose, let a human look at it, only commit on confirmation.
export async function planInterviewAnswer(questionId: string, answer: string): Promise<InterviewAnswerPlan> {
  assertWritable("interview edit planning (Gemini)");
  const question = getQuestion(questionId) as any;
  if (!question) throw new Error("Question not found");

  let primaryId: string | null = question.related_entity_id ?? null;
  if (!primaryId) {
    const candidates = await findRelatedEntitiesForText(`${question.question} ${answer}`);
    primaryId = await resolveQuestionEntity(question.question, answer, candidates);
  }
  const primaryEntity = primaryId ? getEntityById(primaryId) : undefined;

  // Candidates for cross-article impact are the primary entity's semantic neighbors — an answer
  // can really only ripple into pages already established as related, not the whole wiki.
  const candidates = primaryEntity ? findRelatedEntities(primaryEntity.id) : [];
  const scope = await scopeInterviewAnswer(question.question, answer, primaryEntity?.title ?? null, candidates);

  const targetIds = new Set<string>();
  if (primaryEntity) targetIds.add(primaryEntity.id);
  for (const id of scope.affectedEntityIds) targetIds.add(id);

  const edits: ProposedEdit[] = [];
  for (const id of targetIds) {
    const entity = getEntityById(id);
    if (!entity) continue;
    const page = readPage(entity.file_path);
    if (!page) continue;

    const related = findRelatedEntities(entity.id);
    const merge = await mergeInterviewAnswer(question.question, question.context, answer, page.content, entity.confidence, entity.type, related);
    if (!merge.applies_to_entity) continue;

    edits.push({
      entityId: entity.id,
      entityTitle: entity.title,
      entityType: entity.type,
      oldContent: page.content,
      newContent: merge.updated_content || page.content,
      updatedSummary: merge.updated_summary,
      changelogNote: merge.changelog_note,
      resultingStatus: merge.resulting_status,
      confidence: merge.confidence,
    });
  }

  return {
    edits,
    newQuestions: scope.newQuestions,
    generalNote: edits.length === 0 ? "This answer doesn't appear to require changing any specific wiki entry." : null,
  };
}

// Redoes a single entity's proposed edit with an extra note about what was wrong with the last
// attempt — used by "regenerate with note" in the review UI, without re-running the whole plan
// (resolve + scope + every other entity's rewrite) just to fix one page's proposal.
export async function regenerateInterviewEdit(questionId: string, answer: string, entityId: string, guidance: string): Promise<ProposedEdit> {
  assertWritable("interview edit planning (Gemini)");
  const question = getQuestion(questionId) as any;
  if (!question) throw new Error("Question not found");
  const entity = getEntityById(entityId);
  if (!entity) throw new Error("Entity not found");
  const page = readPage(entity.file_path);
  if (!page) throw new Error("Page file missing");

  const related = findRelatedEntities(entity.id);
  const merge = await mergeInterviewAnswer(
    question.question,
    question.context,
    answer,
    page.content,
    entity.confidence,
    entity.type,
    related,
    guidance
  );

  return {
    entityId: entity.id,
    entityTitle: entity.title,
    entityType: entity.type,
    oldContent: page.content,
    newContent: merge.updated_content || page.content,
    updatedSummary: merge.updated_summary,
    changelogNote: merge.changelog_note,
    resultingStatus: merge.resulting_status,
    confidence: merge.confidence,
  };
}

export type EditToApply = {
  entityId: string;
  content: string;
  updatedSummary: string;
  changelogNote: string;
  resultingStatus: EntityStatus;
  confidence: number;
};

export type AppliedEntity = { id: string; title: string; status: string; confidence: number };

// Writes only the edits the user actually accepted (possibly hand-edited client-side first) —
// anything rejected in review never touches disk. New follow-up questions are added at this
// point too, tied to the first applied entity (or the question's own prior link) for traceability.
export async function applyInterviewAnswer(
  questionId: string,
  answer: string,
  edits: EditToApply[],
  newQuestions: string[]
): Promise<AppliedEntity[]> {
  const question = getQuestion(questionId) as any;
  if (!question) throw new Error("Question not found");

  const applied: AppliedEntity[] = [];
  for (const e of edits) {
    const entity = getEntityById(e.entityId);
    if (!entity) continue;
    const page = readPage(entity.file_path);
    if (!page) continue;

    const now = new Date().toISOString();
    const changelog = appendChangelog(page.data.changelog, "Interview", e.changelogNote || "Updated via interview.");
    writePage(entity.file_path, { ...page.data, status: e.resultingStatus, confidence: e.confidence, changelog, updatedAt: now }, e.content);
    updateEntityFidelity(entity.id, e.resultingStatus, e.confidence);
    updateEntitySummary(entity.id, e.updatedSummary);
    await reembedEntityPage(entity.id, entity.file_path, e.content);
    applied.push({ id: entity.id, title: entity.title, status: e.resultingStatus, confidence: e.confidence });
  }

  const linkedEntityId = question.related_entity_id ?? edits[0]?.entityId ?? null;
  if (!question.related_entity_id && linkedEntityId) setQuestionRelatedEntity(questionId, linkedEntityId);

  for (const q of newQuestions) {
    if (q.trim()) addQuestion(q.trim(), `Follow-up raised while answering: "${question.question}"`, linkedEntityId);
  }

  answerQuestion(questionId, answer);
  return applied;
}
