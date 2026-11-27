"""Dump an RPG Maker game's lore-bearing data to plain text for harvesting.

Usage (repo root): python -X utf8 -B lore/extract_game.py <game folder> [out.txt]
Default output: lore/cache/games/<folder name>.txt (gitignored; regenerate any time).

MZ/MV (data/*.json): actors (name, nickname, profile, note), classes, skills, items,
weapons, armors, enemies, states, troops, MapInfos names, System (title, terms), and
every text command in maps, common events and troop pages: Show Text (401) with the
speaker from the preceding 101, choices (102), scrolling text (405) and comments
(108/408). Each line is prefixed with its location, e.g. [Map012 "Inn" ev5 p0], so
claims can cite `<game>/data/Map012.json#ev5`.

RPG Maker 2003/2000 (RPG_RT.ldb + Map*.lmu): binary LCF. Needs EasyRPG `lcf2xml`
(liblcf tools) on PATH. If it is present, the .ldb/.lmu files are converted to XML
in the cache and their strings are dumped the same way. If not, the script exits 3
and the queue row should be set `blocked --note "needs lcf2xml"`.
VX Ace/XP (.rvdata2/.rxdata, Ruby Marshal): not supported yet (exit 4).
"""
import json, os, re, shutil, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
CACHE = HERE / "cache" / "games"


def load(p):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8-sig"))
    except Exception:
        return None


def clean(s):
    return re.sub(r"\\[A-Za-z]+\[[^\]]*\]|\\[{}!.|<>^$]", "", str(s)).strip()


def dump_commands(cmds, where, out):
    speaker = ""
    for c in cmds or []:
        code, params = c.get("code"), c.get("parameters") or []
        if code == 101:
            speaker = clean(params[4]) if len(params) > 4 and params[4] else ""
        elif code == 401 and params:
            out.append(f"{where} {speaker + ': ' if speaker else ''}{clean(params[0])}")
        elif code == 102 and params:
            out.append(f"{where} [choice] " + " | ".join(clean(x) for x in params[0]))
        elif code == 405 and params:
            out.append(f"{where} [scroll] {clean(params[0])}")
        elif code in (108, 408) and params:
            out.append(f"{where} [comment] {clean(params[0])}")
        elif code == 0:
            speaker = ""


def extract_json(game: Path, out: list):
    d = game / "data"
    for name, fields in [("Actors", ["name", "nickname", "profile", "note"]), ("Classes", ["name", "note"]),
                         ("Skills", ["name", "description", "message1", "note"]), ("Items", ["name", "description", "note"]),
                         ("Weapons", ["name", "description", "note"]), ("Armors", ["name", "description", "note"]),
                         ("Enemies", ["name", "note"]), ("States", ["name", "message1", "note"])]:
        rows = load(d / f"{name}.json") or []
        out.append(f"## {name}")
        for r in rows:
            if r and r.get("name"):
                bits = [f"{k}={clean(r[k])}" for k in fields if r.get(k)]
                out.append(f"[{name} {r.get('id')}] " + "; ".join(bits))
    sysd = load(d / "System.json") or {}
    out.append(f"## System\n[System] title={sysd.get('gameTitle', '')}")
    infos = {m["id"]: m.get("name", "") for m in (load(d / "MapInfos.json") or []) if m}
    out.append("## Maps\n" + "\n".join(f"[MapInfos {i}] {n}" for i, n in infos.items()))
    out.append("## Dialog")
    for ce in load(d / "CommonEvents.json") or []:
        if ce:
            dump_commands(ce.get("list"), f'[CE{ce["id"]} "{ce.get("name", "")}"]', out)
    for tr in load(d / "Troops.json") or []:
        if tr:
            for pi, pg in enumerate(tr.get("pages") or []):
                dump_commands(pg.get("list"), f'[Troop{tr["id"]} "{tr.get("name", "")}" p{pi}]', out)
    for mp in sorted(d.glob("Map[0-9]*.json")):
        m = load(mp) or {}
        mid = int(mp.stem[3:])
        for ev in m.get("events") or []:
            if ev:
                for pi, pg in enumerate(ev.get("pages") or []):
                    dump_commands(pg.get("list"), f'[{mp.stem} "{infos.get(mid, "")}" ev{ev["id"]} {ev.get("name", "")} p{pi}]', out)


def extract_lcf(game: Path, out: list):
    tool = shutil.which("lcf2xml")
    if not tool:
        sys.exit(3)
    xml_dir = CACHE / (game.name + ".xml")
    xml_dir.mkdir(parents=True, exist_ok=True)
    files = [game / "RPG_RT.ldb", game / "RPG_RT.lmt"] + sorted(game.glob("Map*.lmu"))
    for f in files:
        if f.exists():
            subprocess.run([tool, str(f)], cwd=xml_dir, capture_output=True)
    for x in sorted(xml_dir.glob("*.*")):
        text = x.read_text(encoding="utf-8", errors="replace")
        for tag in ("name", "title", "description", "string"):
            for v in re.findall(rf"<{tag}>([^<]+)</{tag}>", text):
                if v.strip():
                    out.append(f"[{x.stem} {tag}] {v.strip()}")


def main(argv):
    if not argv:
        sys.exit(__doc__)
    game = Path(argv[0])
    out = [f"# {game.name}  ({game.as_posix()})"]
    if (game / "data" / "System.json").exists():
        extract_json(game, out)
    elif (game / "RPG_RT.ldb").exists():
        extract_lcf(game, out)
    else:
        sys.exit(4)
    dest = Path(argv[1]) if len(argv) > 1 else CACHE / f"{game.name}.txt"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{dest} ({len(out)} lines)")


if __name__ == "__main__":
    main(sys.argv[1:])
