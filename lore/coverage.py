"""Dialog coverage check for reconciled games (read-only).

Usage (repo root): python -X utf8 -B lore/coverage.py [--min 10] [queue-id ...]
For each game row (default: every reconciled game with a cached extract in
lore/cache/games/), lists scenes (a map or common event) with at least --min lines
of dialog that no claim in lore/claims/<id>.jsonl cites. Comments and choices
don't count toward the line total. Run it before closing a game. An uncited scene is
either a gap to harvest or something to dismiss explicitly in the queue note
("Map050 exit prompts only").
"""
import collections, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main(argv):
    mn = int(argv[argv.index("--min") + 1]) if "--min" in argv else 10
    ids = [a for a in argv if re.fullmatch(r"[0-9a-f]{10}", a)]
    rows = [json.loads(l) for l in open(os.path.join(ROOT, "lore/queue.jsonl"), encoding="utf-8") if l.strip()]
    rows = [r for r in rows if r["ext"] == "game" and (r["id"] in ids if ids else r["status"] == "reconciled")]
    total = 0
    for r in rows:
        cache = os.path.join(ROOT, "lore/cache/games", os.path.basename(r["path"]) + ".txt")
        if not os.path.exists(cache):
            print(f"-- {r['id']} {r['path']}: no extract cached (run lore/extract_game.py)")
            continue
        lines, names, first = collections.Counter(), {}, {}
        for l in open(cache, encoding="utf-8", errors="replace"):
            m = re.match(r'^\[((?:Map|CE|Troop)\d+) "([^"]*)"[^\]]*\] (.*)', l)
            if m and not m.group(3).startswith("["):
                lines[m.group(1)] += 1
                names[m.group(1)] = m.group(2)
                first.setdefault(m.group(1), m.group(3)[:70])
        cf = os.path.join(ROOT, "lore/claims", r["id"] + ".jsonl")
        claims = open(cf, encoding="utf-8").read() if os.path.exists(cf) else ""
        miss = [(k, v) for k, v in lines.most_common() if v >= mn and not re.search(re.escape(k) + r"(?!\d)", claims)]
        if miss:
            total += len(miss)
            print(f"{r['id']} {r['path']}")
            for k, v in miss:
                print(f"   {k} \"{names[k]}\" {v} lines: {first[k]}")
    print(f"{len(rows)} games checked, {total} uncited scenes with >= {mn} dialog lines")


if __name__ == "__main__":
    main(sys.argv[1:])
