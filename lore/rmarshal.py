"""Minimal Ruby Marshal 4.8 reader for RPG Maker XP/VX/VX Ace data (.rxdata/.rvdata/.rvdata2).

No dependencies. load(path) returns plain Python values: Ruby objects become
dicts with "__class__" plus their instance variables without the "@"
("@name" -> "name"). Encoded strings are decoded with decode_text. Plain
Ruby strings stay bytes until the extractor reads text fields. User-defined binary types (Table, Color, Tone,
Rect) are returned as {"__class__": name} without their bytes, because they
carry no text. Used by lore/extract_game.py.
"""
import struct


def decode_text(bs):
    for enc in ("utf-8", "cp932", "latin-1"):
        try:
            return bs.decode(enc)
        except UnicodeDecodeError:
            pass


class _R:
    def __init__(self, b):
        self.b, self.i, self.syms, self.objs = b, 0, [], []

    def byte(self):
        v = self.b[self.i]
        self.i += 1
        return v

    def raw(self, n):
        v = self.b[self.i:self.i + n]
        self.i += n
        return v

    def long(self):
        c = struct.unpack("b", bytes([self.byte()]))[0]
        if c == 0:
            return 0
        if 5 <= c <= 127:
            return c - 5
        if -128 <= c <= -5:
            return c + 5
        if c > 0:
            return int.from_bytes(self.raw(c), "little")
        n = -c
        return int.from_bytes(self.raw(n), "little") - (1 << (8 * n))

    def rstr(self):
        return self.raw(self.long())

    def sym(self):
        t = chr(self.byte())
        if t == ":":
            s = decode_text(self.rstr())
            self.syms.append(s)
            return s
        if t == ";":
            return self.syms[self.long()]
        if t == "I":  # symbol with encoding ivars
            s = self.sym()
            for _ in range(self.long()):
                self.sym(); self.val()
            return s
        raise ValueError(f"bad symbol tag {t!r} at {self.i}")

    def keep(self, v):
        self.objs.append(v)
        return v

    def val(self):
        t = chr(self.byte())
        if t == "0": return None
        if t == "T": return True
        if t == "F": return False
        if t == "i": return self.long()
        if t in (":", ";"):
            self.i -= 1
            return self.sym()
        if t == "@": return self.objs[self.long()]
        if t == "I":
            v = self.val()
            for _ in range(self.long()):
                k = self.sym(); ev = self.val()
                if k == "E" and isinstance(v, bytes):
                    pass
            if isinstance(v, bytes):
                s = decode_text(v)
                # replace the raw bytes placeholder in the object table
                for j in range(len(self.objs) - 1, -1, -1):
                    if self.objs[j] is v:
                        self.objs[j] = s
                        break
                return s
            return v
        if t == '"': return self.keep(self.rstr())
        if t == "f":
            # Ruby 1.9 floats may carry a NUL plus extra mantissa bytes after the digits.
            s = self.rstr().split(b"\x00")[0].decode("latin-1")
            return self.keep(float({"inf": "inf", "-inf": "-inf", "nan": "nan"}.get(s, s) or 0))
        if t == "l":
            sign = chr(self.byte()); n = self.long()
            v = int.from_bytes(self.raw(n * 2), "little")
            return self.keep(-v if sign == "-" else v)
        if t == "[":
            a = self.keep([])
            for _ in range(self.long()):
                a.append(self.val())
            return a
        if t in ("{", "}"):
            h = self.keep({})
            for _ in range(self.long()):
                k = self.val(); h[k if isinstance(k, (str, int, float, bool, type(None))) else id(k)] = self.val()
            if t == "}":
                self.val()
            return h
        if t == "o":
            o = self.keep({"__class__": self.sym()})
            for _ in range(self.long()):
                k = self.sym(); o[k.lstrip("@")] = self.val()
            return o
        if t == "u":
            name = self.sym(); self.rstr()
            return self.keep({"__class__": name})
        if t == "U":
            o = self.keep({"__class__": self.sym()})
            o["data"] = self.val()
            return o
        if t == "S":
            o = self.keep({"__class__": self.sym()})
            for _ in range(self.long()):
                k = self.sym(); o[k] = self.val()
            return o
        if t in ("e", "C"):
            self.sym()
            return self.val()
        if t in ("c", "m", "M"):
            return self.keep({"__class__": decode_text(self.rstr())})
        if t == "/":
            s = self.rstr(); self.byte()
            return self.keep(decode_text(s))
        raise ValueError(f"unsupported marshal tag {t!r} at {self.i}")


def loads(b: bytes):
    if b[:2] != b"\x04\x08":
        raise ValueError("not Ruby Marshal 4.8")
    r = _R(b)
    r.i = 2
    return r.val()


def load(path):
    with open(path, "rb") as f:
        return loads(f.read())
