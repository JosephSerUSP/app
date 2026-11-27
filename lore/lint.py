"""Lint the SecondBrain wiki pages (read-only). Run before committing page edits.

Usage (repo root): python -X utf8 -B lore/lint.py [--quiet] [files...]

ERRORS (exit 1) break the app or the index:
  unparseable YAML, missing id/type/title, duplicate id, wrong field types,
  status/canonicity/role outside the app's enums (app/src/lib/pages.ts).
WARNINGS (exit 0) are ontology debt from the 2026-11-27 audit
(docs/audit/2026-11-27-architecture-ontology.md): unresolved or ambiguous link
targets, alias collisions, filename/title drift, project names with no project
page, missing changelog. Agents must not add new errors; reducing warnings is
welcome. With file arguments, only those pages are reported (the whole wiki
is still loaded so links resolve).
"""
import collections, glob, os, re, sys
import yaml

ENUMS = {
    "status": {"unverified", "flagged", "confirmed"},
    "canonicity": {"own-work", "inspiration", "non-canon-reference"},
    "role": {"protagonist", "major", "minor", "npc", None},
}
LISTS = ("aliases", "projects", "tags", "links", "sources", "changelog")


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", str(s).lower()).strip("-")


def load(root="pages"):
    pages, errors = [], []
    for f in sorted(glob.glob(os.path.join(root, "*.md"))):
        name = os.path.basename(f)
        try:
            text = open(f, encoding="utf-8").read()
            if not text.startswith("---"):
                raise ValueError("no frontmatter")
            _, fm, body = text.split("---", 2)
            d = yaml.safe_load(fm) or {}
        except Exception as e:
            errors.append((name, f"unparseable: {e}"))
            continue
        d["_file"], d["_body"] = name, body
        pages.append(d)
    return pages, errors


def main(argv):
    quiet = "--quiet" in argv
    only = {os.path.basename(a) for a in argv if a.endswith(".md")}
    pages, errors = load()
    warnings = []
    ids = collections.Counter(p.get("id") for p in pages)
    names = collections.defaultdict(set)
    for p in pages:
        for n in [p.get("title")] + list(p.get("aliases") or []):
            if n:
                names[str(n).lower().strip()].add(p["_file"])
    titles = collections.defaultdict(set)
    for p in pages:
        if p.get("title"):
            titles[str(p["title"]).lower().strip()].add(p["_file"])
    project_titles = {str(p.get("title")).lower() for p in pages if p.get("type") == "project"}
    project_titles |= {str(a).lower() for p in pages if p.get("type") == "project" for a in p.get("aliases") or []}

    for p in pages:
        f = p["_file"]
        for k in ("id", "type", "title"):
            if not p.get(k):
                errors.append((f, f"missing {k}"))
        if p.get("id") and ids[p["id"]] > 1:
            errors.append((f, f"duplicate id {p['id']}"))
        for k in LISTS:
            if k in p and p[k] is not None and not isinstance(p[k], list):
                errors.append((f, f"{k} must be a list"))
        for k, allowed in ENUMS.items():
            if k in p and p[k] not in allowed:
                errors.append((f, f"{k}={p[k]!r} not in {sorted(x for x in allowed if x)}"))
        if "confidence" in p and not isinstance(p["confidence"], (int, float)):
            errors.append((f, "confidence must be a number"))
        for l in p.get("links") or []:
            if not isinstance(l, dict) or "target" not in l or "relation" not in l:
                errors.append((f, f"bad link {l!r}"))
                continue
            hits = names.get(str(l["target"]).lower().strip(), set())
            if not hits:
                warnings.append((f, f"unresolved link -> {l['target']}"))
            exact = {h for h in hits if h in titles.get(str(l["target"]).lower().strip(), set())}
            if len(exact) == 1:
                continue  # same rule as app/src/lib/reindex.ts: a unique exact title wins
            if len(hits) > 1:
                warnings.append((f, f"ambiguous link -> {l['target']} {sorted(hits)}"))
        if p.get("type") and p.get("title") and f != f"{slug(p['type'])}--{slug(p['title'])}.md":
            warnings.append((f, f"filename/title drift (title {p['title']!r})"))
        for pr in p.get("projects") or []:
            if str(pr).lower() not in project_titles:
                warnings.append((f, f"project {pr!r} has no project page"))
        if not p.get("changelog"):
            warnings.append((f, "no changelog"))
    for n, files in names.items():
        if len(files) > 1:
            for f in sorted(files):
                warnings.append((f, f"name {n!r} shared by {len(files)} pages"))

    if only:
        errors = [e for e in errors if e[0] in only]
        warnings = [w for w in warnings if w[0] in only]
    for f, m in errors:
        print(f"ERROR {f}: {m}")
    if not quiet:
        for f, m in warnings:
            print(f"warn  {f}: {m}")
    print(f"{len(pages)} pages, {len(errors)} errors, {len(warnings)} warnings")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
