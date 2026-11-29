"""Phase 4 of docs/goals/2026-11-28-wiki-images.md: title screens for Jo's reconciled games.

Usage (repo root):
  python -X utf8 -B lore/media_titles.py           # dry run: print the classification table
  python -X utf8 -B lore/media_titles.py --apply   # write manifest rows and Gallery lines

For each reconciled game in lore/queue.jsonl that maps to an existing project page (PROJECT_PAGE),
the title folder is read (2000/2003 `Title/`, VX Ace `Graphics/Titles1|2/`, MV/MZ `img/titles1|2/`).
Each file is compared with the installed RTP of the same engine (Steam installs under RTP_ROOT):
  - no RTP file with the same stem            -> custom, eligible as the lead title (linked);
  - a same-stem RTP file has identical bytes  -> RTP default, never linked (skipped);
  - a same-stem RTP file has different bytes  -> overridden default, needs-review (not linked).
One lead title per page: the first custom file wins (names containing "title" first); others are
needs-review. Captions come from the game name and file name only. Pages get a `## Gallery` line
at the end, and a changelog entry in the frontmatter. Idempotent: existing ids are skipped.
"""
import glob, hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import media  # noqa: E402  (reuses the manifest helpers: load, save, mid, norm, under_allowed)

ROOT = media.ROOT
STEAM = "C:/Program Files (x86)/Steam/steamapps/common"
RTP_ROOT = {
    "2000": [f"{STEAM}/RPG Maker 2000/RTP/Title"],
    "2003": [f"{STEAM}/RPG Maker 2003/RTP/Title"],
    "ace": [f"{STEAM}/RPGVXAce/rtp/Graphics/Titles1", f"{STEAM}/RPGVXAce/rtp/Graphics/Titles2"],
    "mvmz": [f"{STEAM}/RPG Maker MV/dlc/BaseResource/img/titles1", f"{STEAM}/RPG Maker MV/NewData/img/titles1",
             f"{STEAM}/RPG Maker MV/NewData/img/titles2", f"{STEAM}/RPG Maker MZ/newdata/img/titles1",
             f"{STEAM}/RPG Maker MZ/newdata/img/titles2",
             f"{STEAM}/RPG Maker MZ/dlc/MV Trinity Resource Pack/titles1",
             f"{STEAM}/RPG Maker MZ/dlc/MV Trinity Resource Pack/titles2"],
}
# queue project name -> existing project page (never create pages)
PROJECT_PAGE = {
    "Antiqua2003": ("project--antiqua-2003", "Antiqua2003"),
    "Love": ("project--love", "Love"),
    "PrincessKing": ("project--princess-the-king", "PrincessKing"),
    "ProjectROSE": ("project--project-rose", "ProjectROSE"),
    "Provolone2k3 UnDyn": ("project--provolone", "Provolone"),
    "Ruins of Provolone": ("project--ruins-of-provolone", "Ruins of Provolone"),
    "EasyRPG RTP": ("project--easyrpg-rtp-jo-s-work", "EasyRPG RTP"),
    "Mystic Sunrise": ("project--mystic-sunrise", "Mystic Sunrise"),
    "Rubi": ("project--rubi", "Rubi"),
    "The RTP Legend": ("project--the-rtp-legend", "The RTP Legend"),
    "Owl's Nest v.0.1.6": ("project--owls-nest", "Owl's Nest"),
    "Resonate 0.9.1.1": ("project--resonate", "Resonate"),
    "Records in Blue - Ace": ("project--records-in-blue", "Records in Blue"),
    "FINAL FANTASY 1": ("project--final-fantasy-1-jo-s-retelling", "FINAL FANTASY 1"),
    "Bara Odyssey": ("project--bara-odyssey", "Bara Odyssey"),
    "Dark Dungeon": ("project--dark-dungeon", "Dark Dungeon"),
    "Diabolica": ("project--diabolica", "Diabolica"),
    "Fantastic Monster Slayer Alyssa": ("project--fantastic-monster-slayer-alyssa", "Fantastic Monster Slayer Alyssa"),
    "Fantastic Odyssey": ("project--fantastic-odyssey", "Fantastic Odyssey"),
    "MZ3D 1.0": ("project--mz3d-1-0", "MZ3D 1.0"),
    "MEMORIA": ("project--memoria", "MEMORIA"),
    "MEMORIA_Gacha": ("project--memoria-gacha", "MEMORIA Gacha"),
    "CungeonDrawler": ("project--cungeondrawler", "CungeonDrawler"),
    "CRAZEGAME": ("project--crazegame", "CRAZEGAME"),
    "Emde Tritia": ("project--emde-tritia", "Emde Tritia"),
    "NES Game": ("project--nes-game", "NES Game"),
    "NIS Ameraph Circle": ("project--nis-ameraph-circle", "NIS Ameraph Circle"),
    "Odd Roguelike": ("project--odd-roguelike", "Odd Roguelike"),
    "craze 2025": ("project--craze-2025", "craze 2025"),
    "Mothersea": ("project--mothersea", "Mothersea"),
    "RPG MAKER GACHA": ("project--rpg-maker-gacha", "RPG MAKER GACHA"),
    "provolone-ninth-intermission": ("project--provolone-ninth-intermission", "Provolone: The Ninth Intermission"),
    "scenemap-rooms": ("project--scenemap-rooms", "SceneMap Rooms"),
    "MV3D-master": ("project--breath-of-fire-jo-s-mv3d-fan-game", "MV3D"),
    "ProjectTABUA": ("project--projecttabua", "ProjectTABUA"),
    "Donjon Fantastic": ("project--donjon-fantastic", "Donjon Fantastic"),
}
# joint or inherited work: every candidate stays needs-review
FORCE_REVIEW = {"mystic bell saga drustan geterix", "The RTP Legend"}
# third-party engine art (Luna Engine, VX Ace titre01): never linked as Jo's own title
THIRD_PARTY_STEMS = {"title_luna", "titre01_vxa"}
UNVERIFIED_STEMS = {"town"}  # MZ Town.png: identical bytes in Odd Roguelike and CRAZEGAME, origin unknown
IMG = (".png", ".bmp", ".jpg")
CHANGELOG_NOTE = "Added title screen and gallery line from the Phase 4 title pass (lore/media_titles.py)."


def engine_of(path):
    p = path.replace("\\", "/")
    if "/2000/" in p:
        return "2000"
    if "/2003/" in p:
        return "2003"
    if "/Ace/" in p:
        return "ace"
    return "mvmz"


def title_dirs(game, engine):
    if engine in ("2000", "2003"):
        return ["Title"]
    if engine == "ace":
        return ["Graphics/Titles1", "Graphics/Titles2"]
    return ["img/titles1", "img/titles2"]


def rtp_index(engine):
    idx = {}
    for d in RTP_ROOT[engine]:
        for f in glob.glob(os.path.join(d, "*")):
            if f.lower().endswith(IMG):
                idx.setdefault(os.path.splitext(os.path.basename(f))[0].lower(), []).append(f)
    return idx


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def candidates(game_dir, engine):
    out = []
    for d in title_dirs(game_dir, engine):
        q = os.path.join(game_dir, *d.split("/"))
        if os.path.isdir(q):
            for f in sorted(os.listdir(q)):
                if f.lower().endswith(IMG) and not f.startswith("_"):
                    out.append(os.path.join(q, f))
    return out


def classify(path, idx):
    stem = os.path.splitext(os.path.basename(path))[0].lower()
    refs = idx.get(stem, [])
    if not refs:
        return "custom"
    mine = sha(path)
    if any(sha(r) == mine for r in refs):
        return "rtp-default"
    return "override"


def short_src(src):
    s = src.replace("\\", "/")
    for marker in ("SeraphCircle - RPG Maker/", "Projects/"):
        if marker in s:
            return s.split(marker, 1)[1]
    return s


def plan():
    rows = [json.loads(l) for l in open(os.path.join(ROOT, "lore", "queue.jsonl"), encoding="utf-8") if l.strip()]
    seen_pages, out = set(), []
    for r in rows:
        if r.get("status") != "reconciled" or r.get("ext") != "game" or r.get("project") not in PROJECT_PAGE:
            continue
        page, label = PROJECT_PAGE[r["project"]]
        if not os.path.isdir(r["path"]) or not os.path.isfile(os.path.join(ROOT, "pages", page + ".md")):
            continue
        engine = engine_of(r["path"])
        idx = rtp_index(engine)
        force = r["project"] in FORCE_REVIEW
        lead_taken = page in seen_pages
        cands = candidates(r["path"], engine)
        cands.sort(key=lambda p: ("title" not in os.path.basename(p).lower(), p))
        for p in cands:
            verdict = classify(p, idx)
            stem = os.path.splitext(os.path.basename(p))[0].lower()
            if stem in THIRD_PARTY_STEMS:
                verdict = "third-party"
            elif stem in UNVERIFIED_STEMS:
                verdict = "unverified"  # byte-identical in two games; not found in the checked RTP folders
            status = "linked" if verdict == "custom" and not force and not lead_taken else "needs-review"
            if verdict == "rtp-default":
                status = None
            if status == "linked":
                lead_taken = True
            if status:
                out.append({"page": page, "label": label, "file": p, "verdict": verdict, "status": status,
                            "origin": f"lore/queue.jsonl game row: {r['path']}", "project": label})
        if cands:
            seen_pages.add(page)
    return out


def apply(items):
    rows = media.load()
    have = {r["id"] for r in rows}
    by_page = {}
    for it in items:
        src = os.path.abspath(it["file"]).replace("\\", "/")
        rid = media.mid(src)
        caption = f"Title screen, {it['label']}"
        row = {"id": rid, "page": it["page"], "kind": "title", "src": src, "origin": it["origin"],
               "caption": caption, "project": it["project"], "status": it["status"]}
        if rid not in have:
            rows.append(row)
            have.add(rid)
        if it["status"] == "linked":
            by_page.setdefault(it["page"], []).append((caption, rid, short_src(src)))
    media.save(rows)
    for page, entries in by_page.items():
        edit_page(page, entries)
    return by_page


def edit_page(page, entries):
    path = os.path.join(ROOT, "pages", page + ".md")
    raw = open(path, "rb").read().decode("utf-8")
    t = raw.replace("\r\n", "\n")
    if "## Gallery" in t:
        raise SystemExit(f"{page}: already has a Gallery section; edit by hand")
    lines = "".join(f"\n![{c}](/api/media/{i})\n*source: {s}*\n" for c, i, s in entries)
    t = t.rstrip("\n") + "\n\n## Gallery\n" + lines
    if "\ncreatedAt:" in t:
        # match the indentation of the page's last changelog entry (pages differ: "- date" or "  - date")
        head = t[:t.index("\ncreatedAt:")]
        ind = (re.findall(r"(?m)^( *)- date:", head) or [""])[-1]
        entry = f"{ind}- date: '2026-11-29'\n{ind}  source: lore/media.jsonl\n{ind}  note: {CHANGELOG_NOTE}\n"
        t = t.replace("\ncreatedAt:", "\n" + entry + "createdAt:", 1)
    else:
        print(f"WARNING {page}: no createdAt line, changelog entry not written")
    open(path, "wb").write(t.replace("\n", "\r\n").encode("utf-8"))


if __name__ == "__main__":
    items = plan()
    for it in items:
        print(f"{it['status']:12} {it['verdict']:12} {it['page']:44} {short_src(it['file'])}")
    if "--apply" in sys.argv:
        done = apply(items)
        print(f"applied: {sum(len(v) for v in done.values())} linked titles on {len(done)} pages")
