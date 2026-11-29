"""Read GB Studio, Unity, SRPG95 and Yodel source text without running a game.

Use extract_game.py <folder> [output] to write a locator-bearing text dump.
SRPG95 binary records remain raw evidence unless a field layout is known.
"""
import json
import os
import re
import zipfile
from pathlib import Path

TEXT = {".txt", ".md", ".json", ".csv", ".tsv", ".srt", ".vtt", ".ass",
        ".rtf", ".xml", ".ink", ".yarn", ".lua", ".js", ".gd", ".ini"}


def files(root, excluded=()):
    for folder, dirs, names in os.walk(root):
        dirs[:] = sorted(d for d in dirs if d.casefold() not in excluded)
        for name in sorted(names):
            yield Path(folder) / name


def decode(data):
    if data.startswith((b"\xff\xfe", b"\xfe\xff")):
        return data.decode("utf-16")
    try:
        return data.decode("utf-8-sig")
    except UnicodeDecodeError:
        return data.decode("cp932", errors="replace")


def emit(out, location, value):
    if isinstance(value, str) and value.strip():
        for line in value.splitlines():
            if line.strip():
                out.append(f"[{location}] {line}")
    elif isinstance(value, list):
        for index, item in enumerate(value):
            emit(out, f"{location}/{index}", item)


def text_asset(out, location, data):
    if b"\0" in data[:2048] and not data.startswith((b"\xff\xfe", b"\xfe\xff")):
        out.append(f"[{location}] binary text asset ({len(data)} bytes)")
        return
    for number, line in enumerate(decode(data).splitlines(), 1):
        emit(out, f"{location}:{number}", line)


def gb_node(out, source, node, key=""):
    if isinstance(node, dict):
        kind = node.get("_resourceType")
        if kind in {"scene", "actor", "script", "trigger"} or re.search(r"/(?:scenes|actors|customEvents)/\d+$", key):
            emit(out, f"{source}#{key}/name", node.get("name"))
        command = node.get("command")
        if isinstance(command, str):
            for field, value in (node.get("args") or {}).items():
                if isinstance(value, (str, list)) and (
                    re.search(r"text|dialog|message|label|choice|option", field, re.I)
                    or command in {"EVENT_TEXT", "EVENT_CHOICE", "EVENT_MENU", "EVENT_TEXT_DRAW"}
                    and not field.startswith("__")
                ):
                    emit(out, f"{source}#{key}/args/{field} {command}", value)
        for field, value in node.items():
            if field != "args":
                gb_node(out, source, value, f"{key}/{field}")
    elif isinstance(node, list):
        for index, child in enumerate(node):
            gb_node(out, source, child, f"{key}/{index}")


def extract_gb(root, out):
    for path in files(root, {".git", "build", "node_modules"}):
        if path.suffix.casefold() in {".gbsproj", ".gbsres"}:
            loc = path.relative_to(root).as_posix()
            try:
                gb_node(out, loc, json.loads(decode(path.read_bytes())))
            except ValueError as exc:
                out.append(f"[{loc}] parse error: {exc}")


YAML_FIELD = re.compile(r"^(\s*)(m_text|m_Text|m_Name):\s*(.*)$")
CS_TOKEN = re.compile(
    r'//[^\n]*|/\*[\s\S]*?\*/|\$*"{3,}[\s\S]*?"{3,}'
    r'|(?:\$@|@\$|@)"(?:[^"]|"")*"|\$?"(?:\\.|[^"\\\r\n])*"'
)


def extract_unity(root, out):
    for path in files(root / "Assets", {"library", "packages", ".git"}):
        suffix = path.suffix.casefold()
        if suffix not in {".unity", ".prefab", ".cs", ".txt", ".json"}:
            continue
        loc = path.relative_to(root).as_posix()
        if suffix in {".txt", ".json"}:
            text_asset(out, loc, path.read_bytes())
            continue
        source = decode(path.read_bytes())
        if suffix == ".cs":
            previous = 0
            number = 1
            for token in CS_TOKEN.finditer(source):
                number += source.count("\n", previous, token.start())
                previous = token.start()
                if not token[0].startswith(("//", "/*")):
                    emit(out, f"{loc}:{number}", token[0])
        else:
            lines = source.splitlines()
            for i, line in enumerate(lines):
                match = YAML_FIELD.match(line)
                if not match:
                    continue
                indent, name, value = match.groups()
                emit(out, f"{loc}:{i + 1} {name}", value)
                for j in range(i + 1, len(lines)):
                    next_line = lines[j]
                    if next_line.strip() and len(next_line) - len(next_line.lstrip()) <= len(indent):
                        break
                    emit(out, f"{loc}:{j + 1} {name}", next_line.strip())


def extract_srpg95(root, out):
    for path in files(root):
        loc = path.relative_to(root).as_posix()
        suffix = path.suffix.casefold()
        if suffix in TEXT:
            text_asset(out, loc, path.read_bytes())
        elif suffix == ".dat" or path.parent.name.casefold() == "map":
            data = path.read_bytes()
            out.append(f"[{loc}] SRPG95 native binary, {len(data)} bytes, header {data[:16].hex(' ')}")
            for match in re.finditer(rb"[ -~]{4,}", data):
                emit(out, f"{loc}#0x{match.start():x} Raw ASCII", match[0].decode("ascii"))
            for match in re.finditer(rb"[^\x00-\x1f\x7f]{6,}", data):
                try:
                    value = match[0].decode("cp932")
                except UnicodeDecodeError:
                    continue
                if re.search(r"[\u3040-\u30ff\u3400-\u9fff]{3,}", value):
                    emit(out, f"{loc}#0x{match.start():x} Raw CP932", value)


def extract_yodel(root, out):
    for path in files(root):
        loc = path.relative_to(root).as_posix()
        out.append(f"[{loc}] file ({path.stat().st_size} bytes)")
        if path.suffix.casefold() in TEXT:
            text_asset(out, loc, path.read_bytes())
        elif path.suffix.casefold() == ".zip":
            with zipfile.ZipFile(path) as archive:
                for item in archive.infolist():
                    if item.is_dir():
                        continue
                    target = f"{loc}!{item.filename}"
                    out.append(f"[{target}] archive member ({item.file_size} bytes)")
                    if Path(item.filename).suffix.casefold() in TEXT:
                        text_asset(out, target, archive.read(item))


def extract_other(root, out):
    """Detect supported folders and append their text or return False."""
    if (root / "Assets").is_dir() and (root / "ProjectSettings").is_dir():
        extract_unity(root, out)
    elif any(root.glob("*.gbsproj")):
        extract_gb(root, out)
    elif (root / "GAME.DAT").is_file() and (root / "MAPNAME.DAT").is_file():
        extract_srpg95(root, out)
    elif root.name.casefold() == "yodel" and root.is_dir():
        extract_yodel(root, out)
    else:
        return False
    return True
