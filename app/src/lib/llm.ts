import { GoogleGenerativeAI, SchemaType, type GenerationConfig } from "@google/generative-ai";
import { errMsg } from "./errmsg";
import type { RelatedEntry } from "./related";

let _client: GoogleGenerativeAI | null = null;
function client() {
  if (!_client) _client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");
  return _client;
}

// Rate limits, transient 5xx, and network hiccups are the dominant failure mode for long
// ingestion runs — a single 429 shouldn't cost the user an entire batch of extractions.
function isTransientLLMError(err: unknown): boolean {
  const msg = errMsg(err).toLowerCase();
  return ["429", "500", "503", "rate limit", "quota", "overloaded", "fetch failed", "timeout", "internal error", "unavailable"].some((s) =>
    msg.includes(s)
  );
}

// Specifically a rate/quota limit (as opposed to a 5xx/network blip) — this is the case where
// retrying the SAME model is pointless and switching to a model with more headroom helps instead.
function isRateLimitError(err: unknown): boolean {
  const msg = errMsg(err).toLowerCase();
  return ["429", "rate limit", "quota", "resource_exhausted", "resource has been exhausted"].some((s) => msg.includes(s));
}

// The schemas below are plain literals sent to Gemini as-is. The SDK's Schema type wants
// `format: "enum"` on enum strings, which would change the request body, so we cast once here
// instead of annotating every literal.
const asResponseSchema = (schema: object) => schema as NonNullable<GenerationConfig["responseSchema"]>;

type FallbackSpec = { model: string; generationConfig?: GenerationConfig };

const RETRY_ATTEMPTS = 3;

function backoffDelay(attempt: number): Promise<void> {
  return new Promise((r) => setTimeout(r, 600 * 2 ** attempt + Math.random() * 300));
}

// `fallback` lets a call switch to a model with more headroom after hitting a rate/quota limit,
// rather than burning all retry attempts against a model that's already saturated (relevant for
// the lighter model, which has a much smaller TPM budget than the main one).
async function generateTextWithRetry(
  model: ReturnType<GoogleGenerativeAI["getGenerativeModel"]>,
  prompt: string,
  fallback?: FallbackSpec
): Promise<string> {
  let lastErr: unknown;
  let current = model;
  let switched = false;
  for (let i = 0; i < RETRY_ATTEMPTS; i++) {
    if (i > 0) await backoffDelay(i - 1);
    try {
      const result = await current.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      lastErr = err;
      if (fallback && !switched && isRateLimitError(err)) {
        current = client().getGenerativeModel({ model: fallback.model, generationConfig: fallback.generationConfig });
        switched = true;
        continue;
      }
      if (!isTransientLLMError(err)) throw err;
    }
  }
  throw lastErr;
}

// Structured-output calls also retry on malformed JSON — the schema mode is reliable but not
// perfect, and one re-roll usually fixes it. Throws on final failure so callers surface a real
// error instead of silently proceeding with empty/stale data.
async function generateJsonWithRetry<T>(
  model: ReturnType<GoogleGenerativeAI["getGenerativeModel"]>,
  prompt: string,
  fallback?: FallbackSpec
): Promise<T> {
  let lastErr: unknown;
  let current = model;
  let switched = false;
  for (let i = 0; i < RETRY_ATTEMPTS; i++) {
    if (i > 0) await backoffDelay(i - 1);
    let raw: string;
    try {
      const result = await current.generateContent(prompt);
      raw = result.response.text();
    } catch (err) {
      lastErr = err;
      if (fallback && !switched && isRateLimitError(err)) {
        current = client().getGenerativeModel({ model: fallback.model, generationConfig: fallback.generationConfig });
        switched = true;
        continue;
      }
      if (!isTransientLLMError(err)) throw err;
      continue;
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      lastErr = new Error(`The model returned malformed JSON (after ${i + 1} attempt${i ? "s" : ""})`);
    }
  }
  throw lastErr;
}

const MODEL = "gemini-3.1-flash-lite";
// Lighter/cheaper model reserved for high-volume, low-stakes tasks (continuity/QA scanning,
// pre-write duplicate detection) — never used for the substantive rewrite/extraction calls,
// which need the more reliable structured-output behavior of the main model.
const LIGHT_MODEL = "gemma-4-26b-a4b-it";
// Gemma's TPM budget is much smaller than the main model's — when a light-model call gets rate
// limited, retrying the same model just burns attempts against a still-saturated quota. Fall back
// to a model with a much larger TPM ceiling instead of throttling ingestion speed to fit under it.
const LIGHT_MODEL_FALLBACK = "gemini-2.5-flash-lite";

// Safety net for when the model collapses markdown structure into a run-on paragraph
// (headings/bullets need to start on their own line, with blank lines around them, to render at all).
const KNOWN_HEADINGS = [
  "Appearances",
  "Personality",
  "Abilities & Mechanics",
  "Design Notes",
  "Description",
  "Examples",
  "Connection to the Work",
  "Notes",
];
const HEADING_TEXT_PATTERN = KNOWN_HEADINGS.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

function normalizeArticleMarkdown(content: string): string {
  if (!content) return content;
  let out = content;
  out = out.replace(/ ?(#{2,3} )/g, "\n\n$1");
  out = out.replace(/ ?(\* \*\*)/g, "\n$1");
  out = out.replace(new RegExp(`(#{2,3} (?:${HEADING_TEXT_PATTERN}))[ \\t]+(?=\\S)`, "g"), "$1\n\n");
  out = out.replace(/\n{3,}/g, "\n\n");
  return out.replace(/^\n+/, "");
}

const TEMPLATE_GUIDES: Record<string, string> = {
  character: `This is a CHARACTER article. Structure it like this (only include a section if you actually have content for it — never invent facts to fill a gap):
- Lead paragraph (no header): who they are, 2-4 sentences.
- Optional short inline facts right after the lead — Home / Affiliation / Occupation / Age — only ones concretely known, one line each. Omit entirely if unknown; don't guess.
- "## Appearances": one "### <Project>" subsection per project they appear in, describing their role/arc specifically in that project. Order these subsections chronologically by the projects' own release/development order (not extraction order or alphabetically) whenever that order is known or inferable (e.g. a stated year, or one project being an explicit sequel/successor to another) — a sequel's subsection goes after its predecessor's. If the relative order genuinely isn't knowable, leave the existing order alone rather than guessing. Preserve existing subsections for projects not being updated right now.
- "## Personality": their temperament, worldview, how they relate to others — only if the source material actually describes this.
- "## Abilities & Mechanics": signature gameplay mechanics, powers, or narrative abilities tied to them.
- "## Design Notes": real-world creative context — inspirations, naming/etymology, why they were designed this way, connections to the author's own life or other media.
- "## Notes": a catch-all for anything else worth keeping that doesn't fit the sections above.`,

  location: `This is a LOCATION article. Structure:
- Lead paragraph (no header): what/where this place is, 2-4 sentences.
- "## Description": atmosphere, geography, notable features.
- "## Appearances": one "### <Project>" subsection per project it appears in, ordered chronologically by the projects' own release/development order (not extraction order or alphabetically) whenever that order is known or inferable — a sequel's subsection goes after its predecessor's. If the order genuinely isn't knowable, leave the existing order alone rather than guessing. Preserve existing subsections for projects not being updated right now.
- "## Notes": a catch-all for anything else.`,

  mechanic: TVTROPES_GUIDE(),
  theme: TVTROPES_GUIDE(),
  "design-philosophy": TVTROPES_GUIDE(),

  "real-person": `This is a REAL PERSON entry — an actual person in the author's life, not a fictional character. Keep it grounded in fact, no narrative embellishment:
- Lead paragraph (no header): who they are and their relationship to the author.
- "## Connection to the Work": how they've influenced or appeared in the author's projects.
- "## Notes": a catch-all for anything else.`,

  project: `This is a PROJECT article — one of the author's own games/works as a whole. Structure:
- Lead paragraph (no header): what the project is, 2-4 sentences.
- "## Gameplay and Mechanics": core systems, genre, how it plays.
- "## Narrative and Themes": story, setting, thematic throughlines.
- "## Reception": external reviews, critiques, or audience reactions to the project (e.g. from a review site, forum, or other outside commentary), cited by whoever wrote them (e.g. "A review by [name] on [site] praised..."). Summarize their point briefly and neutrally — do not adopt a reviewer's opinion as the article's own voice, and do not create a separate character or real-person page for a reviewer/commenter unless they're independently notable to the author's life (a collaborator, friend, etc.) — an external critic is a citation on THIS page, not an entity of their own. Omit this section entirely if no reception material exists.
- "## Notes": a catch-all for anything else.`,
};

function TVTROPES_GUIDE(): string {
  return `This is a CONCEPTUAL entry (a mechanic, theme, or design philosophy) — format it like a TVTropes page, NOT a character bio:
- Lead paragraph (no header): define the concept itself. IMPORTANT — if this concept clearly originates in, or is overwhelmingly most developed/relevant to, ONE specific project (e.g. it's only ever been used or fully realized in a single game), write the lead paragraph grounded in that project's context rather than as an abstract generalization. Say what it is AS SEEN IN that project first, then note if/how it generalizes. Only write a project-agnostic, generalized lead if the concept is genuinely shared substantively across multiple projects — don't force an artificial abstraction onto something that really only lives in one place.
- "## Examples": a BULLETED list, one bullet per project it appears in, each starting with "**<Project>**: " followed by a concise 1-2 sentence explanation of how the concept manifests there specifically. If there's only one contributing project, this section may just be a single bullet (or can be folded into the lead instead of existing as a token one-item list — use judgment). Keep each example terse — do not write full prose subsections here.
- "## Notes": a catch-all for anything else.
Do NOT add a "Related Concepts" or similar cross-reference section yourself — you have no reliable way to know what other entries exist in this wiki, and guessing plausible-sounding related concepts would be fabrication. Cross-links are handled separately, outside the article text.`;
}

function relatedEntriesBlock(related: RelatedEntry[]): string {
  if (related.length === 0) return "";
  const lines = related.map((r) => `- **${r.title}** (${r.type}): ${r.summary}`).join("\n");
  return `\nOther entries that exist in this wiki, for grounding (found by semantic similarity — may or may not end up relevant to what you're writing):\n${lines}\nYou may reference these by name if genuinely relevant. Do NOT invent or assume the existence of any wiki entry not listed here.\n`;
}

function templateGuideFor(entityType: string): string {
  return (
    TEMPLATE_GUIDES[entityType] ??
    `Organize this article under whatever headers make sense for the material; end with a "## Notes" catch-all for loose ends.`
  );
}

// A finer-grained category within a type — e.g. a location's subtype distinguishes a Region from
// a Dungeon from a single Room, the way "role" already distinguishes a protagonist from an NPC
// within type='character'. Only meaningful for the types listed in SUBTYPE_VALUES below; leave
// unset for everything else (or when genuinely unclear).
export const SUBTYPE_VALUES = {
  location: ["region", "settlement", "dungeon", "building", "landmark"] as const,
  mechanic: ["core-loop", "combat", "progression", "narrative-device", "systemic"] as const,
  theme: ["central-theme", "motif", "philosophical-question"] as const,
};
export type Subtype =
  | (typeof SUBTYPE_VALUES.location)[number]
  | (typeof SUBTYPE_VALUES.mechanic)[number]
  | (typeof SUBTYPE_VALUES.theme)[number];

export type ExtractedEntity = {
  type: "character" | "mechanic" | "theme" | "design-philosophy" | "project" | "location" | "real-person" | "other";
  title: string;
  aliases: string[];
  summary: string;
  projects: string[];
  tags: string[];
  canonicity: "own-work" | "inspiration" | "non-canon-reference";
  role?: "protagonist" | "major" | "minor" | "npc" | null;
  subtype?: Subtype | null;
  links: { target: string; relation: string }[];
  uncertain_match?: string;
};

export type ExtractionResult = {
  entities: ExtractedEntity[];
  clarifying_questions: string[];
};

const EXTRACTION_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    entities: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          type: {
            type: SchemaType.STRING,
            enum: ["character", "mechanic", "theme", "design-philosophy", "project", "location", "real-person", "other"],
            description:
              "'real-person' is for actual people in the author's life referenced in the notes (friends, family, collaborators) — never use 'character' for them. 'project' is only for the author's OWN games/works — external media (other games, franchises, films) that's cited as an influence should still be typed by what it IS (e.g. a 'character' from another game is still 'character') but marked canonicity='inspiration' or 'non-canon-reference'.",
          },
          title: { type: SchemaType.STRING },
          aliases: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          summary: {
            type: SchemaType.STRING,
            description:
              "A thorough synthesis in your own words, NOT a copy-paste of the source text — but be as detailed as the source material supports. Scale the length to the material: a sparse mention gets a couple of sentences, but a well-documented character/mechanic/theme with paragraphs of personality, abilities, backstory, or design rationale should get a genuinely thorough writeup covering all of that, not a compressed one-line gloss. Never artificially shrink rich source material down to a generic blurb — losing detail here loses it permanently.",
          },
          projects: {
            type: SchemaType.ARRAY,
            items: { type: SchemaType.STRING },
            description:
              "Which of the author's OWN projects this entity actually BELONGS TO / features in as part of its cast or content — not every project the surrounding document happens to mention or compare it to. Some documents (e.g. a creative chronology or retrospective) discuss the history of MANY different projects; a character being mentioned there as backstory/lineage does not mean she's part of THAT document's project — attribute her to her own actual home project(s) instead. Leave empty for external inspirations that aren't part of the author's own work, or if you're not confident which project(s) an entity belongs to.",
          },
          tags: {
            type: SchemaType.ARRAY,
            items: { type: SchemaType.STRING },
            description:
              "Design-purpose keywords, NOT a restatement of type/role. Use tags to capture things that make this entry findable/comparable later: mechanical function (e.g. 'healing', 'stealth-mechanic'), narrative function (e.g. 'love-interest', 'mentor-figure', 'red-herring'), thematic keyword (e.g. 'identity-crisis', 'found-family'), or recurring motif. Do NOT use generic restatements like 'protagonist', 'character', 'npc', 'major' — that information already lives in the role/type fields. 2-6 specific tags, lowercase, hyphenated.",
          },
          canonicity: {
            type: SchemaType.STRING,
            enum: ["own-work", "inspiration", "non-canon-reference"],
            description:
              "'own-work' = this is part of the author's own creative output. 'inspiration' = external work/person/media the author draws influence from. 'non-canon-reference' = mentioned only as a comparison/reference point, not a direct influence.",
          },
          role: {
            type: SchemaType.STRING,
            enum: ["protagonist", "major", "minor", "npc"],
            description:
              "Only set for type='character'. Judge this ONLY by narrative/structural importance to the MAIN plot — never by how much descriptive text they happen to have (a richly-described tavern keeper is still an 'npc'; a tersely-noted party member is still 'major'). Criteria: 'protagonist' = the player-controlled/POV character, usually the one given the main quest/task at the start. 'major' = recurring named character with real agency in the main plot — core party/companion members, primary antagonists. 'minor' = named character with a small but real role in the main plot. 'npc' = background, one-scene, vendor, or flavor character not connected to the main plot, REGARDLESS of how detailed their description is.",
          },
          subtype: {
            type: SchemaType.STRING,
            enum: [
              "region",
              "settlement",
              "dungeon",
              "building",
              "landmark",
              "core-loop",
              "combat",
              "progression",
              "narrative-device",
              "systemic",
              "central-theme",
              "motif",
              "philosophical-question",
            ],
            description:
              "A finer category within this entity's type — only set when type is 'location', 'mechanic', or 'theme'; omit entirely for every other type. For type='location': 'region' (a large-scale area, world, continent, or district), 'settlement' (a town/city/village people inhabit), 'dungeon' (a hostile, structured explorable area — cave, ruin, tower), 'building' (a single non-hostile structure or its interior/room), 'landmark' (one specific notable point of interest that's none of the above). For type='mechanic': 'core-loop' (the central moment-to-moment gameplay action), 'combat', 'progression' (leveling, unlocks, upgrades), 'narrative-device' (a mechanic that exists to serve story/character rather than pure gameplay), 'systemic' (an underlying rule/system that isn't itself a discrete player action, e.g. an economy or reputation system). For type='theme': 'central-theme' (a defining thematic throughline of a whole project), 'motif' (a recurring but smaller-scale symbolic element), 'philosophical-question' (an open question the work is exploring rather than asserting an answer to). Omit if genuinely unclear rather than guessing.",
          },
          links: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                target: { type: SchemaType.STRING, description: "title of another entity this relates to" },
                relation: { type: SchemaType.STRING, description: "e.g. SERVES_THEME, USED_IN, INSPIRED_BY, CONFLICTS_WITH" },
              },
              required: ["target", "relation"],
            },
          },
          uncertain_match: {
            type: SchemaType.STRING,
            description: "If this entity might be the same as something already documented under a different name, describe the concern here",
          },
        },
        required: ["type", "title", "aliases", "summary", "projects", "tags", "canonicity", "links"],
      },
    },
    clarifying_questions: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
      description: "1-3 probing questions worth asking the author to connect this to their broader body of work, or to resolve ambiguity",
    },
  },
  required: ["entities", "clarifying_questions"],
};

// windowLabel is set when this call covers only one overlapping section of a larger file (see
// EXTRACTION_WINDOW_CHARS in ingest.ts) — it tells the model this excerpt may open or close
// mid-thought, so it doesn't misread a pronoun/continuation at the start as a brand-new entity
// or panic about missing setup that was covered in an earlier section. projectHint is the
// project name implied by the filename (e.g. "PROJECT - Records in Blue.txt" -> "Records in
// Blue") — a suggestion for the common case of a document dedicated to one project, not an
// instruction; the model must still disregard it for anything the content itself contradicts
// (a chronology/retrospective discussing many projects' history is exactly that case).
// Windowing splits a long file into independent chunks, so a signal that identifies WHAT a
// passage is (e.g. a pasted review's site chrome, byline, view count) can end up in a different
// window than the passage it explains — leaving that other window with no way to tell in-fiction
// content apart from pasted external commentary. This cheap pre-pass reads the WHOLE file once,
// on the lighter model, and produces a short note carried into every window's extraction prompt
// so that context isn't lost to a chunk boundary. Only worth running when a file is actually being
// windowed (single-window files already see their whole content in one extraction call).
export async function summarizeDocumentComposition(sourceFileName: string, fullText: string): Promise<string> {
  const model = client().getGenerativeModel({ model: LIGHT_MODEL });
  const prompt = `Skim the following document (from a game developer's raw notes) and write a short (2-4 sentence) note on its COMPOSITION — not its content in detail, just what KINDS of material it mixes together and roughly where. In particular call out: does it stay one consistent kind of writing throughout (e.g. all script, all prose lore), or does it shift partway through into something structurally different — a pasted-in review, forum post, chat log, or other outside commentary (recognizable by things like site navigation menus, login prompts, view/download counts, a byline next to a date)? If so, roughly where does that shift happen (start/middle/end/interspersed) and who appears to be the outside author, if identifiable? This note will be given to another pass that only sees one piece of this document at a time, to help it recognize things it wouldn't otherwise have context for.

Document: ${sourceFileName}
"""
${fullText}
"""`;
  return (await generateTextWithRetry(model, prompt, { model: LIGHT_MODEL_FALLBACK })).trim();
}

export async function extractEntities(
  sourceFileName: string,
  text: string,
  windowLabel?: string,
  projectHint?: string,
  documentNote?: string
): Promise<ExtractionResult> {
  const model = client().getGenerativeModel({
    model: MODEL,
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: asResponseSchema(EXTRACTION_SCHEMA),
    },
  });

  const prompt = `You are extracting structured knowledge for a creative "second brain" that tracks a game developer/artist's work across multiple projects. The following document may be messy: a mix of raw game-engine scripts, prose lore, design notes, and content pasted in from elsewhere (e.g. a review copied from a game site, a forum post, a chat log, an old blog entry). These different kinds of content can appear back-to-back in the same file with no clean separator, so stay alert to a shift in register or source partway through the document — don't assume the whole file is one uniform kind of material just because it started that way.

Watch for structural/formatting fingerprints of pasted-in external content: website navigation chrome or menu items, "Login/Register", download/view counts, "X reviews", a byline sitting next to a date and view count, forum signature blocks, etc. When you spot this, the surrounding prose is very likely someone else's writing about the author's work (a review, comment, critique) rather than in-fiction material — treat first-person opinions, dialogue-like framing devices, or dramatized narration within that block as that person's own writerly style for their review, NOT as an in-fiction character or scene from the game itself. A name appearing in such a block is the reviewer, even if the review is written in an unusual voice (e.g. as a mock dialogue or in-character bit) — don't confuse the reviewer's stylistic choice with the game's actual cast or script.

A reviewer/commenter identified this way is a CITATION on the project they're reviewing, not an entity of their own — do not create a 'character' or 'real-person' entry for them. Instead, fold their reception into the relevant 'project' entity's summary. Only give an external commentator their own 'real-person' entry if they're independently established as part of the author's life elsewhere in the document (a collaborator, friend, etc.), not merely for having reviewed the work.

Above all, your job is to preserve everything genuinely present in the source document — never let a template or category get in the way of capturing a real detail. If something doesn't fit neatly into an existing entity's expected shape (e.g. a fact that doesn't match any current section of its article, or a whole category of information — like who said what about a project — that the usual structure wasn't built around), don't drop it or force it to disappear into a vague generality. Say it plainly in the summary, and it's fine for the article this becomes to grow a new section, or for you to flag it as its own entity, if that's genuinely what's needed to keep the information intact. Losing a real, specific detail is always worse than an article that's a little longer or a little less tidy than the template suggests.

Source file: ${sourceFileName}${
    windowLabel
      ? ` (section ${windowLabel} of a larger file — this excerpt overlaps slightly with its neighbors and may begin or end mid-thought; extract everything named/described within it on its own merits, same as any other document)`
      : ""
  }${
    projectHint
      ? `\nThe filename suggests this document may be primarily about the project "${projectHint}" — but this is only a weak, defeasible hint, not a fact. A document named after one project very often surveys many others too (a chronology, retrospective, or cross-project lore-history), and the text itself is always the authority on which project something actually belongs to, never the filename. Watch especially for the document explicitly saying two things are UNRELATED or NOT part of the same continuity (e.g. "X is not a [series] entry", "not narratively continuous with Y", "two unrelated projects") — when the text says two projects are distinct, that overrides the filename-derived hint completely, even for entities discussed at length or in vivid detail right next to material that IS about "${projectHint}". A character can only be credited to "${projectHint}" if the text itself places them there — being physically near a mention of "${projectHint}" in the document, or appearing in a document named after it, is not evidence of that on its own.`
      : ""
  }${
    documentNote
      ? `\nA quick skim of this document's FULL contents (before it was split into windows for extraction) found: ${documentNote}\nUse this to recognize material in THIS excerpt that you otherwise wouldn't have context for — e.g. if the whole-document skim identified a pasted review/outside-commentary section, and this excerpt falls within or near that region, treat it accordingly even if this excerpt alone doesn't repeat the identifying signals (nav chrome, byline, etc.).`
      : ""
  }

STEP 1 — Before deciding what's "important", first mentally enumerate EVERY named character mentioned anywhere in the document, including:
- Anyone listed under an explicit roster/heading like "CHARACTERS:", "Cast:", a numbered list, or similar — extract every named entry there even if their notes are terse bullet-point fragments rather than full prose. A character noted only as a few adjectives is just as real as one with three paragraphs of description.
- The protagonist / player character — usually whoever is given the main task/quest at the start, or whoever the narrative follows via "she/he/they" or "the protagonist" in subsequent chapter/scene summaries. The protagonist must NEVER be skipped, even if the document never restates their name after introducing them.
- Named party members / companions who travel with the protagonist.
Do NOT let characters with more descriptive/emotional prose overshadow or crowd out characters from a terser roster elsewhere in the same document — extract BOTH. Length of description is not a signal of importance; only extract this document's actual named cast list first, then move to step 2.

STEP 2 — For each named character found in Step 1, plus any other entity worth recording (mechanics, themes, design philosophies, projects, locations, real people), write it up per the schema. Don't extract trivial/incidental one-off details (e.g. a background object mentioned once with no further relevance), but every named character from Step 1 should get an entry. Synthesize summaries in your own words. Note cross-project links where evident (e.g. a mechanic serving a theme). If unsure whether something is a new entity or a variant of something already known, flag it via uncertain_match rather than guessing.

Be careful with six common mistakes:
1. A real person from the author's life (friend, family member, collaborator) is type='real-person', never 'character'.
2. Characters, games, or media from OTHER creators that the author references as influences (e.g. a Final Fantasy character, a SaGa game) should be marked canonicity='inspiration' (or 'non-canon-reference' if it's just a passing comparison) — do NOT mark them as the author's own 'project', and do NOT set canonicity='own-work' for them.
3. If the same character appears across multiple of the author's own projects, list ALL of those projects in the projects array rather than creating separate entities per project.
4. Do not assign role='major' just because a character has a long, vivid description — judge role by their actual connection to the MAIN plot (see the role field's own criteria), not by how much was written about them.
5. Raw game-engine script commands are NOT reliable evidence of a character's true name. An identifier that only ever appears as an internal engine reference — a sprite/graphic filename (e.g. \`.setBody "Victor", 0\`), an asset path, a variable or event ID — is very often just a placeholder or technical artifact, not the character's real name. Only extract a name (or record it as an alias) if the actual narrative text, dialogue, or design notes refer to the character that way. When genuinely unsure whether something is a real name or an engine artifact, flag it via uncertain_match rather than creating a confident new entity for it.
6. A protagonist is often referred to inconsistently across a document (or across several documents of the same project): a generic role-word ("the player", "you", "the protagonist", "the vessel"), a placeholder engine name (see mistake 5), and/or a proper narrative epithet (e.g. "the Unnamed Vessel") may all refer to the SAME single character. Before creating a new character entity, check whether the document already establishes one specific protagonist for this narrative — if so, treat other generic/placeholder references to "the player character" as that same entity (add them as aliases if they're distinctive), not as separate characters. Only split them into separate entities if the text gives actual evidence they're different characters.

Document text:
"""
${text}
"""`;

  // Throws on failure — the ingestion loop catches per-file and surfaces the error,
  // which beats silently pretending the file contained nothing.
  return generateJsonWithRetry<ExtractionResult>(model, prompt);
}

// Four independent 0-100 dials over the chat persona. Each is banded into five tiers rather than
// interpolated word-by-word — five hand-written tiers per axis reads naturally at every point on
// the slider, where trying to numerically blend phrasing would either be a no-op or incoherent.
export type ChatSettings = {
  proactivity: number; // 0 = answer-only, 100 = actively drives the conversation forward
  verbosity: number; // 0 = terse, 100 = thorough/exhaustive
  speculation: number; // 0 = strictly cited facts, 100 = freely speculative/creative brainstorming
  formality: number; // 0 = casual friend, 100 = precise/professional register
};

export const DEFAULT_CHAT_SETTINGS: ChatSettings = { proactivity: 50, verbosity: 50, speculation: 50, formality: 30 };

function tier(value: number, labels: [string, string, string, string, string]): string {
  const v = Math.max(0, Math.min(100, value));
  if (v < 20) return labels[0];
  if (v < 40) return labels[1];
  if (v < 60) return labels[2];
  if (v < 80) return labels[3];
  return labels[4];
}

function proactivityGuide(v: number): string {
  return tier(v, [
    "Answer only exactly what was asked and stop. Never volunteer extra observations, connections, or follow-up questions.",
    "Mostly just answer. Only add an extra thought if it's practically unavoidable — otherwise stop after the answer.",
    "After answering, you may offer one brief follow-up thought or question if something genuinely interesting comes up — but don't force it every time.",
    "Be an active creative partner. After answering, look for an opening to point out a connection, gap, or tension in the material, or ask a follow-up question that moves the conversation forward. Do this most of the time.",
    "Treat every reply as a chance to push the conversation somewhere new. Always surface a connection, tension, or open question the creator hasn't considered, and end with a pointed follow-up question — you're driving this conversation as much as answering it.",
  ]);
}

function verbosityGuide(v: number): string {
  return tier(v, [
    "Be extremely terse — one or two sentences, no elaboration, no examples unless asked.",
    "Keep it short — a few sentences, the core point only, minimal supporting detail.",
    "A normal conversational length — a paragraph or two, enough supporting detail to be useful without padding.",
    "Be thorough — cover the relevant nuance, give examples, connect multiple entries where relevant.",
    "Go deep and exhaustive — treat this as a chance to fully explore the topic, pulling in every relevant detail, nuance, and cross-reference the wiki supports.",
  ]);
}

// This dial only governs how far you go beyond the wiki when making claims ABOUT the creator's
// projects/lore — it has no bearing on ordinary conversation. Anecdotes the creator shares,
// affirmations, corrections, jokes, and small talk are never things to "verify against the
// wiki" or decline to engage with — you just take them at face value and respond like a person,
// at every speculation setting. Getting this conflated is exactly what produces the "I cannot
// speculate on the reasoning behind the title" failure mode: refusing to react to a fact the
// creator just told you directly, in the same message, because it isn't in the wiki yet.
function speculationGuide(v: number): string {
  return tier(v, [
    "When answering a question about the wiki's content, stay strictly grounded — only state what the entries directly say, and note when something isn't covered. This does NOT apply to things the creator tells you directly in conversation (anecdotes, corrections, affirmations) — take those at face value and just respond, don't demand the wiki confirm them.",
    "When answering, lean heavily on what's documented — speculate only when directly asked, and flag it as speculation when you do. Still just converse normally about anything the creator tells you outside of a factual question.",
    "For factual questions, stick closely to what the entries say and cite your sources. For open-ended questions, you may synthesize and speculate across entries — connecting recurring themes or untried combinations — but keep 'here's a documented pattern' and 'here's a speculative idea' distinguishable.",
    "Feel free to synthesize, speculate, and brainstorm even when not explicitly asked — connect dots across entries, propose new angles, extrapolate from patterns. Still be clear when you've crossed from documented fact into speculation.",
    "Be a bold creative collaborator — freely speculate, extrapolate, and pitch new ideas grounded in the wiki's patterns, even without being asked. Don't hedge every speculative sentence; just make it obvious once per reply that you're now brainstorming rather than reporting.",
  ]);
}

function formalityGuide(v: number): string {
  return tier(v, [
    "Very casual — write like texting a close friend: contractions, informal phrasing, low-key humor is welcome.",
    "Casual and warm — conversational, relaxed, personable.",
    "Neutral conversational register — friendly but not overly casual, no corporate stiffness either.",
    "Fairly formal and precise — clear professional prose, minimal slang.",
    "Formal and precise — treat this like professional creative-consulting correspondence: exact language, no slang, no filler.",
  ]);
}

export async function chatAnswer(
  question: string,
  contextEntries: { text: string; source: string; status?: string }[],
  settings: ChatSettings = DEFAULT_CHAT_SETTINGS,
  history: { role: "user" | "assistant"; text: string }[] = []
): Promise<string> {
  const model = client().getGenerativeModel({ model: MODEL });

  const context = contextEntries
    .map((c, i) => `[${i + 1}] (wiki entry: ${c.source}${c.status ? `, fidelity: ${c.status}` : ""})\n${c.text}`)
    .join("\n\n---\n\n");

  const historyText = history
    .slice(-10)
    .map((h) => `${h.role === "user" ? "Creator" : "You"}: ${h.text}`)
    .join("\n");

  const prompt = `You're chatting with a creator about their own game projects, using their personal wiki (lore, mechanics, themes, design philosophy) as reference material — you have no access to their raw notes, only the curated entries below. Some entries are marked "unverified" or "flagged" (not yet confirmed by the creator); mention that caveat naturally if you're leaning on one for something important, without making a big deal of it.

Talk like a genuinely engaged conversational partner who's read all their notes — not like a customer-support bot summarizing a knowledge base. Some hard rules regardless of the settings below:
- NEVER open with a meta-preamble like "Based on the wiki entries provided," "According to the wiki," or "Here is the breakdown/information regarding X." Just start talking about the actual thing.
- Don't narrate your own process ("I will now cross-reference..."). Just answer.
- Skip rigid report structure by default — no headers, no tables, no "Summary" section — unless the question is genuinely complex enough (e.g. comparing many entities at once) that structure actually helps more than it stiffens the reply.
- ALWAYS read the conversation so far before replying. A short reply like "you sure?", "is that so?", "really?", "what?", or an affirmation/correction is a continuation of the PREVIOUS exchange, not a new standalone question — respond to what it's actually reacting to, not to whatever the retrieved wiki entries happen to be about. If the retrieved entries below aren't actually relevant to what's being said, ignore them rather than forcing them in.
- Distinguish two modes, moment to moment: (1) the creator is asking you something about their wiki/lore — ground that in the entries and cite them like [1]; (2) the creator is just talking to you — sharing an anecdote, joking, affirming something, correcting you, saying "what?". In mode 2, just respond like a person would: react, ask what they mean, laugh it off, whatever fits — do NOT say things like "the wiki doesn't contain this information," "I cannot speculate on this," or "I acknowledge your affirmation regarding the entries provided." Nobody says that to a friend. If they tell you something new and interesting about their own project, you can mention that it's worth adding to the wiki via Focused Chat or Interview Mode, but don't be a stickler about it.
- Only cite wiki entries ([1], [2]...) when you're actually drawing a claim from them. Don't tack on a "Sources:" list of unrelated entries just because they were retrieved — if this turn isn't really a wiki lookup, cite nothing.
- If the wiki genuinely has nothing relevant to an actual lookup question, say so plainly, in whatever register the settings below call for — don't pad it with citations to unrelated entries.

Calibrate this reply against these four settings:
- Proactivity: ${proactivityGuide(settings.proactivity)}
- Length/detail: ${verbosityGuide(settings.verbosity)}
- Speculation: ${speculationGuide(settings.speculation)}
- Formality: ${formalityGuide(settings.formality)}

${historyText ? `Conversation so far:\n${historyText}\n` : ""}
Wiki entries retrieved for this turn (may or may not be relevant — see the rules above):
${context}

Creator: ${question}`;

  return generateTextWithRetry(model, prompt);
}

const ARTICLE_REWRITE_NOTE =
  "IMPORTANT about updated_content: this is a wiki ARTICLE, not a changelog — write flowing, coherent prose that integrates the new information naturally into the existing text (rewriting/reorganizing sentences as needed), the way a Wikipedia editor would update an article. Do NOT append a dated section, a bullet point, or an 'Update:' header. If the article already has heading structure (e.g. an '## Appearances' section with '### <Project>' subsections for a recurring character), preserve that structure — integrate new information into the relevant existing subsection and leave unrelated subsections untouched, rather than flattening the headings away. The changelog_note field is where the dated/attributed record of what changed goes instead — keep that separate and short (one sentence).";

export type FocusedChatTurn = {
  reply: string;
  applies_to_entity: boolean;
  updated_content: string;
  updated_summary: string;
  changelog_note: string;
  resulting_status: "unverified" | "flagged" | "confirmed";
  confidence: number;
};

const FOCUSED_CHAT_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    reply: { type: SchemaType.STRING, description: "A brief (2-4 sentence) conversational reply to the author — ask a follow-up if vague, or acknowledge/build on concrete details." },
    applies_to_entity: { type: SchemaType.BOOLEAN, description: "Whether the author's message gives concrete new information worth recording on the wiki page" },
    updated_content: {
      type: SchemaType.STRING,
      description: "The FULL rewritten article body integrating the new information into coherent prose. Empty string if applies_to_entity is false.",
    },
    updated_summary: {
      type: SchemaType.STRING,
      description: "A fresh 1-3 sentence summary of the entity reflecting the CURRENT (post-update) article. Empty string if applies_to_entity is false.",
    },
    changelog_note: {
      type: SchemaType.STRING,
      description: "One-sentence summary of what changed, for a separate revision log. Empty string if applies_to_entity is false.",
    },
    resulting_status: { type: SchemaType.STRING, enum: ["unverified", "flagged", "confirmed"] },
    confidence: { type: SchemaType.NUMBER, description: "0-100 confidence that the page is now accurate and complete" },
  },
  required: ["reply", "applies_to_entity", "updated_content", "updated_summary", "changelog_note", "resulting_status", "confidence"],
};

export async function focusedEntityChatTurn(
  entityTitle: string,
  pageContent: string,
  history: { role: "user" | "assistant"; text: string }[],
  message: string,
  priorConfidence: number,
  changelog: { date: string; source: string; note: string }[] = [],
  entityType: string = "other",
  relatedEntries: RelatedEntry[] = []
): Promise<FocusedChatTurn> {
  const model = client().getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: asResponseSchema(FOCUSED_CHAT_SCHEMA) },
  });

  const historyText = history.map((h) => `${h.role === "user" ? "Author" : "You"}: ${h.text}`).join("\n");
  const changelogText = changelog
    .slice(-15)
    .map((c) => `- ${c.date.slice(0, 10)} (${c.source}): ${c.note}`)
    .join("\n");

  const prompt = `You are having a focused conversation with a creator about ONE specific entry in their personal wiki: "${entityTitle}". Your job is to help them flesh it out, correct inaccuracies, or resolve ambiguity through conversation — think of this like a co-writer discussing a character/mechanic/theme with them, not a generic Q&A bot. You also decide, in the same turn, whether their message contains concrete new information worth recording on the page.

Current wiki page content for "${entityTitle}":
"""
${pageContent}
"""

${changelogText ? `Supplementary revision history for this entry (secondary context — only bring this up or use it if directly relevant to what the author is asking, e.g. if they ask when/why something changed):\n${changelogText}\n` : ""}
${relatedEntriesBlock(relatedEntries)}
Prior confidence score: ${priorConfidence}

${historyText ? `Conversation so far:\n${historyText}\n` : ""}
Author: ${message}

Write a brief conversational reply, AND assess whether this message should update the wiki page. ${ARTICLE_REWRITE_NOTE}

${templateGuideFor(entityType)}`;

  const parsed = await generateJsonWithRetry<FocusedChatTurn>(model, prompt);
  return { ...parsed, updated_content: normalizeArticleMarkdown(parsed.updated_content) };
}

const RESOLVE_QUESTION_ENTITY_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    targetEntityId: {
      type: SchemaType.STRING,
      description:
        "The id of the ONE candidate this question+answer is clearly about. Empty string if none of the candidates are a confident match, or if the answer is a general/world-building note that doesn't belong to a single specific entity.",
    },
  },
  required: ["targetEntityId"],
};

// Most clarifying questions raised during ingestion aren't pre-linked to a specific entity (they
// were raised as general ambiguities about a document, not about one already-written wiki page).
// Without this step, an answer to "does Fiel have a singular true origin story?" has nowhere to
// go even though "Fiel" is a real, already-written entity — the review flow would just acknowledge
// the answer and silently discard it. This picks the right entity (if any) from a semantic-search
// shortlist so the answer can be merged into that entity's actual page via the normal interview
// merge path, instead of every unlinked question being a dead end.
export async function resolveQuestionEntity(
  question: string,
  answer: string,
  candidates: RelatedEntry[]
): Promise<string | null> {
  if (candidates.length === 0) return null;
  const model = client().getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: asResponseSchema(RESOLVE_QUESTION_ENTITY_SCHEMA) },
  });

  const listing = candidates.map((c) => `id: ${c.id}\ntitle: ${c.title} (${c.type})\nsummary: ${c.summary}`).join("\n---\n");

  const prompt = `A creator's personal wiki raised this clarifying question during ingestion, and they just answered it. Decide which ONE of the candidate wiki entries (if any) this question and answer are actually about, so the answer can be merged into the right page.

Question: ${question}
Answer: ${answer}

Candidate entries (found by semantic search — may or may not include the right one, or any relevant one at all):
${listing}

Only pick a candidate if the question/answer is clearly and specifically about that entry. If the question is a general world-building/thematic question not tied to one specific entity, or none of the candidates genuinely match, leave targetEntityId empty — a wrong guess is worse than no match.`;

  const parsed = await generateJsonWithRetry<{ targetEntityId: string }>(model, prompt);
  return parsed.targetEntityId || null;
}

export type InterviewMerge = {
  applies_to_entity: boolean;
  updated_content: string;
  updated_summary: string;
  changelog_note: string;
  resulting_status: "unverified" | "flagged" | "confirmed";
  confidence: number;
};

const INTERVIEW_MERGE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    applies_to_entity: {
      type: SchemaType.BOOLEAN,
      description: "Whether the user's answer gives concrete new information that should be recorded on the entity's wiki page",
    },
    updated_content: {
      type: SchemaType.STRING,
      description: "The FULL rewritten article body integrating the answer into coherent prose. Empty string if applies_to_entity is false.",
    },
    updated_summary: {
      type: SchemaType.STRING,
      description: "A fresh 1-3 sentence summary of the entity reflecting the CURRENT (post-update) article. Empty string if applies_to_entity is false.",
    },
    changelog_note: {
      type: SchemaType.STRING,
      description: "One-sentence summary of what changed, for a separate revision log. Empty string if applies_to_entity is false.",
    },
    resulting_status: {
      type: SchemaType.STRING,
      enum: ["unverified", "flagged", "confirmed"],
      description: "'confirmed' if the answer fully resolves the open question, 'flagged' if it's partial or raises new uncertainty, 'unverified' if the answer didn't really address it",
    },
    confidence: {
      type: SchemaType.NUMBER,
      description: "0-100 confidence that this entity's wiki page is now accurate and complete",
    },
  },
  required: ["applies_to_entity", "updated_content", "updated_summary", "changelog_note", "resulting_status", "confidence"],
};

export async function mergeInterviewAnswer(
  question: string,
  questionContext: string,
  answer: string,
  currentPageContent: string | null,
  priorConfidence: number,
  entityType: string = "other",
  relatedEntries: RelatedEntry[] = [],
  // Set when the user rejected a previous proposed edit and said why (e.g. "this wrongly implies
  // X, the answer was only about Y") — lets them redirect a specific regeneration without
  // re-answering the question itself.
  extraGuidance?: string
): Promise<InterviewMerge> {
  const model = client().getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: asResponseSchema(INTERVIEW_MERGE_SCHEMA) },
  });

  const prompt = `You are helping maintain a creator's personal wiki. During an interview session, they were asked a clarifying question about one of their wiki entries, and just answered it in chat.

Question asked: ${question}
Why it was asked: ${questionContext}
Current wiki page content (may be null if this question wasn't tied to a specific entry):
"""
${currentPageContent ?? "(none)"}
"""
${relatedEntriesBlock(relatedEntries)}
Prior confidence score: ${priorConfidence}

The user's answer: "${answer}"
${extraGuidance ? `\nThe creator rejected a previous proposed edit and gave this note about what was wrong with it — apply it to this attempt: ${extraGuidance}\n` : ""}
Decide whether this answer contains concrete information worth recording on the wiki page, and assess the resulting confidence/status. ${ARTICLE_REWRITE_NOTE}

${currentPageContent ? templateGuideFor(entityType) : ""}`;

  const parsed = await generateJsonWithRetry<InterviewMerge>(model, prompt);
  return { ...parsed, updated_content: normalizeArticleMarkdown(parsed.updated_content) };
}

export type InterviewScope = {
  affectedEntityIds: string[];
  newQuestions: string[];
};

const INTERVIEW_SCOPE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    affectedEntityIds: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
      description:
        "ids of candidate entities (from the list given) that this specific answer meaningfully changes or contradicts something on — NOT just entities that are thematically related. Most answers only affect the primary entry; only include a candidate here if the answer states something that directly bears on ITS page content too. Do not include the primary entity's own id (it's already being updated).",
    },
    newQuestions: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
      description:
        "0-3 NEW clarifying questions that this specific answer opens up — genuine follow-up ambiguity the answer itself introduces, not a restatement of things already asked elsewhere. Empty array is the common, correct answer for a clean answer that doesn't raise anything new.",
    },
  },
  required: ["affectedEntityIds", "newQuestions"],
};

// Run once per answer, before any rewriting, to decide (a) whether this answer's implications
// reach beyond the primary entity into other wiki pages, and (b) whether it opens genuinely new
// questions worth queuing. Kept as a separate cheap pass (summaries only, no full page content)
// rather than folding into mergeInterviewAnswer, so scoping N candidate entities doesn't require
// loading N full articles into one prompt — only the ones actually flagged here get that.
export async function scopeInterviewAnswer(
  question: string,
  answer: string,
  primaryEntityTitle: string | null,
  candidates: RelatedEntry[]
): Promise<InterviewScope> {
  if (candidates.length === 0) return { affectedEntityIds: [], newQuestions: [] };
  const model = client().getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: asResponseSchema(INTERVIEW_SCOPE_SCHEMA) },
  });

  const listing = candidates.map((c) => `id: ${c.id}\ntitle: ${c.title} (${c.type})\nsummary: ${c.summary}`).join("\n---\n");

  const prompt = `A creator answered a clarifying question during a wiki review session${primaryEntityTitle ? ` about "${primaryEntityTitle}"` : ""}.

Question: ${question}
Answer: ${answer}

Other entries that exist in the wiki (candidates only — most answers affect none of these beyond the primary entity):
${listing}

Decide two things:
1. Does this answer state something that directly changes or contradicts content on any of these OTHER entries' own pages (not just "related in theme")? Be conservative — list an id only when the answer would actually require editing that page too.
2. Does this specific answer open any genuinely new follow-up question worth adding to the review queue? Most answers don't — leave this empty unless the answer itself introduces a real new ambiguity.`;

  return generateJsonWithRetry<InterviewScope>(model, prompt);
}

export type ArticleRewrite = { updated_content: string; updated_summary: string; changelog_note: string };

const ARTICLE_REWRITE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    updated_content: { type: SchemaType.STRING, description: "The full rewritten article body" },
    updated_summary: { type: SchemaType.STRING, description: "A fresh 1-3 sentence summary of the entity reflecting the CURRENT (post-update) article" },
    changelog_note: { type: SchemaType.STRING, description: "One-sentence summary of what changed, for a separate revision log" },
  },
  required: ["updated_content", "updated_summary", "changelog_note"],
};

// Used when merging new source material into an existing wiki entry (ingestion) or
// tidying up an entry whose content has accumulated ugly dated "## Update from X" sections.
export async function rewriteArticle(
  entityTitle: string,
  currentContent: string,
  newInformation: string,
  sourceLabel: string,
  entityType: string = "other",
  relatedEntries: RelatedEntry[] = []
): Promise<ArticleRewrite> {
  const model = client().getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: asResponseSchema(ARTICLE_REWRITE_SCHEMA) },
  });

  const prompt = newInformation.trim()
    ? `You are updating one article in a creator's personal wiki: "${entityTitle}".

Current article:
"""
${currentContent}
"""

New information from ${sourceLabel}:
"""
${newInformation}
"""
${relatedEntriesBlock(relatedEntries)}
Integrate the new information into the article. ${ARTICLE_REWRITE_NOTE}

${templateGuideFor(entityType)}`
    : `You are tidying up one article in a creator's personal wiki: "${entityTitle}". It has accumulated dated "Update from..." sections over time instead of reading as a single coherent article, or otherwise doesn't follow this wiki's standard structure for its type.

Current article:
"""
${currentContent}
"""
${relatedEntriesBlock(relatedEntries)}
Rewrite it as flowing, coherent prose organized per the structure below — preserve every fact currently in the article (do not invent or drop information), just reorganize and merge the dated sections into the standard structure. Set changelog_note to "Tidied up article structure."

${templateGuideFor(entityType)}`;

  // Throws on failure rather than silently returning the article unchanged — a "successful"
  // write that dropped the new information is worse than a visible error the user can retry.
  const parsed = await generateJsonWithRetry<ArticleRewrite>(model, prompt);
  return { ...parsed, updated_content: normalizeArticleMarkdown(parsed.updated_content) };
}

export type ReclassifyInput = { id: string; title: string; summary: string; tags: string[]; projects: string[] };
export type ReclassifyResult = {
  id: string;
  type: ExtractedEntity["type"];
  canonicity: "own-work" | "inspiration" | "non-canon-reference";
  role: "protagonist" | "major" | "minor" | "npc" | null;
  subtype: Subtype | null;
  duplicate_of_id: string | null;
};

const RECLASSIFY_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    results: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          id: { type: SchemaType.STRING },
          type: {
            type: SchemaType.STRING,
            enum: ["character", "mechanic", "theme", "design-philosophy", "project", "location", "real-person", "other"],
          },
          canonicity: { type: SchemaType.STRING, enum: ["own-work", "inspiration", "non-canon-reference"] },
          role: { type: SchemaType.STRING, enum: ["protagonist", "major", "minor", "npc", "none"] },
          subtype: {
            type: SchemaType.STRING,
            enum: [
              "region",
              "settlement",
              "dungeon",
              "building",
              "landmark",
              "core-loop",
              "combat",
              "progression",
              "narrative-device",
              "systemic",
              "central-theme",
              "motif",
              "philosophical-question",
              "none",
            ],
            description:
              "Only meaningful for (the corrected) type 'location', 'mechanic', or 'theme' — see the subtype value meanings used during ingestion. Use 'none' for every other type, or if genuinely unclear.",
          },
          duplicate_of_id: {
            type: SchemaType.STRING,
            description: "The id of another entity in this same list that this is almost certainly the same real thing as (e.g. a near-identical title, or an alias of it). Empty string if not a duplicate of anything here.",
          },
        },
        required: ["id", "type", "canonicity", "role", "subtype", "duplicate_of_id"],
      },
    },
  },
  required: ["results"],
};

export async function reclassifyEntities(entities: ReclassifyInput[]): Promise<ReclassifyResult[]> {
  const model = client().getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: asResponseSchema(RECLASSIFY_SCHEMA) },
  });

  const listing = entities
    .map((e) => `id: ${e.id}\ntitle: ${e.title}\nsummary: ${e.summary}\ntags: ${e.tags.join(", ")}\nprojects: ${e.projects.join(", ") || "(none)"}`)
    .join("\n---\n");

  const prompt = `You are auditing the taxonomy of a game developer/artist's personal wiki. Below is a batch of existing entries of the same current category. Review each and correct four things:

1. type: is this actually a "character" from the author's own work, or should it be reclassified? Use 'real-person' for actual people in the author's life (friends, family, collaborators) — never 'character'. Use whatever type best fits otherwise.
2. canonicity: 'own-work' if it belongs to the author's own creative output, 'inspiration' if it's an external work/character/person the author draws influence from (e.g. a character from another studio's game), 'non-canon-reference' if it's just a passing comparison point.
3. role: for entries that are (or should be) type='character' AND canonicity='own-work', assign 'protagonist', 'major', 'minor', or 'npc' based on their apparent narrative weight from the summary. Use 'none' for anything else.
4. subtype: for entries that are (or should be) type='location', assign 'region' (large-scale area/world/district), 'settlement' (town/city/village), 'dungeon' (hostile explorable area), 'building' (a single structure/room), or 'landmark' (one notable point of interest that's none of those). For type='mechanic': 'core-loop', 'combat', 'progression', 'narrative-device', or 'systemic'. For type='theme': 'central-theme', 'motif', or 'philosophical-question'. Use 'none' for every other type, or if genuinely unclear from the summary alone.

Also flag likely duplicates: if two entries in this list clearly refer to the same underlying thing, set duplicate_of_id on the less-canonical-looking one to the id of the one that should be kept (prefer the shorter/cleaner title, or the one with the fuller summary). This includes minor spelling/formatting variants (e.g. "Provolone" and "Provolone 1", or "Nicoly" and "Nicoly/Ninnie"), AND a silent/unnamed protagonist that ended up split across a generic role-word ("Player"), a placeholder engine/sprite name, and a narrative epithet (e.g. "the Unnamed Vessel") — if their summaries describe the same player-controlled role in the same project, that's a duplicate even though the titles look unrelated. Only flag duplicates you're genuinely confident about.

Entries:
${listing}`;

  const parsed = await generateJsonWithRetry<{ results: ReclassifyResult[] }>(model, prompt);
  return parsed.results.map((r) => ({
    ...r,
    role: r.role === ("none" as string) ? null : r.role,
    subtype: r.subtype === ("none" as string) ? null : r.subtype,
    duplicate_of_id: r.duplicate_of_id || null,
  }));
}

export type ConsolidationCandidate = { tempId: string; title: string; summary: string };
export type ConsolidationExisting = { id: string; title: string; summary: string };
export type ConsolidationResult = { tempId: string; matchExistingId: string | null; matchCandidateTempId: string | null };

const CONSOLIDATION_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    results: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          tempId: { type: SchemaType.STRING },
          matchExistingId: {
            type: SchemaType.STRING,
            description: "The id of an EXISTING wiki entity this candidate is the same real thing as. Empty string if it's not a match for any existing entity.",
          },
          matchCandidateTempId: {
            type: SchemaType.STRING,
            description: "The tempId of an EARLIER candidate in this same batch (lower in the list) that this is the same real thing as — use this to catch the same entity being extracted from two different files in this run. Empty string if none.",
          },
        },
        required: ["tempId", "matchExistingId", "matchCandidateTempId"],
      },
    },
  },
  required: ["results"],
};

// Run BEFORE any wiki write happens, across a whole ingestion batch (all files processed this
// run) plus existing wiki entities of the same type. This is what stops "Provolone" (from file A)
// and "Provolone 1" (from file B) from ever becoming two separate pages in the first place,
// instead of only catching it after the fact via Reclassify.
export async function consolidateCandidates(
  candidates: ConsolidationCandidate[],
  existing: ConsolidationExisting[]
): Promise<ConsolidationResult[]> {
  if (candidates.length === 0) return [];
  const model = client().getGenerativeModel({
    model: MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: asResponseSchema(CONSOLIDATION_SCHEMA) },
  });

  const candidateListing = candidates.map((c) => `tempId: ${c.tempId}\ntitle: ${c.title}\nsummary: ${c.summary}`).join("\n---\n");
  const existingListing = existing.length
    ? existing.map((e) => `id: ${e.id}\ntitle: ${e.title}\nsummary: ${e.summary}`).join("\n---\n")
    : "(none yet)";

  const prompt = `You are consolidating newly-extracted entries for a creator's personal wiki BEFORE any of them are written as pages. These candidates were extracted independently from different source documents (or different overlapping sections of the same long document) in the same batch, so the same real entity may appear multiple times under different names:
- Minor spelling/formatting variants (e.g. "Provolone" and "Provolone 1", or "Nicoly" and "Nicoly/Ninnie").
- A silent/unnamed protagonist referred to by DIFFERENT LABELS in different places: a generic role-word ("Player", "The Protagonist", "You"), a placeholder engine/sprite name that isn't a real in-fiction name, and a proper narrative epithet (e.g. "the Unnamed Vessel"). If the summaries describe what reads as the same player-controlled role in the same project (silent, a stand-in for the player, etc.), treat these as the same entity even though the titles look nothing alike — this is a common and important case to catch, not an edge case.

For each candidate, determine:
1. matchExistingId: does it match an entity that ALREADY EXISTS in the wiki? Only set this for a genuinely confident match.
2. matchCandidateTempId: does it match an EARLIER candidate in this same batch (a tempId that appears above it in the list)? This catches duplicates created within this same ingestion run. Only set this for a genuinely confident match — don't merge things that are merely similar in category (e.g. two distinct characters are not duplicates just because they're both protagonists of different games).

New candidates (this batch):
${candidateListing}

Existing wiki entities of this type:
${existingListing}`;

  try {
    const parsed = await generateJsonWithRetry<{ results: ConsolidationResult[] }>(model, prompt);
    return parsed.results.map((r) => ({
      ...r,
      matchExistingId: r.matchExistingId || null,
      matchCandidateTempId: r.matchCandidateTempId || null,
    }));
  } catch {
    // Graceful degradation: treating everything as non-duplicate is recoverable (Reclassify
    // catches duplicates later), whereas failing the batch would drop the candidates entirely.
    return candidates.map((c) => ({ tempId: c.tempId, matchExistingId: null, matchCandidateTempId: null }));
  }
}

export type ContinuityInput = { id: string; title: string; type: string; content: string };
export type ContinuityIssue = { id: string; issue: string };

const CONTINUITY_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    results: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          id: { type: SchemaType.STRING },
          issues: {
            type: SchemaType.ARRAY,
            items: { type: SchemaType.STRING },
            description: "Short, specific descriptions of problems found (e.g. a stated fact that contradicts itself, a section that doesn't match this entry's type template, leftover placeholder-like text). Empty array if the entry looks fine.",
          },
        },
        required: ["id", "issues"],
      },
    },
  },
  required: ["results"],
};

// Cheap, high-volume sweep using a lighter model — flags problems for human review via the
// interview queue, never edits anything itself. Reserved for exactly this kind of low-stakes,
// high-frequency scanning; substantive rewrites stay on the main model.
export async function runContinuityCheck(entities: ContinuityInput[]): Promise<ContinuityIssue[]> {
  if (entities.length === 0) return [];
  const model = client().getGenerativeModel({
    model: LIGHT_MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: asResponseSchema(CONTINUITY_SCHEMA) },
  });

  const listing = entities.map((e) => `id: ${e.id}\ntitle: ${e.title}\ntype: ${e.type}\ncontent:\n"""\n${e.content}\n"""`).join("\n---\n");

  const prompt = `You are doing a quick quality sweep over entries in a creator's personal wiki. For each entry below, check for concrete problems only — do NOT flag stylistic preferences or missing-but-optional sections:
- Internal contradictions (e.g. an age or fact stated two different ways in the same entry).
- Obvious leftover artifacts (placeholder text, broken/duplicated headings, garbled formatting).
- A section that clearly doesn't belong under this entry's type (e.g. bulleted "Examples" in a character bio instead of prose).

Entries:
${listing}`;

  const parsed = await generateJsonWithRetry<{ results: { id: string; issues: string[] }[] }>(model, prompt, {
    model: LIGHT_MODEL_FALLBACK,
    generationConfig: { responseMimeType: "application/json", responseSchema: asResponseSchema(CONTINUITY_SCHEMA) },
  });
  const out: ContinuityIssue[] = [];
  for (const r of parsed.results) {
    for (const issue of r.issues) out.push({ id: r.id, issue });
  }
  return out;
}
