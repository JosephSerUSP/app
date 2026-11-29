"""Image manifest for the SecondBrain wiki (docs/goals/2026-11-28-wiki-images.md).

Usage (repo root):
  python -X utf8 -B lore/media.py add --page character--seraphine --src "<abs path>" \
      --kind art --caption "..." --origin "<catalog link file or command>" [--project P] [--status linked]
  python -X utf8 -B lore/media.py check     # exit 1 on any failure
  python -X utf8 -B lore/media.py stats

lore/media.jsonl is the manifest: one row per image. Its fields are id (sha1 of the
normalised src, first 10 characters), page, kind, src, origin, caption, project and
status (linked | rejected | needs-review). Images are never committed. Pages
reference them as ![caption](/api/media/<id>) inside a `## Gallery` section, and
app/src/app/api/media/[id]/route.ts serves only manifest rows whose src sits under
ALLOWED_ROOTS (keep both lists identical).

check verifies:
  every row: required fields, valid kind and status, src exists, src under an allowed root,
             page file exists, and no row on a real-person page;
  every page: each /api/media/<id> it references is in the manifest with status linked
              and that row's page is this page; at most MAX_PER_PAGE images per page;
  git: no image binaries tracked or staged.
"""
import collections, glob, hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(ROOT, "lore", "media.jsonl")
ALLOWED_ROOTS = [
    os.path.join(ROOT, "media"),
    "G:/Meu Drive/SeraphCircle - RPG Maker",
    "G:/Meu Drive/Catalog",
    "V:/Projects/games",
    "V:/Projects/testbeds",
    "V:/Projects/assets",
    "D:/Antigravity",
]
KINDS = {"art", "map-render", "title", "ui", "screenshot"}
STATUSES = {"linked", "rejected", "needs-review"}
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"}
MAX_PER_PAGE = 16
REF = re.compile(r"/api/media/([0-9a-f]{10})")


def norm(p):
    return os.path.normcase(os.path.normpath(os.path.abspath(p)))


def under_allowed(src):
    s = norm(src)
    return any(s == norm(r) or s.startswith(norm(r) + os.sep) for r in ALLOWED_ROOTS)


def mid(src):
    return hashlib.sha1(norm(src).encode()).hexdigest()[:10]


def load():
    if not os.path.exists(MANIFEST):
        return []
    return [json.loads(l) for l in open(MANIFEST, encoding="utf-8") if l.strip()]


def save(rows):
    rows.sort(key=lambda r: (r["page"], r["kind"], r["src"]))
    with open(MANIFEST, "w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")


def arg(a, k, default=None):
    return a[a.index(k) + 1] if k in a else default


def cmd_add(a):
    src, page = os.path.abspath(arg(a, "--src")), arg(a, "--page")
    row = {"id": mid(src), "page": page, "kind": arg(a, "--kind", "art"), "src": src.replace("\\", "/"),
           "origin": arg(a, "--origin", ""), "caption": arg(a, "--caption", ""),
           "project": arg(a, "--project"), "status": arg(a, "--status", "linked")}
    rows = [r for r in load() if r["id"] != row["id"]]
    rows.append(row)
    save(rows)
    print(f"{row['id']}  ![{row['caption']}](/api/media/{row['id']})")


def cmd_check():
    errors, rows = [], load()
    by_id = {}
    for r in rows:
        tag = f"{r.get('id')} ({r.get('page')})"
        for k in ("id", "page", "kind", "src", "origin", "caption", "status"):
            if not r.get(k) and k != "origin":
                errors.append(f"{tag}: missing {k}")
        if r.get("id") in by_id:
            errors.append(f"{tag}: duplicate id")
        by_id[r.get("id")] = r
        if r.get("kind") not in KINDS:
            errors.append(f"{tag}: kind {r.get('kind')!r}")
        if r.get("status") not in STATUSES:
            errors.append(f"{tag}: status {r.get('status')!r}")
        src = r.get("src", "")
        if r.get("id") and src and r["id"] != mid(src):
            errors.append(f"{tag}: id does not match src")
        if not os.path.isfile(src):
            errors.append(f"{tag}: src missing: {src}")
        elif os.path.splitext(src)[1].lower() not in IMAGE_EXT:
            errors.append(f"{tag}: not a servable image type: {src}")
        if not under_allowed(src):
            errors.append(f"{tag}: src outside allowed roots: {src}")
        if not os.path.isfile(os.path.join(ROOT, "pages", f"{r.get('page')}.md")):
            errors.append(f"{tag}: page does not exist")
        if str(r.get("page", "")).startswith("real-person--"):
            errors.append(f"{tag}: images are not allowed on real-person pages")
    for f in glob.glob(os.path.join(ROOT, "pages", "*.md")):
        page = os.path.basename(f)[:-3]
        refs = REF.findall(open(f, encoding="utf-8").read())
        if page.startswith("real-person--") and refs:
            errors.append(f"{page}: has images")
        if len(refs) > MAX_PER_PAGE:
            errors.append(f"{page}: {len(refs)} images (max {MAX_PER_PAGE})")
        for i in refs:
            r = by_id.get(i)
            if not r:
                errors.append(f"{page}: references {i}, which is not in the manifest")
            elif r["status"] != "linked":
                errors.append(f"{page}: references {i} with status {r['status']}")
            elif r["page"] != page:
                errors.append(f"{page}: references {i}, which belongs to {r['page']}")
    try:
        tracked = subprocess.run(["git", "-C", ROOT, "ls-files", "--cached"], capture_output=True, text=True, encoding="utf-8").stdout.splitlines()
        bins = [t for t in tracked if os.path.splitext(t)[1].lower() in IMAGE_EXT and not t.startswith(("app/public/", "app/src/"))]
        for t in bins:
            errors.append(f"git: image binary tracked: {t}")
    except FileNotFoundError:
        pass
    for e in errors:
        print("ERROR", e)
    print(f"{len(rows)} manifest rows, {len(errors)} errors")
    return 1 if errors else 0


def cmd_stats():
    rows = load()
    print(collections.Counter((r["kind"], r["status"]) for r in rows))
    print(f"{len({r['page'] for r in rows if r['status'] == 'linked'})} pages with linked images")


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    if a[0] == "add":
        cmd_add(a)
    elif a[0] == "check":
        sys.exit(cmd_check())
    elif a[0] == "stats":
        cmd_stats()
    else:
        sys.exit(__doc__)
