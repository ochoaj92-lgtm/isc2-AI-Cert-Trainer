"""Extract curated AISC 2026 topic guides, SVGs, questions, exams, and flashcards from ISC2_AISC_2026.db."""

import html as html_lib
import json
import random
import re
import sqlite3
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DB_PATH = ROOT / "ISC2_AISC_2026.db"
DATA = ROOT / "src" / "data"
BRIEFINGS = DATA / "briefings"

REFS = [f"{d}.{s}" for d in range(1, 7) for s in range(1, 8 if d < 6 else 7)]
FOUNDATION_MAP = {
    "1.b": "1.1", "1.f": "1.1",
    "1.d": "1.2",
    "1.c": "1.5", "1.e": "1.5",
    "1.a": "1.6",
    "2.a": "2.1", "2.c": "2.1", "2.e": "2.1",
    "2.b": "2.2",
    "2.d": "2.4",
    "3.a": "3.1", "3.b": "3.1",
    "3.d": "3.2",
    "3.c": "3.3",
    "3.e": "3.5",
    "4.a": "4.1",
    "4.b": "4.2",
    "4.c": "4.3",
    "5.a": "5.1",
    "5.b": "5.5",
}
DOMAIN_WEIGHTS = [16, 27, 30, 29, 31, 27]
ALLOWED_SVG_TAGS = {
    "svg", "rect", "text", "line", "polygon", "circle",
    "path", "g", "polyline", "ellipse", "defs", "marker",
}
BOILERPLATE_PREFIXES = ("The children of", "The child topics", "Sub-topics", "The sub-topics")
STORY_RE = re.compile(r"\b(?:victor|velu|mannar\w*)\b", re.I)


def clean_ws(s: str) -> str:
    return " ".join(s.replace("\u00a0", " ").split())


def html_to_paragraphs(raw_html: str | None) -> list[str]:
    if not raw_html:
        return []
    # Split by <p>...</p> blocks when present, otherwise strip tags
    parts = re.findall(r"<p\b[^>]*>(.*?)</p>", raw_html, flags=re.I | re.S)
    if not parts:
        parts = [raw_html]
    out = []
    for part in parts:
        txt = re.sub(r"<[^>]+>", " ", part)
        txt = clean_ws(html_lib.unescape(txt))
        if txt:
            out.append(txt)
    return out


def validate_svg(raw_svg: str | None) -> str | None:
    if not raw_svg or not raw_svg.strip():
        return None
    try:
        root = ET.fromstring(raw_svg)
    except ET.ParseError:
        return None
    for elem in root.iter():
        tag = elem.tag.split("}")[-1].lower()
        if tag not in ALLOWED_SVG_TAGS:
            return None
        for attr, val in elem.attrib.items():
            if attr.lower().startswith("on") or "javascript:" in val.lower():
                return None
    if STORY_RE.search(raw_svg):
        return None
    return raw_svg.strip()


def map_topic_to_ref(topic_num: str) -> str | None:
    parts = topic_num.split(".")
    if len(parts) < 2:
        return None
    prefix = f"{parts[0]}.{parts[1]}"
    if prefix in REFS:
        return prefix
    return FOUNDATION_MAP.get(prefix)


def load_existing_context():
    book_pages: dict[str, int] = {}
    existing_prompts: set[str] = set()
    for d in range(1, 7):
        secs = json.loads((DATA / f"d{d}.json").read_text(encoding="utf-8"))
        for sec in secs:
            book_pages[sec["ref"]] = sec["book"]
            existing_prompts.add(clean_ws(sec["decision"]["prompt"]).lower())
            for b in sec["boss"]:
                existing_prompts.add(clean_ws(b["prompt"]).lower())
    for fname in ("exams.json", "checks.json"):
        for q in json.loads((DATA / fname).read_text(encoding="utf-8")):
            existing_prompts.add(clean_ws(q["prompt"]).lower())
    existing_cards = json.loads((DATA / "cards.json").read_text(encoding="utf-8"))
    return book_pages, existing_prompts, existing_cards


def extract_topic_guides(cur: sqlite3.Cursor):
    by_domain: dict[int, dict[str, list[dict]]] = {d: defaultdict(list) for d in range(1, 7)}
    l3_nodes = cur.execute(
        "SELECT number, title, is_leaf FROM topics WHERE level=3 AND parent GLOB '[1-6].[1-7]' ORDER BY number"
    ).fetchall()
    foundation_nodes = cur.execute(
        "SELECT number, title, is_leaf FROM topics WHERE level=2 AND number GLOB '[1-6].[a-z]' ORDER BY number"
    ).fetchall()

    nodes = [(num, title, leaf, False) for num, title, leaf in l3_nodes] + [
        (num, title, leaf, True) for num, title, leaf in foundation_nodes
    ]

    total_topics = 0
    for code, title, is_leaf, is_foundation in nodes:
        ref = map_topic_to_ref(code)
        if not ref:
            continue
        blocks = cur.execute(
            "SELECT seq, block_type, variant, block_title, caption, html, svg FROM content_blocks WHERE topic_num=? ORDER BY seq",
            (code,),
        ).fetchall()

        overview_paras: list[str] = []
        deep_title = "Technical Deep Dive"
        deep_paras: list[str] = []
        ex_title = "Worked Example"
        ex_paras: list[str] = []
        role_rel = ""
        exam_tip = ""

        for seq, bt, var, btitle, cap, raw_html, raw_svg in blocks:
            paras = html_to_paragraphs(raw_html)
            if bt == "p":
                for p in paras:
                    if seq > 0 and p.startswith(BOILERPLATE_PREFIXES):
                        continue
                    overview_paras.append(p)
            elif bt == "deepdive":
                if btitle:
                    deep_title = clean_ws(btitle)
                deep_paras.extend(paras)
            elif bt == "example":
                if btitle:
                    ex_title = clean_ws(btitle)
                ex_paras.extend(paras)
            elif bt == "callout" and var == "isc2":
                role_rel = " ".join(paras)
            elif bt == "callout" and var == "examtip":
                exam_tip = " ".join(paras)

        overview = " ".join(overview_paras)
        # Skip any rare character-story leak if present
        combined = " ".join([title, overview, deep_title, *deep_paras, ex_title, *ex_paras, role_rel, exam_tip])
        if STORY_RE.search(combined):
            # Neutralize rare story name if any
            raise ValueError(f"Story name found in AISC topic {code}")

        # Pick conceptual leaf SVG (skipping "Sub-topics within..." box trees)
        fig_row = None
        if is_leaf:
            fig_row = cur.execute(
                """
                SELECT caption, svg FROM content_blocks
                WHERE topic_num=? AND block_type='figure'
                  AND COALESCE(caption,'') NOT LIKE '%Sub-topics within%'
                LIMIT 1
                """,
                (code,),
            ).fetchone()
        if not fig_row:
            fig_row = cur.execute(
                """
                SELECT cb.caption, cb.svg FROM content_blocks cb
                JOIN topics t ON cb.topic_num = t.number
                WHERE cb.block_type='figure' AND t.is_leaf=1
                  AND (t.number = ? OR t.number LIKE ?)
                  AND COALESCE(cb.caption,'') NOT LIKE '%Sub-topics within%'
                ORDER BY t.level, t.number
                LIMIT 1
                """,
                (code, code + ".%"),
            ).fetchone()

        figure = None
        if fig_row:
            clean_svg = validate_svg(fig_row[1])
            cap_txt = clean_ws(fig_row[0] or "")
            if clean_svg and cap_txt:
                figure = {"caption": cap_txt, "svg": clean_svg}

        assert overview and deep_paras and ex_paras and role_rel and exam_tip, f"Incomplete topic {code}"

        entry: dict = {
            "code": code,
            "title": clean_ws(title),
            "overview": overview,
            "deepDiveTitle": deep_title,
            "deepDive": deep_paras,
            "exampleTitle": ex_title,
            "example": ex_paras,
            "roleRelevance": role_rel,
            "examTip": exam_tip,
        }
        if is_foundation:
            entry["foundation"] = True
        if figure:
            entry["figure"] = figure

        domain_num = int(ref[0])
        by_domain[domain_num][ref].append(entry)
        total_topics += 1

    # Order topics within each ref: L3 children first, then foundation modules
    for d in range(1, 7):
        out = {}
        for ref in [r for r in REFS if r.startswith(f"{d}.")]:
            items = sorted(by_domain[d][ref], key=lambda x: (bool(x.get("foundation")), x["code"]))
            assert len(items) >= 3, f"{ref} has only {len(items)} AISC topics"
            out[ref] = items
        out_path = BRIEFINGS / f"a{d}.json"
        serialized = json.dumps(out, indent=2, ensure_ascii=False) + "\n"
        assert not STORY_RE.search(serialized), f"Story name leaked in a{d}.json"
        out_path.write_text(serialized, encoding="utf-8")

    return total_topics


def build_question_record(row, ref: str, book_page: int) -> dict | None:
    (
        _qid, topic_num, difficulty, stem,
        opt0, opt1, opt2, opt3, correct_idx,
        why_correct, ww0, ww1, ww2, ww3,
    ) = row
    stem = clean_ws(stem)
    opts = [clean_ws(o) for o in (opt0, opt1, opt2, opt3)]
    if not stem or len(set(opts)) != 4 or any(not o for o in opts):
        return None
    if correct_idx not in (0, 1, 2, 3):
        return None

    wws = [clean_ws(w or "") for w in (ww0, ww1, ww2, ww3)]
    for i in range(4):
        if i != correct_idx and (not wws[i] or wws[i].lower() == "none"):
            return None

    why_c = clean_ws(why_correct)
    if "|Key Reference:" in why_c:
        reason, ref_part = why_c.split("|Key Reference:", 1)
        reason = clean_ws(reason)
        reference = clean_ws(ref_part).rstrip(".")
    else:
        reason = why_c
        reference = "ISC2 AISC 2026"
    if not reason:
        return None

    # Consistency check for 1.1 expert systems trap
    if ref == "1.1":
        low = (stem + " " + reason).lower()
        if any(k in low for k in ("if-then rules", "expert system", "decision table")) and any(
            k in low for k in ("outside ai", "not ai", "not artificial intelligence", "standard software")
        ):
            return None

    blob = " ".join([stem, *opts, reason, reference, *(w for w in wws if w)])
    if STORY_RE.search(blob):
        return None

    l3_prefix = ".".join(topic_num.split(".")[:3]) if len(topic_num.split(".")) >= 3 else topic_num
    return {
        "ref": ref,
        "l3": l3_prefix,
        "difficulty": difficulty,
        "prompt": stem,
        "options": opts,
        "answer": correct_idx,
        "reason": reason,
        "wrongReasons": [None if i == correct_idx else wws[i] for i in range(4)],
        "reference": reference,
        "page": book_page,
        "source": "aisc",
    }


def permute_answer(q: dict, target_ans: int, rng: random.Random) -> dict:
    """Reorder options and wrongReasons so the correct answer lands at target_ans."""
    cur_ans = q["answer"]
    wrong_indices = [i for i in range(4) if i != cur_ans]
    rng.shuffle(wrong_indices)
    new_order = [0, 0, 0, 0]
    new_order[target_ans] = cur_ans
    wi = iter(wrong_indices)
    for pos in range(4):
        if pos != target_ans:
            new_order[pos] = next(wi)
    q = dict(q)
    q["options"] = [q["options"][i] for i in new_order]
    q["wrongReasons"] = [q["wrongReasons"][i] for i in new_order]
    q["answer"] = target_ans
    return q


def extract_questions(cur: sqlite3.Cursor, book_pages: dict[str, int], existing_prompts: set[str]):
    rng = random.Random(20261216)
    rows = cur.execute(
        """
        SELECT q.id, q.topic_num, q.difficulty, q.stem,
               q.opt0, q.opt1, q.opt2, q.opt3, q.correct_idx,
               q.why_correct, q.why_wrong_0, q.why_wrong_1, q.why_wrong_2, q.why_wrong_3
        FROM questions q
        ORDER BY q.id
        """
    ).fetchall()

    pools: dict[str, dict[str, list[dict]]] = defaultdict(lambda: defaultdict(list))
    seen_stems = set(existing_prompts)

    for row in rows:
        ref = map_topic_to_ref(row[1])
        if not ref:
            continue
        rec = build_question_record(row, ref, book_pages[ref])
        if not rec:
            continue
        key = rec["prompt"].lower()
        if key in seen_stems:
            continue
        seen_stems.add(key)
        pools[ref][rec["difficulty"]].append(rec)

    # Shuffle deterministically within each (ref, difficulty) while prioritizing L3 variety
    for ref in REFS:
        for diff in ("easy", "moderate", "challenging"):
            lst = pools[ref][diff]
            rng.shuffle(lst)
            # Round-robin by l3 subtree so every L3 topic appears early
            by_l3 = defaultdict(list)
            for item in lst:
                by_l3[item["l3"]].append(item)
            ordered = []
            l3_keys = sorted(by_l3.keys())
            while any(by_l3.values()):
                for lk in l3_keys:
                    if by_l3[lk]:
                        ordered.append(by_l3[lk].pop(0))
            pools[ref][diff] = ordered

    used_prompts: set[str] = set()

    def pop_one(ref: str, diff_order: tuple[str, ...]) -> dict:
        for diff in diff_order:
            lst = pools[ref][diff]
            while lst:
                cand = lst.pop(0)
                pk = cand["prompt"].lower()
                if pk not in used_prompts:
                    used_prompts.add(pk)
                    return cand
        raise RuntimeError(f"Ran out of questions for {ref} ({diff_order})")

    # Build Practice Exams 3 & 4 (160 each, weights [16, 27, 30, 29, 31, 27])
    all_exams = []
    for exam_no, diff_order in [(3, ("moderate", "easy", "challenging")), (4, ("challenging", "moderate", "easy"))]:
        selected: list[dict] = []
        for d_idx, target_cnt in enumerate(DOMAIN_WEIGHTS, 1):
            d_refs = [r for r in REFS if r.startswith(f"{d_idx}.")]
            # Guarantee at least 2 per quest first, then distribute remainder proportionally
            per_ref = Counter({r: 2 for r in d_refs})
            rem = target_cnt - 2 * len(d_refs)
            for i in range(rem):
                per_ref[d_refs[i % len(d_refs)]] += 1
            for r in d_refs:
                for _ in range(per_ref[r]):
                    selected.append(pop_one(r, diff_order))

        assert len(selected) == 160
        # Balance answer distribution to exact [40, 40, 40, 40]
        targets = [0, 1, 2, 3] * 40
        rng.shuffle(targets)
        for idx, (q, tgt) in enumerate(zip(selected, targets), 1):
            balanced = permute_answer(q, tgt, rng)
            balanced.pop("l3", None)
            balanced["id"] = f"E{exam_no}-Q{idx:03d}"
            all_exams.append(balanced)

    # Build Expanded Boss Pool: 24 per quest (8 easy, 8 moderate, 8 challenging)
    boss_items = []
    for ref in REFS:
        picked = []
        for diff in ("easy", "moderate", "challenging"):
            for _ in range(8):
                picked.append(pop_one(ref, (diff, "moderate", "easy", "challenging")))
        for k, q in enumerate(picked):
            q = dict(q)
            q.pop("l3", None)
            q["id"] = f"B-{ref}-{5 + k}"
            boss_items.append(q)

    exams_out = json.dumps(all_exams, indent=2, ensure_ascii=False) + "\n"
    boss_out = json.dumps(boss_items, indent=2, ensure_ascii=False) + "\n"
    assert not STORY_RE.search(exams_out)
    assert not STORY_RE.search(boss_out)
    (DATA / "aisc_exams.json").write_text(exams_out, encoding="utf-8")
    (DATA / "aisc_boss.json").write_text(boss_out, encoding="utf-8")
    return len(boss_items), len(all_exams)


def base_term(t: str) -> str:
    return clean_ws(re.sub(r"\s*\([^)]+\)$", "", t)).lower()


def extract_flashcards(cur: sqlite3.Cursor, book_pages: dict[str, int], existing_cards: list[dict]):
    existing_terms = {clean_ws(c["term"]).lower() for c in existing_cards}
    existing_bases = {base_term(c["term"]) for c in existing_cards}
    existing_acronyms = set()
    for c in existing_cards:
        for m in re.findall(r"\(([A-Z0-9\-]{2,12})\)", c["term"]):
            existing_acronyms.add(m.lower())

    # Build keyword -> refs index from L2/L3 topic titles + section titles
    ref_titles: dict[str, str] = {}
    for d in range(1, 7):
        for sec in json.loads((DATA / f"d{d}.json").read_text(encoding="utf-8")):
            ref_titles[sec["ref"]] = sec["title"].lower()
    l23_rows = cur.execute("SELECT number, title FROM topics WHERE level IN (2,3)").fetchall()
    ref_corpus: dict[str, str] = {r: ref_titles[r] for r in REFS}
    for num, title in l23_rows:
        ref = map_topic_to_ref(num)
        if ref:
            ref_corpus[ref] += " " + title.lower()

    ai_signal_re = re.compile(
        r"\b(?:"
        r"ai|artificial intelligence|machine learning|deep learning|neural network|"
        r"language model|llm|genai|generative|rag|retrieval-augmented|"
        r"prompt injection|system prompt|embedding|vector database|vector store|"
        r"guardrail|agentic|autonomous agent|hallucination|model collapse|"
        r"data drift|concept drift|data poisoning|training data|evasion attack|"
        r"model inversion|model extraction|membership inference|machine unlearning|"
        r"watermarking|aibom|ai-bom|mlops|mlsecops|aidlc|differential privacy|"
        r"homomorphic encryption|federated learning|secure multi-party|"
        r"trusted execution|iso/iec 42001|iso/iec 22989|iso/iec 23053|"
        r"iso/iec 23894|iso/iec 5338|nist ai|800-218a|mitre atlas|"
        r"owasp.*(?:llm|ml|agentic)|dspm|ispm|lora|peft|quantization|fine-tuning|"
        r"red teaming|jailbreak|explainability|interpretability|shadow ai|"
        r"eu ai act|conformity assessment|c2pa|slsa|human-in-the-loop|"
        r"human-on-the-loop|model registry|model card|system card|synthetic data|"
        r"trustworthy ai|aicm|saif"
        r")\b",
        re.I,
    )
    noise_terms = (
        "3270", "eui-64", "ipv4", "ipv6", "omb", "cobol", "pbx", "hvac",
        "extinguisher", "subnet", "vlan", "bgp", "ospf", "arp", "icmp",
        "raid", "scada", "biometric", "smart card", "kerberos", "radius",
        "tacacs", "syslog", "snmp", "dnssec", "tls", "ipsec", "x.509",
        "selinux", "access vector cache", "security event management",
    )

    rows = cur.execute("SELECT acronym, term, defn FROM glossary ORDER BY sort_key, id").fetchall()
    selected = []
    seen_terms = set(existing_terms)
    seen_bases = set(existing_bases)

    for acronym, raw_term, raw_defn in rows:
        term = clean_ws(raw_term)
        defn = clean_ws(raw_defn)
        if not term or not defn:
            continue
        if len(term) < 3 or len(term) > 65 or len(defn) < 35 or len(defn) > 300:
            continue
        if not defn.endswith(".") or not term[0].isalpha():
            continue
        if re.match(r"^(A|An|The)\s+[a-z]", term):
            continue
        if len(term.split()) == 1 and re.match(r"^(?:[A-Z][a-z]+\s+){1,3}\([A-Z0-9\-]+\)\s+[A-Z]", defn):
            continue
        low_t = term.lower()
        low_d = defn.lower()
        bt = base_term(term)
        if low_t in seen_terms or bt in seen_bases:
            continue
        if acronym and acronym.lower() in existing_acronyms:
            continue
        if STORY_RE.search(term + " " + defn):
            continue
        if any(n in low_t or n in low_d for n in noise_terms):
            continue

        if not ai_signal_re.search(term + " " + defn):
            continue

        # Map to 1..2 best matching quest refs (excluding 1.7 to preserve profile.spec.ts single-card check)
        scores = []
        words = [w for w in re.findall(r"[a-z0-9\-]{4,}", low_t + " " + low_d) if w not in {"that", "with", "from", "this", "system", "security", "model", "data"}]
        for ref in REFS:
            if ref == "1.7":
                continue
            corpus = ref_corpus[ref]
            sc = 10 if bt in corpus else 0
            sc += sum(1 for w in set(words) if w in corpus)
            if sc > 0:
                scores.append((sc, ref))
        if not scores:
            continue
        scores.sort(key=lambda x: (-x[0], x[1]))
        refs = [r for _, r in scores[:2]]
        seen_terms.add(low_t)
        seen_bases.add(bt)
        if acronym:
            existing_acronyms.add(acronym.lower())
        selected.append((scores[0][0], term, defn, refs))

    # Pick top 140 highest-signal cards, sorted alphabetically by term
    selected.sort(key=lambda x: (-x[0], x[1].lower()))
    top = sorted(selected[:140], key=lambda x: x[1].lower())
    cards_out = [
        {
            "id": f"G-{i:03d}",
            "term": term,
            "definition": defn,
            "refs": refs,
            "page": book_pages[refs[0]],
            "reference": "ISC2 AISC 2026 Glossary",
        }
        for i, (_, term, defn, refs) in enumerate(top, 1)
    ]
    serialized = json.dumps(cards_out, indent=2, ensure_ascii=False) + "\n"
    assert not STORY_RE.search(serialized)
    (DATA / "aisc_cards.json").write_text(serialized, encoding="utf-8")
    return len(cards_out)


def main():
    book_pages, existing_prompts, existing_cards = load_existing_context()
    con = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True)
    cur = con.cursor()
    n_topics = extract_topic_guides(cur)
    n_boss, n_exams = extract_questions(cur, book_pages, existing_prompts)
    n_cards = extract_flashcards(cur, book_pages, existing_cards)
    print(
        f"Extracted AISC 2026 DB: {n_topics} topic guides across 41 sections, "
        f"{n_boss} boss questions, {n_exams} exam questions (Exams 3 & 4), {n_cards} flashcards."
    )


if __name__ == "__main__":
    main()
