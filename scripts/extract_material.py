"""Extract structured slide decks, exam checklists, and spoiler-free book deep dives.

Outputs src/data/briefings/m1.json through m6.json for all 41 quest sections
from ISC2_AI_Cert_Unofficial_Book_Slides.pdf and ISC2_AI_Cert_Unofficial_Book.pdf.
"""

import json
import re
import subprocess
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOOK = ROOT / "ISC2_AI_Cert_Unofficial_Book.pdf"
SLIDES = ROOT / "ISC2_AI_Cert_Unofficial_Book_Slides.pdf"
BRIEFINGS = ROOT / "src" / "data" / "briefings"
REFS = [f"{d}.{s}" for d in range(1, 7) for s in range(1, 8 if d < 6 else 7)]
NS = {"h": "http://www.w3.org/1999/xhtml"}


def bbox_pages(pdf_path: Path, start: int | None = None, end: int | None = None):
    args = ["pdftotext", "-enc", "UTF-8", "-bbox-layout"]
    if start is not None and end is not None:
        args.extend(["-f", str(start), "-l", str(end)])
    xml_bytes = subprocess.check_output([*args, str(pdf_path), "-"])
    root = ET.fromstring(xml_bytes)
    for page_idx, page in enumerate(root.findall(".//h:page", NS), start or 1):
        blocks = []
        for b in page.findall(".//h:block", NS):
            x0 = float(b.attrib["xMin"])
            y0 = float(b.attrib["yMin"])
            x1 = float(b.attrib["xMax"])
            y1 = float(b.attrib["yMax"])
            lines = []
            for line in b.findall("h:line", NS):
                ly0 = float(line.attrib["yMin"])
                ly1 = float(line.attrib["yMax"])
                words = [w.text or "" for w in line.findall("h:word", NS)]
                line_text = " ".join(w for w in words if w).strip()
                if line_text:
                    lines.append((ly0, ly1, round(ly1 - ly0, 2), line_text))
            if lines:
                # Split block whenever line font height changes (e.g. merged card heading + body)
                groups = [[lines[0]]]
                for ln in lines[1:]:
                    if abs(ln[2] - groups[-1][-1][2]) > 0.45:
                        groups.append([ln])
                    else:
                        groups[-1].append(ln)
                for grp in groups:
                    blocks.append({
                        "x0": x0,
                        "y0": grp[0][0],
                        "x1": x1,
                        "y1": grp[-1][1],
                        "h": grp[0][2],
                        "lines": grp,
                        "text": join_lines([l[3] for l in grp]),
                    })
        yield page_idx, blocks


def join_lines(lines: list[str]) -> str:
    """Join wrapped PDF lines while repairing soft end-of-line hyphen wraps."""
    if not lines:
        return ""
    out = lines[0]
    for nxt in lines[1:]:
        if not nxt:
            continue
        if out.endswith("-") and len(out) >= 2 and out[-2].isalpha() and nxt[0].islower():
            # Preserve common English hyphenated prefixes when line-broken.
            last_word = out.rsplit(None, 1)[-1].lower()
            keep_hyphen = {
                "semi-", "self-", "non-", "pre-", "post-", "multi-", "cross-",
                "anti-", "co-", "re-", "sub-", "over-", "under-", "low-", "high-",
                "real-", "fine-", "zero-", "human-", "role-", "rule-", "red-",
                "third-", "first-", "long-", "short-", "well-", "full-", "open-",
                "in-", "on-", "off-", "end-", "day-", "two-", "one-", "three-",
            }
            if last_word in keep_hyphen:
                out = out + nxt
            else:
                out = out[:-1] + nxt
        else:
            out = out + " " + nxt
    return " ".join(out.split())


def sanitize_story(text: str) -> str:
    """Replace fictional story names (Victor, Velu, Mannaru) with neutral terminology."""
    if not text:
        return text
    s = text
    replacements = [
        (r"\bsvc-velu\b", "svc-assistant"),
        (r"\brestoremannaru\b", "restorepower"),
        (r"You are Velu,\s*Mannaru\s*&\s*Co\.[’']s assistant\.", "You are the utility's customer service assistant."),
        (r"\bExamples at Mannaru\s*&\s*Co\.", "Examples in practice"),
        (r"\bExample at Mannaru\s*&\s*Co\.", "Example in practice"),
        (r"\bExample against Mannaru\s*&\s*Co\.", "Attack example"),
        (r"\bAt Mannaru\s*&\s*Co\.,", "In practice,"),
        (r"\bAt Mannaru\s*&\s*Co\.", "In practice"),
        (r"\bat Mannaru\s*&\s*Co\.", "at the utility"),
        (r"\bfor Mannaru\s*&\s*Co\.", "for the utility"),
        (r"\bMannaru\s*&\s*Co\.,\s*the SOC\b", "The SOC"),
        (r"\bMannaru\s*&\s*Co\.\s+risk tiers\b", "Use-case risk tiers"),
        (r"\bMannaru\s*&\s*Co\.[’']s\b", "the utility's"),
        (r"\bMannaru\s*&\s*Company\b", "the utility"),
        (r"\bMannaru\s*&\s*Co\.", "the utility"),
        (r"\bVelu[’']s reference architecture\b", "Reference agent architecture"),
        (r"\bExtract from Velu[’']s AIBOM\b", "Extract from the agent AIBOM"),
        (r"\bWho may do what with Velu\b", "Intervention and approval authorities"),
        (r"\bVelu,\s*the new company assistant\b", "the new company AI assistant"),
        (r"\bthe Velu\b", "the assistant"),
        (r"\bVictor[’']s\b", "the security architect's"),
        (r"\bVelu[’']s\b", "the assistant's"),
        (r"\bVictor\b", "the security architect"),
        (r"\bVelu\b", "the assistant"),
    ]
    for pat, rep in replacements:
        s = re.sub(pat, rep, s)
    # Collapse accidental duplicate articles and normalize sentence-start capitalization.
    s = re.sub(r"\b(the|a|an)\s+(the|a|an)\b", r"\2", s, flags=re.I)
    s = re.sub(r"^([\"“]?)(the\b)", lambda m: m.group(1) + "The", s)
    s = re.sub(r"([.?!]\s+[\"“]?)(the\b)", lambda m: m.group(1) + "The", s)
    s = re.sub(r"((?:Table|Figure)\s+\d+\.\d+:\s+)(the\b)", lambda m: m.group(1) + "The", s)
    return " ".join(s.split())


def sanitize_book_sub(sub: dict) -> dict:
    sub["heading"] = sanitize_story(sub["heading"])
    for blk in sub["blocks"]:
        if blk["kind"] == "p":
            blk["text"] = sanitize_story(blk["text"])
        elif blk["kind"] == "list":
            blk["items"] = [sanitize_story(item) for item in blk["items"]]
        elif blk["kind"] == "figure":
            blk["caption"] = sanitize_story(blk["caption"])
            blk["steps"] = [sanitize_story(st) for st in blk["steps"]]
        elif blk["kind"] == "table":
            blk["caption"] = sanitize_story(blk["caption"])
            blk["headers"] = [sanitize_story(h) for h in blk["headers"]]
            blk["rows"] = [[sanitize_story(c) for c in row] for row in blk["rows"]]
    return sub


def clean_text(s: str) -> str:
    return " ".join(s.replace("\u00a0", " ").split())


# ---------------------------------------------------------------------------
# Slide extraction
# ---------------------------------------------------------------------------

def parse_table_blocks(body: list[dict]) -> dict | None:
    if any(b["h"] > 15.4 for b in body):
        return None
    top_y = min(b["y0"] for b in body)
    headers = sorted([b for b in body if abs(b["y0"] - top_y) < 12], key=lambda b: b["x0"])
    if not (2 <= len(headers) <= 5):
        return None
    col_xs = [h["x0"] for h in headers]
    rest = sorted([b for b in body if b not in headers], key=lambda b: (b["y0"], b["x0"]))
    if not rest:
        return None

    def col_for(b: dict) -> int:
        # Match closest column start x0, preferring the rightmost anchor <= x0 + 25.
        candidates = [i for i, cx in enumerate(col_xs) if b["x0"] >= cx - 22]
        if candidates:
            return candidates[-1]
        return min(range(len(col_xs)), key=lambda i: abs(b["x0"] - col_xs[i]))

    # Group blocks into rows using vertical interval overlap / center proximity.
    rows_cells: list[list[list[dict]]] = []
    row_ranges: list[list[float]] = []  # [y_min, y_max]
    for b in rest:
        c = col_for(b)
        placed = False
        for idx, (ry0, ry1) in enumerate(row_ranges):
            overlap = min(ry1, b["y1"]) - max(ry0, b["y0"])
            if overlap >= -4:
                # Only join existing row if that column isn't already far apart
                rows_cells[idx][c].append(b)
                row_ranges[idx][0] = min(ry0, b["y0"])
                row_ranges[idx][1] = max(ry1, b["y1"])
                placed = True
                break
        if not placed:
            new_row = [[] for _ in headers]
            new_row[c].append(b)
            rows_cells.append(new_row)
            row_ranges.append([b["y0"], b["y1"]])

    rows = []
    for r in rows_cells:
        row_text = [
            clean_text(" ".join(b["text"] for b in sorted(cell, key=lambda x: x["y0"])))
            for cell in r
        ]
        if any(row_text):
            rows.append(row_text)

    if len(rows) < 2:
        return None
    return {
        "layout": "table",
        "headers": [clean_text(h["text"]) for h in headers],
        "rows": rows,
    }


def parse_steps_blocks(body: list[dict]) -> dict | None:
    nums = sorted(
        [b for b in body if re.fullmatch(r"[1-6]", b["text"].strip()) and b["h"] >= 18],
        key=lambda b: b["x0"],
    )
    if len(nums) < 3:
        return None
    others = [b for b in body if b not in nums]
    # Titles lie directly below numbers (h >= 14.5), descriptions below titles.
    items = []
    used = set()
    # Partition horizontally by midpoints between consecutive step numbers.
    centers = [(b["x0"] + b["x1"]) / 2 for b in nums]
    bounds = [-1e9] + [(a + b) / 2 for a, b in zip(centers, centers[1:])] + [1e9]
    for idx, num in enumerate(nums):
        lo, hi = bounds[idx], bounds[idx + 1]
        slot = sorted(
            [
                b for i, b in enumerate(others)
                if i not in used and lo <= (b["x0"] + b["x1"]) / 2 < hi and b["y0"] > num["y0"]
            ],
            key=lambda b: b["y0"],
        )
        if not slot:
            continue
        title = clean_text(slot[0]["text"])
        body_text = clean_text(" ".join(b["text"] for b in slot[1:]))
        items.append({"num": num["text"].strip(), "title": title, "body": body_text})
    if len(items) < 3:
        return None
    return {"layout": "steps", "items": items}


def parse_columns_or_bullets(body: list[dict]) -> dict | None:
    bullets = [b for b in body if b["text"].strip() == "•"]
    if len(bullets) < 3:
        return None
    col_heads = sorted(
        [b for b in body if b["h"] >= 16.5 and b["y0"] < 155],
        key=lambda b: b["x0"],
    )
    text_blocks = [b for b in body if b not in bullets and b not in col_heads]

    def collect_bullets(col_bullets: list[dict], col_texts: list[dict]) -> list[str]:
        bs = sorted(col_bullets, key=lambda b: b["y0"])
        out = []
        for idx, dot in enumerate(bs):
            y_lo = dot["y0"] - 4
            y_hi = bs[idx + 1]["y0"] - 4 if idx + 1 < len(bs) else 1e9
            parts = sorted(
                [t for t in col_texts if y_lo <= t["y0"] < y_hi],
                key=lambda t: t["y0"],
            )
            txt = clean_text(" ".join(p["text"] for p in parts))
            if txt:
                out.append(txt)
        return out

    if len(col_heads) == 2:
        split_x = (col_heads[0]["x1"] + col_heads[1]["x0"]) / 2
        if split_x < 250 or split_x > 460:
            split_x = 360.0
        left_b = [b for b in bullets if b["x0"] < split_x]
        right_b = [b for b in bullets if b["x0"] >= split_x]
        left_t = [t for t in text_blocks if t["x0"] < split_x]
        right_t = [t for t in text_blocks if t["x0"] >= split_x]
        cols = [
            {"title": clean_text(col_heads[0]["text"]), "bullets": collect_bullets(left_b, left_t)},
            {"title": clean_text(col_heads[1]["text"]), "bullets": collect_bullets(right_b, right_t)},
        ]
        if cols[0]["bullets"] and cols[1]["bullets"]:
            return {"layout": "columns", "columns": cols}

    items = collect_bullets(bullets, text_blocks)
    if items:
        return {"layout": "bullets", "bullets": items}
    return None


def parse_cards_blocks(body: list[dict]) -> dict | None:
    if not body:
        return None
    max_h = max(b["h"] for b in body)
    min_h = min(b["h"] for b in body)
    if max_h - min_h < 0.4:
        return None
    headings = [b for b in body if b["h"] >= max_h - 0.6]
    if len(headings) < 2:
        return None

    # Cluster headings into visual rows by y0.
    headings_sorted = sorted(headings, key=lambda b: (b["y0"], b["x0"]))
    rows: list[list[dict]] = []
    for h in headings_sorted:
        if rows and abs(h["y0"] - rows[-1][0]["y0"]) < 26:
            rows[-1].append(h)
        else:
            rows.append([h])
    for r in rows:
        r.sort(key=lambda b: b["x0"])

    # Determine vertical band for each heading row.
    row_top_ys = [min(h["y0"] for h in r) for r in rows]
    others = [b for b in body if b not in headings]
    cards = []
    used_others = set()

    for r_idx, row in enumerate(rows):
        y_min = row_top_ys[r_idx]
        y_max = row_top_ys[r_idx + 1] - 4 if r_idx + 1 < len(rows) else 1e9
        # Compute horizontal bounds for each card in this row.
        centers = [(h["x0"] + h["x1"]) / 2 for h in row]
        x_bounds = [-1e9] + [(a + b) / 2 for a, b in zip(centers, centers[1:])] + [1e9]
        for c_idx, head in enumerate(row):
            lo_x, hi_x = x_bounds[c_idx], x_bounds[c_idx + 1]
            # Special check: if center text sits strictly between 2 bottom cards (e.g. Lethal Trifecta slide 19)
            matched = []
            for o_idx, o in enumerate(others):
                if o_idx in used_others:
                    continue
                oc = (o["x0"] + o["x1"]) / 2
                if y_min - 5 <= o["y0"] < y_max and lo_x <= oc < hi_x and o["y0"] >= head["y1"] - 4:
                    # Guard against an unattached center synthesis box between two bottom cards.
                    if (
                        len(row) == 2
                        and abs(oc - 360) < 40
                        and abs(centers[0] - 160) < 60
                        and abs(centers[1] - 560) < 60
                    ):
                        continue
                    matched.append((o_idx, o))
            for o_idx, _ in matched:
                used_others.add(o_idx)
            matched.sort(key=lambda pair: pair[1]["y0"])
            body_text = clean_text(" ".join(o["text"] for _, o in matched))
            cards.append({"title": clean_text(head["text"]), "body": body_text})

    leftover = sorted(
        [o for i, o in enumerate(others) if i not in used_others],
        key=lambda b: b["y0"],
    )
    note = clean_text(" ".join(b["text"] for b in leftover)) if leftover else None
    if not cards:
        return None
    out: dict = {"layout": "cards", "cards": cards}
    if note:
        out["note"] = note
    return out


def extract_slides() -> tuple[dict[str, list[dict]], dict[str, list[str]], dict[str, int]]:
    slides_by_ref: dict[str, list[dict]] = defaultdict(list)
    exam_by_ref: dict[str, list[str]] = {}
    exam_pages_by_ref: dict[str, int] = {}
    cur_ref = None

    for page_no, bs in bbox_pages(SLIDES):
        if not bs:
            continue
        first = bs[0]["text"].strip()
        if first in REFS:
            cur_ref = first
            continue
        if cur_ref is None:
            continue
        if first.startswith("Quick check"):
            cur_ref = None
            continue

        if first.startswith("Remember for the exam"):
            bullets = [b for b in bs if b["text"].strip() == "•"]
            texts = [
                b for b in bs
                if b not in bullets and b["y0"] > 75 and b["y0"] < 375
            ]
            pts = []
            for idx, dot in enumerate(sorted(bullets, key=lambda b: b["y0"])):
                y_lo = dot["y0"] - 4
                y_hi = bullets[idx + 1]["y0"] - 4 if idx + 1 < len(bullets) else 375
                parts = sorted([t for t in texts if y_lo <= t["y0"] < y_hi], key=lambda t: t["y0"])
                txt = clean_text(" ".join(p["text"] for p in parts))
                if txt:
                    pts.append(txt)
            exam_by_ref[cur_ref] = pts
            exam_pages_by_ref[cur_ref] = page_no
            continue

        # Content slide
        title_blocks = sorted([b for b in bs if b["y0"] < 75 and b["h"] >= 22], key=lambda b: b["y0"])
        title = clean_text(" ".join(b["text"] for b in title_blocks)) if title_blocks else clean_text(first)

        key_blocks = [b for b in bs if b["y0"] >= 300 and b["y0"] < 375 and b["text"].startswith("Key point:")]
        key_point = None
        if key_blocks:
            kp_raw = clean_text(" ".join(b["text"] for b in sorted(key_blocks, key=lambda x: x["y0"])))
            key_point = kp_raw[len("Key point:"):].strip()

        body = [
            b for b in bs
            if b not in title_blocks and b not in key_blocks and 72 < b["y0"] < 375
        ]
        # Lead subtitle: single full-width top line below title
        lead = None
        top_subs = [b for b in body if b["y0"] < 110 and b["h"] >= 14.5 and b["x0"] < 60]
        if len(top_subs) == 1:
            same_band = [b for b in body if abs(b["y0"] - top_subs[0]["y0"]) < 8]
            if len(same_band) == 1 and top_subs[0]["x1"] > 260:
                lead = clean_text(top_subs[0]["text"])
                body = [b for b in body if b is not top_subs[0]]

        parsed = (
            parse_steps_blocks(body)
            or parse_columns_or_bullets(body)
            or parse_table_blocks(body)
            or parse_cards_blocks(body)
        )
        if not parsed:
            # Ultimate fallback: bullets from remaining blocks
            parsed = {
                "layout": "bullets",
                "bullets": [clean_text(b["text"]) for b in sorted(body, key=lambda x: (x["y0"], x["x0"]))],
            }

        item: dict = {
            "page": page_no,
            "title": title,
            **parsed,
        }
        if lead:
            item["lead"] = lead
        if key_point:
            item["keyPoint"] = key_point
        slides_by_ref[cur_ref].append(item)

    return slides_by_ref, exam_by_ref, exam_pages_by_ref


def map_slides_to_scenes(
    slides_by_ref: dict[str, list[dict]],
    exam_by_ref: dict[str, list[str]] | None = None,
    exam_pages_by_ref: dict[str, int] | None = None,
):
    briefings: dict[str, dict] = {}
    for d in range(1, 7):
        briefings.update(json.loads((BRIEFINGS / f"d{d}.json").read_text(encoding="utf-8")))

    for ref, slide_list in slides_by_ref.items():
        scenes = briefings[ref]["scenes"]
        scene_slides = [s["slide"] for s in scenes]
        explicit_map: dict[int, list[int]] = defaultdict(list)
        for sc_idx, sc in enumerate(scenes):
            for p in sc.get("slides") or []:
                explicit_map[p].append(sc_idx)
        if exam_pages_by_ref and exam_by_ref and ref in exam_pages_by_ref:
            ep = exam_pages_by_ref[ref]
            if ep in explicit_map and not any(sl["page"] == ep for sl in slide_list):
                slide_list.append({
                    "page": ep,
                    "title": scenes[explicit_map[ep][0]]["title"],
                    "layout": "bullets",
                    "bullets": exam_by_ref[ref],
                })
        n = len(slide_list)
        for idx, sl in enumerate(slide_list):
            p = sl["page"]
            if p in explicit_map:
                scs = explicit_map[p]
                sl["scene"] = scs[0]
                if len(scs) > 1:
                    sl["scenes"] = scs
                else:
                    sl.pop("scenes", None)
                continue
            # Prefer exact match; if multiple scenes share same slide, distribute proportionally.
            exact = [i for i, sp in enumerate(scene_slides) if sp == p]
            if len(exact) == 1:
                sl["scene"] = exact[0]
            elif len(exact) > 1:
                # Pick among matching scenes using relative position
                sl["scene"] = exact[min(len(exact) - 1, idx % len(exact))]
            else:
                # Nearest scene slide <= p, else closest overall
                before = [(p - sp, i) for i, sp in enumerate(scene_slides) if sp <= p]
                if before:
                    sl["scene"] = min(before)[1]
                else:
                    sl["scene"] = min(range(len(scene_slides)), key=lambda i: abs(scene_slides[i] - p))

        # Ensure scenes 1..4 all have at least one slide if enough slides exist
        if n >= 4:
            present = {sc for sl in slide_list for sc in sl.get("scenes", [sl["scene"]])}
            missing = [sc for sc in range(1, 5) if sc not in present]
            if missing:
                # Re-assign by monotonic spread across scenes 0..4 while keeping page order
                for idx, sl in enumerate(slide_list):
                    # Keep scene 0 mapped if first slide matches scene 0
                    target = min(4, round((idx / max(1, n - 1)) * 4))
                    if sl["scene"] in (0, 1, 2, 3, 4):
                        # Only adjust unattached / duplicate slots when scenes 1..4 were missing
                        if any(s_idx == sl["scene"] for s_idx in present):
                            pass
                # If a scene in 1..4 has zero slides, assign the nearest slide that shares a scene with >1 slide
                counts = defaultdict(list)
                for i, sl in enumerate(slide_list):
                    counts[sl["scene"]].append(i)
                for m in missing:
                    # Find donor scene with >=2 slides whose slide page is closest to scene_slides[m]
                    donors = [
                        (abs(slide_list[i]["page"] - scene_slides[m]), i)
                        for sc, idxs in counts.items()
                        if len(idxs) >= 2
                        for i in idxs
                    ]
                    if donors:
                        _, best_i = min(donors)
                        old_sc = slide_list[best_i]["scene"]
                        counts[old_sc].remove(best_i)
                        slide_list[best_i]["scene"] = m
                        counts[m].append(best_i)


# ---------------------------------------------------------------------------
# Book extraction (pages 6..141)
# ---------------------------------------------------------------------------

def is_book_table_block(b: dict) -> bool:
    return 9.8 <= b["h"] <= 11.2


def is_book_heading(b: dict) -> bool:
    return 12.2 <= b["h"] <= 13.8 and b["x0"] < 82


def is_book_section_start(b: dict) -> re.Match | None:
    if b["h"] >= 15.2 and b["x0"] < 82:
        return re.match(r"^([1-6]\.[1-7])\s+(.+)$", clean_text(b["text"]))
    return None


def parse_book_table(blocks: list[dict], caption: str) -> dict | None:
    if not blocks:
        return None
    # Header row is the topmost y band of this table chunk
    first_y = min(b["y0"] for b in blocks)
    headers = sorted([b for b in blocks if abs(b["y0"] - first_y) < 10], key=lambda b: b["x0"])
    if len(headers) < 2:
        return None
    col_xs = [h["x0"] for h in headers]
    rest = sorted([b for b in blocks if b not in headers], key=lambda b: (b["y0"], b["x0"]))

    def col_for(b: dict) -> int:
        candidates = [i for i, cx in enumerate(col_xs) if b["x0"] >= cx - 18]
        return candidates[-1] if candidates else 0

    rows_cells: list[list[list[dict]]] = []
    row_ranges: list[list[float]] = []
    for b in rest:
        c = col_for(b)
        placed = False
        for idx, (ry0, ry1) in enumerate(row_ranges):
            if min(ry1, b["y1"]) - max(ry0, b["y0"]) >= -3:
                rows_cells[idx][c].append(b)
                row_ranges[idx][0] = min(ry0, b["y0"])
                row_ranges[idx][1] = max(ry1, b["y1"])
                placed = True
                break
        if not placed:
            nr = [[] for _ in headers]
            nr[c].append(b)
            rows_cells.append(nr)
            row_ranges.append([b["y0"], b["y1"]])

    rows = [
        [clean_text(" ".join(x["text"] for x in sorted(cell, key=lambda k: k["y0"]))) for cell in r]
        for r in rows_cells
    ]
    rows = [r for r in rows if any(r)]
    if not rows:
        return None
    return {
        "kind": "table",
        "caption": caption,
        "headers": [clean_text(h["text"]) for h in headers],
        "rows": rows,
    }


def extract_book() -> dict[str, list[dict]]:
    # Gather linear stream of non-header/footer blocks from pages 6..141
    stream: list[tuple[int, dict]] = []
    for page_no, bs in bbox_pages(BOOK, 6, 141):
        for b in sorted(bs, key=lambda x: (round(x["y0"], 1), x["x0"])):
            if b["y0"] < 52 or b["y0"] > 780:
                continue
            stream.append((page_no, b))

    # Split stream into raw sections
    sections_raw: dict[str, list[tuple[int, dict]]] = defaultdict(list)
    cur_ref = None
    skipping_tail = False
    for page_no, b in stream:
        m = is_book_section_start(b)
        if m:
            cur_ref = m.group(1)
            skipping_tail = False
            continue
        if cur_ref is None:
            continue
        txt = clean_text(b["text"])
        if is_book_heading(b) and (
            txt.startswith("What Victor")
            or txt == "Key terms"
            or re.match(r"^Chapter \d+ at a glance", txt)
        ):
            skipping_tail = True
            continue
        if skipping_tail:
            continue
        sections_raw[cur_ref].append((page_no, b))

    book_by_ref: dict[str, list[dict]] = {}
    for ref in REFS:
        items = sections_raw.get(ref, [])
        subs: list[dict] = []
        cur_sub: dict | None = None

        def ensure_sub(heading: str, page: int):
            nonlocal cur_sub
            if cur_sub and cur_sub["blocks"]:
                subs.append(cur_sub)
            cur_sub = {"heading": heading, "page": page, "blocks": []}

        i = 0
        n = len(items)
        while i < n:
            page_no, b = items[i]
            txt = clean_text(b["text"])

            if is_book_heading(b):
                ensure_sub(txt, page_no)
                i += 1
                continue

            if cur_sub is None:
                ensure_sub("Overview", page_no)

            # Figure block: "Figure X.Y: ..." + optional "Text version of Figure X.Y:"
            if re.match(r"^Figure \d+\.\d+:", txt) and is_book_table_block(b):
                caption = txt
                i += 1
                if i < n and clean_text(items[i][1]["text"]).startswith("Text version of Figure"):
                    i += 1
                    # Check if the text version is a table (multi-column 10.6pt header row)
                    if i < n and is_book_table_block(items[i][1]):
                        p_hdr, first_hb = items[i]
                        hdr_row = [
                            items[k][1]
                            for k in range(i, min(n, i + 8))
                            if items[k][0] == p_hdr
                            and is_book_table_block(items[k][1])
                            and abs(items[k][1]["y0"] - first_hb["y0"]) < 10
                        ]
                        if len(hdr_row) >= 2:
                            t_blocks = []
                            while i < n:
                                p_b, tb = items[i]
                                ttxt = clean_text(tb["text"])
                                if is_book_heading(tb) or is_book_section_start(tb) or re.match(r"^(Table|Figure) \d+\.\d+:", ttxt):
                                    break
                                if not is_book_table_block(tb):
                                    break
                                t_copy = dict(tb)
                                t_copy["y0"] = tb["y0"] + p_b * 1000
                                t_copy["y1"] = tb["y1"] + p_b * 1000
                                t_blocks.append(t_copy)
                                i += 1
                            tbl = parse_book_table(t_blocks, caption)
                            if tbl:
                                cur_sub["blocks"].append(tbl)
                                continue

                steps = []
                while i < n:
                    _, fb = items[i]
                    ftxt = clean_text(fb["text"])
                    if is_book_heading(fb) or is_book_section_start(fb) or re.match(r"^(Table|Figure) \d+\.\d+:", ftxt):
                        break
                    if re.fullmatch(r"(?:\d+\.\s*)+", ftxt) and fb["x0"] < 96:
                        i += 1
                        continue
                    if fb["x0"] >= 78 and (is_book_table_block(fb) or re.match(r"^\d+\.\s+", ftxt)):
                        if not re.match(r"^\d+\.\s+", ftxt) and steps and not is_book_table_block(fb):
                            break
                        if fb["x0"] >= 94 and steps and not re.match(r"^\d+\.\s+", steps[-1]) and is_book_table_block(fb):
                            # Standalone step (when numbers were in a separate column block)
                            steps.append(ftxt)
                        elif re.match(r"^\d+\.\s+", ftxt):
                            steps.append(re.sub(r"^\d+\.\s+", "", ftxt))
                        elif fb["x0"] >= 94 and steps and fb["h"] <= 11.2:
                            # Continuation line of a numbered step, or next step if no inline numbers were used
                            if len(steps[-1]) < 45 and not steps[-1].endswith("."):
                                steps[-1] = clean_text(steps[-1] + " " + ftxt)
                            else:
                                steps.append(ftxt)
                        else:
                            steps.append(ftxt)
                        i += 1
                        continue
                    break
                if steps:
                    cur_sub["blocks"].append({"kind": "figure", "caption": caption, "steps": steps})
                else:
                    cur_sub["blocks"].append({"kind": "p", "text": caption})
                continue

            # Table block: "Table X.Y: ..." followed by 10.6pt table cells (even across page break)
            if re.match(r"^Table \d+\.\d+:", txt) and is_book_table_block(b):
                caption = txt
                i += 1
                t_blocks = []
                cur_headers_xs = None
                while i < n:
                    p_b, tb = items[i]
                    ttxt = clean_text(tb["text"])
                    if is_book_heading(tb) or is_book_section_start(tb):
                        break
                    if re.match(r"^(Table|Figure) \d+\.\d+:", ttxt):
                        break
                    if not is_book_table_block(tb):
                        break
                    # Collect header x anchors from first table page
                    if cur_headers_xs is None and len(t_blocks) == 0:
                        first_ty = tb["y0"]
                        # Look ahead for header row
                        j = i
                        hdrs = []
                        while j < n and is_book_table_block(items[j][1]) and abs(items[j][1]["y0"] - first_ty) < 10 and items[j][0] == p_b:
                            hdrs.append(items[j][1]["x0"])
                            j += 1
                        cur_headers_xs = hdrs
                    # If page changed and next page repeats the same header row, skip repeated header
                    if t_blocks and items[i - 1][0] != p_b and cur_headers_xs:
                        # Check if the top row on this new page has identical texts to first row
                        first_row_texts = [
                            clean_text(x["text"])
                            for x in t_blocks
                            if abs(x["y0"] - t_blocks[0]["y0"]) < 10 and x is not None
                        ]
                        new_top_y = tb["y0"]
                        cand_hdrs = [
                            items[k][1]
                            for k in range(i, min(n, i + len(cur_headers_xs) + 2))
                            if items[k][0] == p_b and abs(items[k][1]["y0"] - new_top_y) < 10
                        ]
                        if len(cand_hdrs) == len(cur_headers_xs) and [clean_text(x["text"]) for x in cand_hdrs] == first_row_texts[:len(cand_hdrs)]:
                            i += len(cand_hdrs)
                            continue
                    # Shift y0 by page offset so multi-page table clusters cleanly
                    t_copy = dict(tb)
                    t_copy["y0"] = tb["y0"] + p_b * 1000
                    t_copy["y1"] = tb["y1"] + p_b * 1000
                    t_blocks.append(t_copy)
                    i += 1
                tbl = parse_book_table(t_blocks, caption)
                if tbl:
                    cur_sub["blocks"].append(tbl)
                continue

            # Bullet list items (either "• text..." in one block or "•" block + text block)
            if txt == "•" or txt.startswith("• "):
                list_items = []
                while i < n:
                    _, lb = items[i]
                    ltxt = clean_text(lb["text"])
                    if ltxt == "•":
                        if i + 1 < n and not is_book_heading(items[i + 1][1]):
                            list_items.append(clean_text(items[i + 1][1]["text"]))
                            i += 2
                        else:
                            i += 1
                    elif ltxt.startswith("• "):
                        list_items.append(ltxt[2:].strip())
                        i += 1
                    else:
                        break
                if list_items:
                    cur_sub["blocks"].append({"kind": "list", "items": list_items})
                continue

            # Standard paragraph or callout — omit fictional "Victor's situation." story intros
            if txt.startswith("Victor's situation.") or txt.startswith("Victor’s situation."):
                i += 1
                continue
            callout = None
            if txt.startswith("Security consequence:") or txt.startswith("Security note:") or txt.startswith("Exam note:"):
                callout = "security"
            elif txt.startswith("Exam trap:"):
                callout = "trap"
            para: dict = {"kind": "p", "text": txt}
            if callout:
                para["callout"] = callout
            cur_sub["blocks"].append(para)
            i += 1

        if cur_sub and cur_sub["blocks"]:
            subs.append(cur_sub)
        book_by_ref[ref] = [sanitize_book_sub(sub) for sub in subs]

    return book_by_ref


def validate_and_write(slides_by_ref, exam_by_ref, book_by_ref):
    assert set(slides_by_ref) == set(REFS), f"Missing slide refs: {set(REFS) - set(slides_by_ref)}"
    assert set(exam_by_ref) == set(REFS), f"Missing exam refs: {set(REFS) - set(exam_by_ref)}"
    assert set(book_by_ref) == set(REFS), f"Missing book refs: {set(REFS) - set(book_by_ref)}"

    total_slides = 0
    total_book_subs = 0
    total_tables = 0
    layout_counts = defaultdict(int)

    for d in range(1, 7):
        domain_out = {}
        for ref in [r for r in REFS if r.startswith(f"{d}.")]:
            slides = slides_by_ref[ref]
            exam_pts = exam_by_ref[ref]
            book = book_by_ref[ref]
            assert len(slides) >= 3, f"{ref} has only {len(slides)} slides"
            assert len(exam_pts) >= 3, f"{ref} has only {len(exam_pts)} examPoints"
            assert len(book) >= 2, f"{ref} has only {len(book)} book subsections"

            for sl in slides:
                assert sl["title"], f"{ref} slide p.{sl['page']} empty title"
                assert 0 <= sl["scene"] <= 4, f"{ref} slide p.{sl['page']} bad scene {sl['scene']}"
                layout = sl["layout"]
                layout_counts[layout] += 1
                if layout == "table":
                    assert len(sl["headers"]) >= 2 and len(sl["rows"]) >= 2, f"Bad table in {ref} p.{sl['page']}"
                elif layout == "steps":
                    assert len(sl["items"]) >= 3, f"Bad steps in {ref} p.{sl['page']}"
                elif layout == "columns":
                    assert len(sl["columns"]) == 2 and all(c["bullets"] for c in sl["columns"]), f"Bad cols in {ref} p.{sl['page']}"
                elif layout == "cards":
                    assert len(sl["cards"]) >= 2, f"Bad cards in {ref} p.{sl['page']}"
                elif layout == "bullets":
                    assert len(sl["bullets"]) >= 2, f"Bad bullets in {ref} p.{sl['page']}"

            for sub in book:
                assert "What Victor" not in sub["heading"], f"Spoiler heading in {ref}: {sub['heading']}"
                for blk in sub["blocks"]:
                    txt = json.dumps(blk)
                    assert "What Victor" not in txt, f"Spoiler text in {ref}"
                    assert not re.search(r"victor|velu|mannar", txt, re.I), f"Story name leaked in {ref}: {txt[:120]}"
                    assert not re.search(r"\b(the|a|an)\s+(the|a|an)\b", txt, re.I), f"Double article in {ref}: {txt[:120]}"
                    if blk["kind"] == "table":
                        total_tables += 1

            total_slides += len(slides)
            total_book_subs += len(book)
            domain_out[ref] = {
                "slides": slides,
                "examPoints": exam_pts,
                "book": book,
            }

        out_path = BRIEFINGS / f"m{d}.json"
        serialized = json.dumps(domain_out, indent=2, ensure_ascii=False) + "\n"
        assert not re.search(r"victor|velu|mannar", serialized, re.I), f"Story name leaked in m{d}.json"
        out_path.write_text(serialized, encoding="utf-8")

    print(
        f"Extracted 41 sections: {total_slides} slides ({dict(layout_counts)}), "
        f"{total_book_subs} book subsections ({total_tables} tables)."
    )


if __name__ == "__main__":
    slides_by_ref, exam_by_ref, exam_pages_by_ref = extract_slides()
    map_slides_to_scenes(slides_by_ref, exam_by_ref, exam_pages_by_ref)
    book_by_ref = extract_book()
    validate_and_write(slides_by_ref, exam_by_ref, book_by_ref)
