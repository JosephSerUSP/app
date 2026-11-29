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
(liblcf tools): on PATH, or MSYS2's C:/msys64/ucrt64/bin/lcf2xml.exe (installed 2026-11-27). If it is present, the .ldb/.lmu files are converted to XML
in the cache and their strings are dumped the same way. If not, the script exits 3
and the queue row should be set `blocked --note "needs lcf2xml"`.
VX Ace/VX/XP (.rvdata2/.rvdata/.rxdata, Ruby Marshal): read with lore/rmarshal.py (no dependencies).
Unity, GB Studio, SRPG95 and Yodel: read source text via extract_other.py.
Other engines exit 4; read their text assets by hand.
"""
import json, os, re, shutil, subprocess, sys
from pathlib import Path

from rmarshal import decode_text
from extract_other import extract_other

HERE = Path(__file__).resolve().parent
CACHE = HERE / "cache" / "games"
# lcf2xml is installed from MSYS2 (pacman -S mingw-w64-ucrt-x86_64-liblcf), not on PATH.
LCF2XML_FALLBACKS = ["C:/msys64/ucrt64/bin/lcf2xml.exe", "C:/msys64/mingw64/bin/lcf2xml.exe"]


def load(p):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8-sig"))
    except Exception:
        return None


def clean(s):
    if isinstance(s, bytes):
        s = decode_text(s)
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


LCF_TEXT = {10110: "", 20110: "", 10140: "[choice] ", 20140: "[option] ", 12410: "[comment] ", 22410: "[comment] ", 3020: "[string] "}
LCF_DB = [("Actor", ["name", "title"]), ("Class", ["name"]), ("Skill", ["name", "description"]),
          ("Item", ["name", "description"]), ("Enemy", ["name"]), ("State", ["name"]), ("Troop", ["name"]),
          ("Switch", ["name"]), ("Variable", ["name"])]


def lcf_commands(parent, where, out):
    for c in parent.iter("EventCommand"):
        code = int(c.findtext("code") or 0)
        if code in LCF_TEXT:
            t = (c.findtext("string") or "").strip()
            if t:
                out.append(f"{where} {LCF_TEXT[code]}{t}")


def extract_lcf(game: Path, out: list):
    import xml.etree.ElementTree as ET
    tool = shutil.which("lcf2xml") or next((t for t in LCF2XML_FALLBACKS if Path(t).exists()), None)
    if not tool:
        sys.exit(3)
    xml_dir = CACHE / (game.name + ".xml")
    xml_dir.mkdir(parents=True, exist_ok=True)
    for f in [game / "RPG_RT.ldb", game / "RPG_RT.lmt"] + sorted(game.glob("Map*.lmu")):
        if f.exists():
            subprocess.run([tool, str(f)], cwd=xml_dir, capture_output=True)
    db = xml_dir / "RPG_RT.edb"
    if db.exists():
        root = ET.parse(db).getroot()
        for tag, fields in LCF_DB:
            out.append(f"## {tag}")
            for e in root.iter(tag):
                bits = [f"{k}={(e.findtext(k) or '').strip()}" for k in fields if (e.findtext(k) or "").strip()]
                if bits:
                    out.append(f"[{tag} {e.get('id')}] " + "; ".join(bits))
        out.append("## Dialog")
        for ce in root.iter("CommonEvent"):
            lcf_commands(ce, f'[CE{ce.get("id")} "{(ce.findtext("name") or "").strip()}"]', out)
        for tr in root.iter("Troop"):
            lcf_commands(tr, f'[Troop{tr.get("id")} "{(tr.findtext("name") or "").strip()}"]', out)
    names = {}
    tree = xml_dir / "RPG_RT.emt"
    if tree.exists():
        for mi in ET.parse(tree).getroot().iter("MapInfo"):
            names[int(mi.get("id"))] = (mi.findtext("name") or "").strip()
        out.append("## Maps")
        out.extend(f"[MapInfo {i}] {n}" for i, n in names.items())
    for m in sorted(xml_dir.glob("Map*.emu")):
        mid = int(re.sub(r"\D", "", m.stem) or 0)
        for ev in ET.parse(m).getroot().iter("Event"):
            for pg in ev.iter("EventPage"):
                lcf_commands(pg, f'[{m.stem} "{names.get(mid, "")}" ev{ev.get("id")} {(ev.findtext("name") or "").strip()} p{pg.get("id")}]', out)


def extract_ruby(game: Path, ext: str, out: list):
    """VX Ace (.rvdata2), VX (.rvdata), XP (.rxdata) via lore/rmarshal.py."""
    sys.path.insert(0, str(HERE))
    import rmarshal
    d = game / "Data"
    def rl(name):
        f = d / f"{name}{ext}"
        try:
            return rmarshal.load(f) if f.exists() else None
        except Exception as e:
            out.append(f"[error] {name}{ext}: {e}")
            return None
    for name, fields in [("Actors", ["name", "nickname", "description", "note"]), ("Classes", ["name", "note"]),
                         ("Skills", ["name", "description", "note"]), ("Items", ["name", "description", "note"]),
                         ("Weapons", ["name", "description", "note"]), ("Armors", ["name", "description", "note"]),
                         ("Enemies", ["name", "note"]), ("States", ["name", "note"])]:
        rows = rl(name) or []
        out.append(f"## {name}")
        for r in rows:
            if isinstance(r, dict) and r.get("name"):
                bits = [f"{k}={clean(r[k])}" for k in fields if isinstance(r.get(k), (str, bytes)) and r[k].strip()]
                out.append(f"[{name} {r.get('id')}] " + "; ".join(bits))
    infos = rl("MapInfos") or {}
    out.append("## Maps")
    out.extend(f"[MapInfos {i}] {clean(m.get('name', ''))}" for i, m in infos.items() if isinstance(m, dict))
    xp = ext == ".rxdata"
    def cmds(lst, where):
        if xp:  # XP: 101 is the first text line, 401 continues it
            lst = [dict(c, code=401) if c.get("code") == 101 else c for c in lst or []]
        dump_commands(lst, where, out)
    out.append("## Dialog")
    for ce in rl("CommonEvents") or []:
        if isinstance(ce, dict):
            cmds(ce.get("list"), f'[CE{ce.get("id")} "{clean(ce.get("name", ""))}"]')
    for tr in rl("Troops") or []:
        if isinstance(tr, dict):
            for pi, pg in enumerate(tr.get("pages") or []):
                cmds(pg.get("list"), f'[Troop{tr.get("id")} "{clean(tr.get("name", ""))}" p{pi}]')
    for mf in sorted(d.glob(f"Map[0-9]*{ext}")):
        try:
            m = rmarshal.load(mf)
        except Exception as e:
            out.append(f"[error] {mf.name}: {e}")
            continue
        mid = int(re.sub(r"\D", "", mf.stem) or 0)
        mname = clean(infos.get(mid, {}).get("name", "")) if isinstance(infos.get(mid), dict) else ""
        for eid, ev in (m.get("events") or {}).items():
            if isinstance(ev, dict):
                for pi, pg in enumerate(ev.get("pages") or []):
                    cmds(pg.get("list"), f'[{mf.stem} "{mname}" ev{eid} {clean(ev.get("name", ""))} p{pi}]')


def main(argv):
    if not argv:
        sys.exit(__doc__)
    game = Path(argv[0])
    out = [f"# {game.name}  ({game.as_posix()})"]
    if (game / "data" / "System.json").exists():
        extract_json(game, out)
    elif (game / "RPG_RT.ldb").exists():
        extract_lcf(game, out)
    elif (game / "Game.rvproj2").exists() or (game / "Data" / "Actors.rvdata2").exists():
        extract_ruby(game, ".rvdata2", out)
    elif (game / "Game.rvproj").exists() or (game / "Data" / "Actors.rvdata").exists():
        extract_ruby(game, ".rvdata", out)
    elif (game / "Game.rxproj").exists() or (game / "Data" / "Actors.rxdata").exists():
        extract_ruby(game, ".rxdata", out)
    elif not extract_other(game, out):
        sys.exit(4)
    dest = Path(argv[1]) if len(argv) > 1 else CACHE / f"{game.name}.txt"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{dest} ({len(out)} lines)")


if __name__ == "__main__":
    main(sys.argv[1:])
