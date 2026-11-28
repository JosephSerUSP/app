"""Lore reconciliation work queue for the SecondBrain wiki.

Tracks every source file that may say something about Jo's characters, places,
projects and ideas, and whether its claims have been harvested into the wiki.
The queue is lore/queue.jsonl (one JSON object per source, committed to git).

Usage (from the repo root):
    python -X utf8 lore/queue.py scan              # add new sources, re-open changed ones
    python -X utf8 lore/queue.py next [N] [--root R] [--project P]
    python -X utf8 lore/queue.py set ID STATUS [--note TEXT]
    python -X utf8 lore/queue.py add-external NAME REF --authority 2 [--project P]
    python -X utf8 lore/queue.py stats

Statuses: pending -> harvested (claims written to lore/claims/<id>.jsonl)
-> reconciled (claims merged into pages/). Also: skipped (no lore), blocked
(needs Jo or a connector). A source whose content hash changes after harvest
goes back to pending. Roots and rules live in lore/roots.json.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOTS = HERE / "roots.json"
QUEUE = HERE / "queue.jsonl"
STATUSES = {"pending", "harvested", "reconciled", "skipped", "blocked"}


def load_queue() -> dict[str, dict]:
    if not QUEUE.exists():
        return {}
    items = {}
    for line in QUEUE.read_text(encoding="utf-8").splitlines():
        if line.strip():
            row = json.loads(line)
            items[row["id"]] = row
    return items


def save_queue(items: dict[str, dict]) -> None:
    rows = sorted(items.values(), key=lambda r: (r["authority"], r["root"], r["path"]))
    tmp = QUEUE.with_suffix(".tmp")
    tmp.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows), encoding="utf-8")
    tmp.replace(QUEUE)


def file_hash(p: Path, size: int) -> str:
    """Content hash; Drive-native pointers (.gdoc) can't be read from the
    mounted drive, so they hash size+mtime (Drive bumps mtime on edit)."""
    h = hashlib.sha1()
    if p.suffix.lower() in (".gdoc", ".gsheet"):
        st = p.stat()
        h.update(f"{size}:{int(st.st_mtime)}".encode())
    else:
        with p.open("rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
    return h.hexdigest()[:16]


def walk(root: dict, cfg: dict):
    base = Path(root["path"])
    if not base.exists():
        print(f"  ! root missing: {base}", file=sys.stderr)
        return
    exts = set(cfg["extensions"])
    skip = set(cfg["skip_dirs"])
    depth = root.get("depth")
    inc = re.compile(root["include_regex"]) if root.get("include_regex") else None
    exc = re.compile(cfg["exclude_regex"]) if cfg.get("exclude_regex") else None
    base_parts = len(base.parts)
    for dirpath, dirnames, filenames in os.walk(base):
        d = Path(dirpath)
        level = len(d.parts) - base_parts
        dirnames[:] = [n for n in dirnames if n not in skip and not n.startswith(".")]
        if depth is not None and level >= depth:
            dirnames[:] = []
        for fn in filenames:
            p = d / fn
            if p.suffix.lower() not in exts:
                continue
            if inc and not inc.search(p.as_posix()):
                continue
            if exc and exc.search(p.as_posix()):
                continue
            yield p


def project_for(root: dict, p: Path) -> str | None:
    if root.get("project"):
        return root["project"]
    rel = p.relative_to(root["path"]).parts
    if root["name"] == "secondbrain-raw":
        m = re.match(r"PROJECT - (.+?)(?: \(AI Reorgani[sz]ed\))?\.\w+$", p.name)
        return m.group(1) if m else None
    if root["name"] == "rpgmaker-idea-folders" and len(rel) >= 2:
        return rel[1]
    if root["name"] in ("games-v", "scenarios-v") and rel:
        return rel[0]
    if root["name"] == "ideas" and len(rel) >= 2 and rel[0] not in ("txt", "Canon"):
        return rel[0]
    return None


def cmd_scan() -> None:
    cfg = json.loads(ROOTS.read_text(encoding="utf-8"))
    derived = re.compile(cfg["derived_pattern"])
    items = load_queue()
    seen, added, reopened = set(), 0, 0
    for root in cfg["roots"]:
        n = 0
        for p in walk(root, cfg):
            st = p.stat()
            if st.st_size == 0 or st.st_size > cfg["max_bytes"]:
                continue
            path = p.as_posix()
            iid = hashlib.sha1(path.lower().encode()).hexdigest()[:10]
            seen.add(iid)
            h = file_hash(p, st.st_size)
            auth = 3 if derived.search(p.name) else root["authority"]
            row = items.get(iid)
            if row is None:
                items[iid] = {
                    "id": iid, "path": path, "root": root["name"], "authority": auth,
                    "project": project_for(root, p), "ext": p.suffix.lower(), "bytes": st.st_size,
                    "mtime": time.strftime("%Y-%m-%d", time.localtime(st.st_mtime)),
                    "hash": h, "status": "pending", "harvested_hash": None, "note": "",
                }
                added += 1
            else:
                row.update(bytes=st.st_size, hash=h,
                           mtime=time.strftime("%Y-%m-%d", time.localtime(st.st_mtime)))
                if row["status"] in ("harvested", "reconciled") and row["harvested_hash"] != h:
                    row["status"] = "pending"
                    row["note"] = "source changed since harvest"
                    reopened += 1
            n += 1
        print(f"  {root['name']}: {n} files")
    gr = cfg.get("game_roots")
    if gr:
        skip_g = re.compile(gr["skip_regex"])
        ng = 0
        for base in gr["paths"]:
            b = Path(base)
            if not b.exists():
                print(f"  ! game root missing: {b}", file=sys.stderr)
                continue
            for dirpath, dirnames, _ in os.walk(b):
                d = Path(dirpath)
                if len(d.parts) - len(b.parts) >= gr["depth"] or skip_g.search(d.as_posix()):
                    dirnames[:] = []
                    if skip_g.search(d.as_posix()):
                        continue
                dirnames[:] = [n for n in dirnames if n not in ("node_modules", ".git", "img", "audio", "js", "movies", "effects", "fonts")]
                marker = next((m for m in gr["markers"] if (d / m).exists()), None)
                if not marker:
                    continue
                dirnames[:] = []
                if marker == "data/System.json":
                    files = sorted((d / "data").glob("*.json"))
                elif marker == "RPG_RT.ldb":
                    files = [d / "RPG_RT.ldb"] + sorted(d.glob("Map*.lmu"))
                else:
                    files = [f for f in (sorted((d / "Data").glob("*")) if (d / "Data").is_dir() else []) if f.is_file()] or [d / marker]
                h = hashlib.sha1("".join(f"{f.name}:{f.stat().st_size}:{int(f.stat().st_mtime)}" for f in files).encode()).hexdigest()[:16]
                path = d.as_posix()
                iid = hashlib.sha1(("game:" + path.lower()).encode()).hexdigest()[:10]
                seen.add(iid)
                engine = {"RPG_RT.ldb": "rm2003", "data/System.json": "mz/mv", "Game.rvproj2": "vxace", "Game.rvproj": "vx", "Game.rxproj": "xp"}.get(marker, "other:" + marker.split("/")[0])
                row = items.get(iid)
                if row is None:
                    items[iid] = {"id": iid, "path": path, "root": "games", "authority": 1, "project": d.name,
                                  "ext": "game", "engine": engine, "bytes": sum(f.stat().st_size for f in files),
                                  "mtime": time.strftime("%Y-%m-%d", time.localtime(max(f.stat().st_mtime for f in files))),
                                  "hash": h, "status": "pending", "harvested_hash": None, "note": ""}
                    added += 1
                elif row["hash"] != h:
                    row["hash"] = h
                    if row["status"] in ("harvested", "reconciled"):
                        row["status"], row["note"] = "pending", "game data changed since harvest"
                        reopened += 1
                ng += 1
        # Identical game data in two folders: keep the shortest path, skip the rest.
        groups = {}
        for r in items.values():
            if r["ext"] == "game" and r["id"] in seen:
                groups.setdefault(r["hash"], []).append(r)
        dups = 0
        for rows in groups.values():
            rows.sort(key=lambda r: (len(r["path"]), r["path"]))
            for r in rows[1:]:
                if r["status"] == "pending":
                    r["status"], r["note"] = "skipped", f"identical game data to {rows[0]['path']}"
                    dups += 1
        print(f"  games: {ng} projects ({dups} duplicates skipped)")
    gone = [i for i, r in items.items() if not r["path"].startswith("external:") and i not in seen and r["status"] != "skipped"]
    for i in gone:
        items[i]["status"] = "skipped"
        items[i]["note"] = "source no longer on disk"
    save_queue(items)
    print(f"added {added}, reopened {reopened}, missing {len(gone)}, total {len(items)}")


def cmd_next(args: list[str]) -> None:
    n = int(args[0]) if args and args[0].isdigit() else 5
    root = args[args.index("--root") + 1] if "--root" in args else None
    proj = args[args.index("--project") + 1] if "--project" in args else None
    rows = [r for r in load_queue().values() if r["status"] == "pending"
            and (not root or r["root"] == root)
            and (not proj or (r["project"] or "").lower() == proj.lower())]
    rows.sort(key=lambda r: (r["authority"], r["bytes"]))
    for r in rows[:n]:
        print(json.dumps(r, ensure_ascii=False))
    print(f"# {len(rows)} pending match", file=sys.stderr)


def cmd_set(args: list[str]) -> None:
    iid, status = args[0], args[1]
    if status not in STATUSES:
        sys.exit(f"status must be one of {sorted(STATUSES)}")
    items = load_queue()
    row = items[iid]
    row["status"] = status
    if status in ("harvested", "reconciled") and not row["harvested_hash"]:
        row["harvested_hash"] = row["hash"]
    if "--note" in args:
        row["note"] = args[args.index("--note") + 1]
    save_queue(items)
    print(f"{iid} -> {status}")


def cmd_add_external(args: list[str]) -> None:
    name, ref = args[0], args[1]
    auth = int(args[args.index("--authority") + 1]) if "--authority" in args else 2
    proj = args[args.index("--project") + 1] if "--project" in args else None
    items = load_queue()
    iid = hashlib.sha1(ref.encode()).hexdigest()[:10]
    items.setdefault(iid, {"id": iid, "path": f"external:{ref}", "root": name, "authority": auth,
                           "project": proj, "ext": "external", "bytes": 0, "mtime": None,
                           "hash": None, "status": "pending", "harvested_hash": None, "note": ""})
    save_queue(items)
    print(iid)


def cmd_stats() -> None:
    from collections import Counter
    items = load_queue().values()
    by = Counter((r["root"], r["status"]) for r in items)
    roots = sorted({r for r, _ in by})
    print(f"{'root':24} " + " ".join(f"{s:>10}" for s in sorted(STATUSES)))
    for root in roots:
        print(f"{root:24} " + " ".join(f"{by[(root, s)]:>10}" for s in sorted(STATUSES)))


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    {"scan": lambda: cmd_scan(), "next": lambda: cmd_next(a[1:]), "set": lambda: cmd_set(a[1:]),
     "add-external": lambda: cmd_add_external(a[1:]), "stats": lambda: cmd_stats()}[a[0]]()
