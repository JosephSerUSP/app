export type EntityStatus = "unverified" | "flagged" | "confirmed";
export type Canonicity = "own-work" | "inspiration" | "non-canon-reference";
export type CharacterRole = "protagonist" | "major" | "minor" | "npc" | null;

export type ChangelogEntry = { date: string; source: string; note: string };
export type EntityLink = { target: string; relation: string };

export type Page = {
  id: string;
  type: string;
  title: string;
  tags: string[];
  projects: string[];
  status: EntityStatus;
  confidence: number;
  canonicity: Canonicity;
  role: CharacterRole;
  subtype: string | null;
  updatedAt: string;
  content: string;
  changelog: ChangelogEntry[];
  links: EntityLink[];
};

// A retrieved wiki entry behind a reply — enough to render a hover legend (what it is, why it
// showed up) and to jump straight to it. id is null for a rare fallback match against a raw
// source file with no associated entity (e.g. an orphaned chunk); such sources aren't clickable.
export type ChatSource = {
  id: string | null;
  title: string;
  type?: string;
  status?: EntityStatus;
  snippet: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  text: string;
  subtext?: string;
  sources?: ChatSource[];
  // Indexed the same way the model numbers inline citations: citations[0] is what "[1]" in the
  // text refers to, citations[1] is "[2]", etc. May include duplicates of the same entity if it
  // was cited from more than one passage — that's expected, each number is its own passage.
  citations?: ChatSource[];
  kind?: "update-ack" | "error";
};

export type InterviewQuestion = { id: string; question: string; context: string; relatedEntityTitle: string | null };

// A proposed (not-yet-written) change to one entity's page, produced by /api/interview/plan.
// Nothing is persisted until the user reviews the diff and applies it — see ReviewView.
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
  generalNote: string | null;
};
export type FocusedEntity = { id: string; title: string };

export type View = "chat" | "capture" | "review" | "wiki";

export type ChatSettings = {
  proactivity: number;
  verbosity: number;
  speculation: number;
  formality: number;
};

export const DEFAULT_CHAT_SETTINGS: ChatSettings = { proactivity: 50, verbosity: 50, speculation: 50, formality: 30 };

export const TYPE_LABELS: Record<string, string> = {
  character: "Characters",
  mechanic: "Mechanics",
  theme: "Themes",
  "design-philosophy": "Design Philosophies",
  project: "Projects",
  location: "Locations",
  faction: "Factions",
  "real-person": "Real People",
  work: "Inspirations (external works)",
  other: "Other",
};

export const ROLE_LABELS: Record<string, string> = {
  protagonist: "Protagonist",
  major: "Major",
  minor: "Minor",
  npc: "NPC",
};

export const ROLE_RANK: Record<string, number> = { protagonist: 0, major: 1, minor: 2, npc: 3 };

// A finer category within a type, the way "role" already distinguishes a protagonist from an
// NPC within type='character'. Curated per type rather than freeform, so the sidebar can group
// by it consistently instead of every entry inventing its own ad hoc label.
export const SUBTYPE_OPTIONS: Record<string, { value: string; label: string }[]> = {
  location: [
    { value: "region", label: "Region" },
    { value: "settlement", label: "Settlement" },
    { value: "dungeon", label: "Dungeon" },
    { value: "building", label: "Building / Room" },
    { value: "landmark", label: "Landmark" },
  ],
  mechanic: [
    { value: "core-loop", label: "Core Loop" },
    { value: "combat", label: "Combat" },
    { value: "progression", label: "Progression" },
    { value: "narrative-device", label: "Narrative Device" },
    { value: "systemic", label: "Systemic" },
  ],
  theme: [
    { value: "central-theme", label: "Central Theme" },
    { value: "motif", label: "Motif" },
    { value: "philosophical-question", label: "Philosophical Question" },
  ],
};

export const SUBTYPE_LABELS: Record<string, string> = Object.fromEntries(
  Object.values(SUBTYPE_OPTIONS)
    .flat()
    .map((o) => [o.value, o.label])
);

// Which field drives the sidebar's nested collapsible subgroup for a given type — 'role' for
// characters (an existing field), 'subtype' for the newer taxonomy types. A type with no entry
// here renders as a flat list (design-philosophy, project, real-person, other): grouping every
// type by something would produce token one-item "subgroups" for types with no real taxonomy.
export const SUBGROUP_FIELD: Record<string, "role" | "subtype"> = {
  character: "role",
  location: "subtype",
  mechanic: "subtype",
  theme: "subtype",
};

export function subgroupOptionsFor(type: string): { value: string; label: string }[] {
  if (type === "character") return Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));
  return SUBTYPE_OPTIONS[type] ?? [];
}

export function subgroupLabelFor(type: string, value: string | null): string {
  if (!value) return "Uncategorized";
  if (type === "character") return ROLE_LABELS[value] ?? value;
  return SUBTYPE_LABELS[value] ?? value;
}

export const STATUS_STYLES: Record<EntityStatus, { dot: string; label: string }> = {
  unverified: { dot: "bg-zinc-400", label: "Unverified" },
  flagged: { dot: "bg-amber-500", label: "Flagged" },
  confirmed: { dot: "bg-emerald-500", label: "Confirmed" },
};

export const SELECT_CLASS =
  "rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 px-1.5 py-1";

export function isOwnWork(p: Page) {
  return p.canonicity === "own-work" && p.type !== "real-person";
}
