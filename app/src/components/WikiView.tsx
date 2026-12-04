"use client";

import { errMsg } from "@/lib/errmsg";
import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import type { ChangelogEntry, EntityLink, EntityStatus, Page } from "./types";
import {
  isOwnWork,
  ROLE_LABELS,
  SELECT_CLASS,
  STATUS_STYLES,
  SUBGROUP_FIELD,
  SUBTYPE_OPTIONS,
  TYPE_LABELS,
  subgroupLabelFor,
  subgroupOptionsFor,
} from "./types";

function groupByType(pages: Page[]): Record<string, Page[]> {
  const groups: Record<string, Page[]> = {};
  for (const p of pages) (groups[p.type] ??= []).push(p);
  // Subgrouped types re-sort within each bucket in buildSubgroups anyway; this alpha sort only
  // really matters for the flat (no-taxonomy) types, but doing it here is harmless either way.
  for (const key in groups) groups[key].sort((a, b) => a.title.localeCompare(b.title));
  return groups;
}

function orderedTypes(grouped: Record<string, Page[]>): string[] {
  const order = Object.keys(TYPE_LABELS).filter((t) => grouped[t]);
  for (const t of Object.keys(grouped)) if (!order.includes(t)) order.push(t);
  return order;
}

const UNCATEGORIZED = "\0uncategorized";

// Types with a curated taxonomy (character->role, location/mechanic/theme->subtype) get a nested
// collapsible subgroup per category instead of a flat list — this replaces the old global "role"
// dropdown filter, which only ever applied to characters and hid entries rather than organizing
// them. Types without a taxonomy (design-philosophy, project, real-person, other) stay flat.
function buildSubgroups(type: string, items: Page[]): { key: string; label: string; items: Page[] }[] | null {
  const field = SUBGROUP_FIELD[type];
  if (!field) return null;

  const options = subgroupOptionsFor(type);
  const rank = new Map(options.map((o, i) => [o.value, i]));
  const buckets = new Map<string, Page[]>();
  for (const p of items) {
    const value = (field === "role" ? p.role : p.subtype) ?? UNCATEGORIZED;
    if (!buckets.has(value)) buckets.set(value, []);
    buckets.get(value)!.push(p);
  }

  return Array.from(buckets.keys())
    .sort((a, b) => (rank.get(a) ?? 999) - (rank.get(b) ?? 999))
    .map((value) => ({
      key: value,
      label: value === UNCATEGORIZED ? "Uncategorized" : subgroupLabelFor(type, value),
      items: buckets.get(value)!.sort((a, b) => a.title.localeCompare(b.title)),
    }));
}

// The page's own content starts with a "# Title" line that duplicates the h1 we render
// above it in the UI — strip it so the title isn't shown twice.
function stripLeadingTitle(content: string, title: string): string {
  const lines = content.split("\n");
  if (lines[0]?.trim().replace(/^#\s*/, "").trim().toLowerCase() === title.trim().toLowerCase()) {
    return lines.slice(1).join("\n").replace(/^\s+/, "");
  }
  return content;
}

function TagList({ tags }: { tags: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const LIMIT = 6;
  const shown = expanded ? tags : tags.slice(0, LIMIT);
  return (
    <>
      {shown.map((t) => (
        <span key={t} className="text-xs bg-zinc-200 dark:bg-zinc-800 rounded px-2 py-0.5">
          {t}
        </span>
      ))}
      {tags.length > LIMIT && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 underline"
        >
          {expanded ? "show less" : `+${tags.length - LIMIT} more`}
        </button>
      )}
    </>
  );
}

function LinkedEntries({ links, allPages, onSelect }: { links: EntityLink[]; allPages: Page[]; onSelect: (p: Page) => void }) {
  if (links.length === 0) return null;
  return (
    <div className="mt-6 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-zinc-400 uppercase tracking-wide">Linked:</span>
      {links.map((l, i) => {
        const target = allPages.find((p) => p.title === l.target);
        return (
          <button
            key={i}
            onClick={() => target && onSelect(target)}
            disabled={!target}
            title={l.relation}
            className={`rounded px-2 py-0.5 ${
              target
                ? "bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700"
                : "bg-zinc-100 dark:bg-zinc-900 text-zinc-400 cursor-default"
            }`}
          >
            {l.target}
          </button>
        );
      })}
    </div>
  );
}

// Splits an article's body into its lead (everything before the first "## " heading) and one
// entry per top-level ("## ", not "### ") section, so each section can be rendered under its own
// collapsible <details> — nested "### " subheadings stay inside their parent section's body.
function splitMarkdownSections(md: string): { lead: string; sections: { heading: string; body: string }[] } {
  const lines = md.split("\n");
  const lead: string[] = [];
  const sections: { heading: string; body: string[] }[] = [];
  let current: { heading: string; body: string[] } | null = null;
  for (const line of lines) {
    const m = line.match(/^##\s+(.*)/);
    if (m) {
      if (current) sections.push(current);
      current = { heading: m[1].trim(), body: [] };
    } else if (current) {
      current.body.push(line);
    } else {
      lead.push(line);
    }
  }
  if (current) sections.push(current);
  return { lead: lead.join("\n"), sections: sections.map((s) => ({ heading: s.heading, body: s.body.join("\n") })) };
}

function SectionedArticle({ content }: { content: string }) {
  const { lead, sections } = useMemo(() => splitMarkdownSections(content), [content]);
  if (sections.length === 0) return <ReactMarkdown>{content}</ReactMarkdown>;
  return (
    <>
      {lead.trim() && <ReactMarkdown>{lead}</ReactMarkdown>}
      {sections.map((s, i) => (
        <details key={i} open className="group mt-4">
          <summary className="cursor-pointer select-none list-none flex items-center gap-1.5 text-xl font-semibold mt-8 mb-2">
            <span className="transition-transform group-open:rotate-90 text-sm text-zinc-400 dark:text-zinc-500">▶</span>
            {s.heading}
          </summary>
          <ReactMarkdown>{s.body}</ReactMarkdown>
        </details>
      ))}
    </>
  );
}

function ChangelogPanel({ entries }: { entries: ChangelogEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <details className="mt-8 group">
      <summary className="cursor-pointer select-none list-none text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 inline-flex items-center gap-1">
        <span className="transition-transform group-open:rotate-90">▶</span>
        Update log ({entries.length})
      </summary>
      <ul className="mt-2 space-y-1 text-xs text-zinc-500 border-l-2 border-zinc-200 dark:border-zinc-800 pl-3">
        {[...entries].reverse().map((e, i) => (
          <li key={i}>
            <span className="text-zinc-400">{new Date(e.date).toLocaleDateString()}</span> · <span className="italic">{e.source}</span> — {e.note}
          </li>
        ))}
      </ul>
    </details>
  );
}

type EditFields = {
  title: string;
  aliases: string[];
  tags: string[];
  projects: string[];
  role: string | null;
  subtype: string | null;
  content: string;
};

function EditForm({ page, onSave, onCancel }: { page: Page; onSave: (fields: EditFields) => Promise<void>; onCancel: () => void }) {
  const [title, setTitle] = useState(page.title);
  const [tags, setTags] = useState(page.tags.join(", "));
  const [projects, setProjects] = useState(page.projects.join(", "));
  const [role, setRole] = useState(page.role ?? "");
  const [subtype, setSubtype] = useState(page.subtype ?? "");
  const [content, setContent] = useState(page.content);
  const [saving, setSaving] = useState(false);

  const subtypeOptions = SUBTYPE_OPTIONS[page.type] ?? [];

  const dirty =
    title !== page.title ||
    tags !== page.tags.join(", ") ||
    projects !== page.projects.join(", ") ||
    role !== (page.role ?? "") ||
    subtype !== (page.subtype ?? "") ||
    content !== page.content;

  // Refreshing or closing the tab mid-edit silently threw away the draft before — warn instead.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function handleCancel() {
    if (dirty && !window.confirm("Discard unsaved changes to this entry?")) return;
    onCancel();
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave({
        title,
        aliases: [],
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        projects: projects.split(",").map((t) => t.trim()).filter(Boolean),
        role: role || null,
        subtype: subtype || null,
        content,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-3">
      <div>
        <label className="text-xs text-zinc-500 block mb-1">Title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-sm"
        />
      </div>
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="text-xs text-zinc-500 block mb-1">Tags (comma-separated)</label>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-sm"
          />
        </div>
        <div className="flex-1">
          <label className="text-xs text-zinc-500 block mb-1">Projects (comma-separated)</label>
          <input
            value={projects}
            onChange={(e) => setProjects(e.target.value)}
            className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-sm"
          />
        </div>
        {page.type === "character" && (
          <div>
            <label className="text-xs text-zinc-500 block mb-1">Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} className={SELECT_CLASS}>
              <option value="">(none)</option>
              {Object.entries(ROLE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
        {subtypeOptions.length > 0 && (
          <div>
            <label className="text-xs text-zinc-500 block mb-1">Subcategory</label>
            <select value={subtype} onChange={(e) => setSubtype(e.target.value)} className={SELECT_CLASS}>
              <option value="">(none)</option>
              {subtypeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div>
        <label className="text-xs text-zinc-500 block mb-1">Content (markdown)</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={18}
          className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 py-1 text-sm font-mono"
        />
      </div>
      <div className="flex gap-2 items-center">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 px-3 py-1.5 text-sm font-medium disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          onClick={handleCancel}
          disabled={saving}
          className="rounded border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm disabled:opacity-50"
        >
          Cancel
        </button>
        {dirty && <span className="text-xs text-amber-600 dark:text-amber-400">Unsaved changes</span>}
      </div>
    </div>
  );
}

type MergePlan = {
  sourceId: string;
  targetId: string;
  sourceTitle: string;
  targetTitle: string;
  mergedContent: string;
  updatedSummary: string;
  mergedAliases: string[];
  mergedProjects: string[];
  mergedTags: string[];
  mergedSources: string[];
  mergedLinks: EntityLink[];
  confidence: number;
};

// Two-step merge: the modal first shows the LLM's proposed merged article (composed via the
// preview endpoint, nothing written yet), and only writes on explicit confirmation. The source
// page is archived server-side, not deleted, so even a confirmed merge is recoverable.
function MergePreviewModal({
  source,
  target,
  onDone,
  onCancel,
}: {
  source: Page;
  target: Page;
  onDone: () => Promise<void>;
  onCancel: () => void;
}) {
  const [plan, setPlan] = useState<MergePlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/entities/merge/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sourceId: source.id, targetId: target.id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Preview failed");
        if (!cancelled) setPlan(data.plan);
      } catch (err) {
        if (!cancelled) setError(errMsg(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [source.id, target.id]);

  async function confirm() {
    if (!plan) return;
    setConfirming(true);
    setError(null);
    try {
      const res = await fetch("/api/entities/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Merge failed");
      await onDone();
    } catch (err) {
      setError(errMsg(err));
      setConfirming(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-6" role="dialog" aria-modal="true">
      <div className="bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-xl max-w-3xl w-full max-h-[85vh] flex flex-col">
        <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800">
          <h3 className="text-sm font-semibold">
            Merge &quot;{source.title}&quot; into &quot;{target.title}&quot;
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Nothing has been changed yet. Review the proposed result below — the original &quot;{source.title}&quot; page will be
            archived (not deleted) if you confirm.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error && (
            <div className="rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950 px-3 py-2 text-sm text-red-700 dark:text-red-300 mb-3">
              {error}
            </div>
          )}
          {!plan && !error && (
            <div className="flex items-center gap-2 text-sm text-zinc-500">
              <span className="inline-block w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              Composing the merged article…
            </div>
          )}
          {plan && (
            <>
              <div className="flex flex-wrap gap-1.5 mb-4 text-xs">
                {plan.mergedProjects.map((p) => (
                  <span key={p} className="rounded bg-zinc-200 dark:bg-zinc-800 px-2 py-0.5">
                    {p}
                  </span>
                ))}
                {plan.mergedAliases.length > 0 && (
                  <span className="text-zinc-500 self-center">aka {plan.mergedAliases.join(", ")}</span>
                )}
              </div>
              <article className="prose dark:prose-invert prose-sm max-w-none border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
                <ReactMarkdown>{stripLeadingTitle(plan.mergedContent, plan.targetTitle)}</ReactMarkdown>
              </article>
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-2">
          <button
            onClick={onCancel}
            disabled={confirming}
            className="rounded border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={confirm}
            disabled={!plan || confirming}
            className="rounded bg-red-600 text-white px-4 py-1.5 text-sm font-medium disabled:opacity-50"
          >
            {confirming ? "Merging…" : "Confirm merge"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function WikiView({
  pages,
  selectedPage,
  setSelectedPage,
  onRefresh,
  onEnterFocusedChat,
}: {
  pages: Page[];
  selectedPage: Page | null;
  setSelectedPage: (p: Page | null) => void;
  onRefresh: () => Promise<void>;
  onEnterFocusedChat: (p: Page) => void;
}) {
  const [statusBusy, setStatusBusy] = useState(false);
  const [projectFilter, setProjectFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState(false);
  const [mergeTarget, setMergeTarget] = useState("");
  const [previewingMerge, setPreviewingMerge] = useState(false);
  const [tidying, setTidying] = useState(false);
  // Persisted like the chat settings — a standing layout preference, not per-session state.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  useEffect(() => {
    try {
      // Read after mount (not in useState's initializer) so server and client first renders match.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSidebarCollapsed(localStorage.getItem("sb-wiki-sidebar-collapsed") === "1");
    } catch {}
  }, []);
  function toggleSidebar() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("sb-wiki-sidebar-collapsed", next ? "1" : "0");
      } catch {}
      return next;
    });
  }

  // Reset per-page edit/merge state when the selected page changes (adjust state during render,
  // the pattern React recommends over a setState-in-effect).
  const [lastPageId, setLastPageId] = useState(selectedPage?.id);
  if (lastPageId !== selectedPage?.id) {
    setLastPageId(selectedPage?.id);
    setEditing(false);
    setMergeTarget("");
    setPreviewingMerge(false);
  }

  const allProjects = useMemo(() => {
    const set = new Set<string>();
    for (const p of pages) for (const proj of p.projects) set.add(proj);
    return Array.from(set).sort();
  }, [pages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pages.filter((p) => {
      if (projectFilter !== "all" && !p.projects.includes(projectFilter)) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.tags.some((t) => t.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [pages, projectFilter, search]);

  const ownWork = filtered.filter(isOwnWork);
  const other = filtered.filter((p) => !isOwnWork(p));

  const ownGrouped = groupByType(ownWork);
  const otherGrouped = groupByType(other);

  // Every collapsible key that can appear, including nested subgroups — needed so "expand/collapse
  // all" actually reaches every level, not just the top-level type groups.
  function allKeysFor(type: string, items: Page[], baseKey: string): string[] {
    const subgroups = buildSubgroups(type, items);
    if (!subgroups) return [baseKey];
    return [baseKey, ...subgroups.map((s) => `${baseKey}::${s.key}`)];
  }
  const allGroupKeys = [
    ...orderedTypes(ownGrouped).flatMap((t) => allKeysFor(t, ownGrouped[t], t)),
    "other-supergroup",
    ...orderedTypes(otherGrouped).flatMap((t) => allKeysFor(t, otherGrouped[t], `other:${t}`)),
  ];
  const allCollapsed = allGroupKeys.length > 0 && allGroupKeys.every((k) => collapsedGroups.has(k));

  function toggleCollapseAll() {
    setCollapsedGroups(allCollapsed ? new Set() : new Set(allGroupKeys));
  }

  function toggleGroup(key: string, open: boolean) {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (open) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const mergeCandidates = selectedPage ? pages.filter((p) => p.type === selectedPage.type && p.id !== selectedPage.id) : [];
  const mergeTargetPage = mergeTarget ? pages.find((p) => p.id === mergeTarget) ?? null : null;

  async function setStatus(status: EntityStatus) {
    if (!selectedPage) return;
    setStatusBusy(true);
    try {
      await fetch("/api/entities/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedPage.id, status }),
      });
      await onRefresh();
    } finally {
      setStatusBusy(false);
    }
  }

  async function saveEdit(fields: EditFields) {
    if (!selectedPage) return;
    await fetch("/api/entities/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: selectedPage.id, ...fields }),
    });
    setEditing(false);
    await onRefresh();
  }

  async function doTidy() {
    if (!selectedPage) return;
    setTidying(true);
    try {
      await fetch("/api/entities/tidy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedPage.id }),
      });
      await onRefresh();
    } finally {
      setTidying(false);
    }
  }

  function renderEntry(p: Page, indentClass: string) {
    return (
      <div
        key={p.id}
        className={`group/row flex items-center gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 ${
          selectedPage?.id === p.id ? "bg-zinc-100 dark:bg-zinc-900" : ""
        }`}
      >
        <button
          onClick={() => setSelectedPage(p)}
          className={`flex-1 min-w-0 text-left ${indentClass} pr-1 py-1.5 text-sm flex items-center gap-2 ${
            selectedPage?.id === p.id ? "font-medium" : ""
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_STYLES[p.status]?.dot ?? "bg-zinc-400"}`}
            title={STATUS_STYLES[p.status]?.label ?? p.status}
          />
          <span className="truncate">{p.title}</span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEnterFocusedChat(p);
          }}
          title={`Chat about "${p.title}"`}
          className="shrink-0 pr-2 text-zinc-400 hover:text-blue-500 opacity-0 group-hover/row:opacity-100"
        >
          💬
        </button>
      </div>
    );
  }

  // Types with a taxonomy (character/location/mechanic/theme) get a nested collapsible subgroup
  // per category (role or subtype) instead of a flat list — this is what replaced the old global
  // role dropdown filter, which only ever applied to characters and hid entries instead of
  // organizing them.
  function renderGroup(type: string, items: Page[], key: string) {
    const subgroups = buildSubgroups(type, items);

    return (
      <details
        key={key}
        open={!collapsedGroups.has(key)}
        onToggle={(e) => toggleGroup(key, (e.target as HTMLDetailsElement).open)}
        className="group border-b border-zinc-100 dark:border-zinc-900"
      >
        <summary className="cursor-pointer select-none list-none flex items-center justify-between px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-900">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            {TYPE_LABELS[type] ?? type} <span className="text-zinc-400">({items.length})</span>
          </span>
          <span className="text-zinc-400 transition-transform group-open:rotate-90">▶</span>
        </summary>
        {subgroups ? (
          <div>
            {subgroups.map((sg) => {
              const subKey = `${key}::${sg.key}`;
              return (
                <details
                  key={subKey}
                  open={!collapsedGroups.has(subKey)}
                  onToggle={(e) => toggleGroup(subKey, (e.target as HTMLDetailsElement).open)}
                  className="group/sub"
                >
                  <summary className="cursor-pointer select-none list-none flex items-center justify-between pl-6 pr-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900">
                    <span className="text-[11px] font-medium text-zinc-400">
                      {sg.label} <span className="text-zinc-400">({sg.items.length})</span>
                    </span>
                    <span className="text-zinc-400 transition-transform group-open/sub:rotate-90 text-[10px]">▶</span>
                  </summary>
                  <div>{sg.items.map((p) => renderEntry(p, "pl-10"))}</div>
                </details>
              );
            })}
          </div>
        ) : (
          <div>{items.map((p) => renderEntry(p, "pl-6"))}</div>
        )}
      </details>
    );
  }

  return (
    <>
      {sidebarCollapsed ? (
        <div className="w-8 shrink-0 border-r border-zinc-200 dark:border-zinc-800 flex justify-center pt-2">
          <button
            onClick={toggleSidebar}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="text-xs rounded border border-zinc-300 dark:border-zinc-700 px-1 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            ▶
          </button>
        </div>
      ) : (
        <aside className="w-80 shrink-0 border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto relative">
          <div className="sticky top-0 z-10 bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="p-2 flex gap-2">
              <button
                onClick={toggleSidebar}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="shrink-0 text-xs rounded border border-zinc-300 dark:border-zinc-700 px-2 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                ◀
              </button>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search entries or tags…"
                aria-label="Search entries"
                className="flex-1 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 px-2 py-1"
              />
              <button
                onClick={toggleCollapseAll}
                title={allCollapsed ? "Expand all" : "Collapse all"}
                className="shrink-0 text-xs rounded border border-zinc-300 dark:border-zinc-700 px-2 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                {allCollapsed ? "⤢" : "⤡"}
              </button>
            </div>
            <div className="px-2 pb-2">
              <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className={`w-full text-xs ${SELECT_CLASS}`}>
                <option value="all">All projects</option>
                {allProjects.map((proj) => (
                  <option key={proj} value={proj}>
                    {proj}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {pages.length === 0 && <p className="p-3 text-sm text-zinc-500">No pages yet. Run ingestion.</p>}
          {pages.length > 0 && filtered.length === 0 && <p className="p-3 text-sm text-zinc-500">No entries match.</p>}

          {orderedTypes(ownGrouped).map((type) => renderGroup(type, ownGrouped[type], type))}

          {other.length > 0 && (
            <details
              open={!collapsedGroups.has("other-supergroup")}
              onToggle={(e) => toggleGroup("other-supergroup", (e.target as HTMLDetailsElement).open)}
              className="group border-t-2 border-zinc-200 dark:border-zinc-800"
            >
              <summary className="cursor-pointer select-none list-none flex items-center justify-between px-3 py-2 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800">
                <span className="text-xs font-bold uppercase tracking-wide text-zinc-600 dark:text-zinc-300">
                  Real People / Inspiration <span className="text-zinc-400">({other.length})</span>
                </span>
                <span className="text-zinc-400 transition-transform group-open:rotate-90">▶</span>
              </summary>
              <div>{orderedTypes(otherGrouped).map((type) => renderGroup(type, otherGrouped[type], `other:${type}`))}</div>
            </details>
          )}
        </aside>
      )}

      <main className="flex-1 overflow-y-auto p-8">
        {selectedPage ? (
          editing ? (
            <EditForm page={selectedPage} onSave={saveEdit} onCancel={() => setEditing(false)} />
          ) : (
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <div className="text-xs uppercase tracking-wide text-zinc-500">{TYPE_LABELS[selectedPage.type] ?? selectedPage.type}</div>
                <span
                  className={`inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded ${STATUS_STYLES[selectedPage.status]?.dot ?? "bg-zinc-400"} bg-opacity-15`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${STATUS_STYLES[selectedPage.status]?.dot ?? "bg-zinc-400"}`} />
                  {STATUS_STYLES[selectedPage.status]?.label ?? selectedPage.status} · {selectedPage.confidence}%
                </span>
                {!isOwnWork(selectedPage) && (
                  <span className="text-xs px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                    {selectedPage.canonicity === "inspiration" ? "Inspiration" : selectedPage.canonicity === "non-canon-reference" ? "Non-canon reference" : "Real person"}
                  </span>
                )}
                {selectedPage.role && (
                  <span className="text-xs px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                    {ROLE_LABELS[selectedPage.role]}
                  </span>
                )}
                {selectedPage.subtype && (
                  <span className="text-xs px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                    {subgroupLabelFor(selectedPage.type, selectedPage.subtype)}
                  </span>
                )}
                <div className="flex-1" />
                <button
                  onClick={doTidy}
                  disabled={tidying}
                  title="Rewrite this article as coherent prose without adding new information"
                  className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-50"
                >
                  {tidying ? "Tidying…" : "🧹 Tidy"}
                </button>
                <button onClick={() => onEnterFocusedChat(selectedPage)} className="text-xs text-zinc-500 hover:text-blue-500">
                  💬 Chat about this
                </button>
                <button onClick={() => setEditing(true)} className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
                  ✎ Edit
                </button>
              </div>
              <h1 className="text-2xl font-semibold mb-1">{selectedPage.title}</h1>
              {selectedPage.projects.length > 0 && <div className="text-sm text-zinc-500 mb-3">{selectedPage.projects.join(" · ")}</div>}
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <TagList tags={selectedPage.tags} />
              </div>
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                {selectedPage.status !== "confirmed" ? (
                  <button
                    onClick={() => setStatus("confirmed")}
                    disabled={statusBusy}
                    className="text-xs rounded bg-emerald-600 text-white px-2 py-0.5 disabled:opacity-50"
                  >
                    {statusBusy ? "Working…" : "Mark confirmed"}
                  </button>
                ) : (
                  <button
                    onClick={() => setStatus("unverified")}
                    disabled={statusBusy}
                    className="text-xs rounded border border-zinc-300 dark:border-zinc-700 px-2 py-0.5 disabled:opacity-50"
                  >
                    {statusBusy ? "Working…" : "Unconfirm"}
                  </button>
                )}

                {mergeCandidates.length > 0 && (
                  <div className="flex items-center gap-1 ml-auto">
                    <select value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)} className={`text-xs ${SELECT_CLASS}`}>
                      <option value="">Merge into…</option>
                      {mergeCandidates.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => setPreviewingMerge(true)}
                      disabled={!mergeTarget}
                      title="Compose and preview the merged article before anything is written"
                      className="text-xs rounded border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 px-2 py-0.5 disabled:opacity-50 hover:bg-red-50 dark:hover:bg-red-950"
                    >
                      Preview merge…
                    </button>
                  </div>
                )}
              </div>
              <article className="prose dark:prose-invert max-w-none [&_details>summary::-webkit-details-marker]:hidden">
                <SectionedArticle content={stripLeadingTitle(selectedPage.content, selectedPage.title)} />
              </article>
              <LinkedEntries links={selectedPage.links ?? []} allPages={pages} onSelect={setSelectedPage} />
              <ChangelogPanel entries={selectedPage.changelog ?? []} />
            </div>
          )
        ) : (
          <p className="text-sm text-zinc-500">Select an entry from the left to view it.</p>
        )}
      </main>

      {previewingMerge && selectedPage && mergeTargetPage && (
        <MergePreviewModal
          source={selectedPage}
          target={mergeTargetPage}
          onCancel={() => setPreviewingMerge(false)}
          onDone={async () => {
            setPreviewingMerge(false);
            setSelectedPage(null);
            setMergeTarget("");
            await onRefresh();
          }}
        />
      )}
    </>
  );
}
