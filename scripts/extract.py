"""Rebuild the trainer's question and card banks from the two local PDFs.

Run with Python 3 and Poppler's pdftotext. All page numbers are one-based
physical PDF pages. The source layout is specific to the supplied edition.
"""

import json
import re
import subprocess
from collections import Counter, defaultdict
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
BOOK = ROOT / "ISC2_AI_Cert_Unofficial_Book.pdf"
SLIDES = ROOT / "ISC2_AI_Cert_Unofficial_Book_Slides.pdf"
DATA = ROOT / "src" / "data"
REFS = [f"{d}.{s}" for d in range(1, 7) for s in range(1, 8 if d < 6 else 7)]


def require(condition, message):
    if not condition:
        raise ValueError(message)


def extract(path, mode, *pages):
    args = ["pdftotext", "-enc", "UTF-8", mode]
    if pages:
        start, end = pages
        args.extend(["-f", str(start), "-l", str(end)])
    return subprocess.check_output([*args, path, "-"]).decode("utf-8")


def positioned_pages(path, *pages):
    """Keep text and physical coordinates so adjacent columns never mix."""
    by_page = defaultdict(list)
    for line in extract(path, "-tsv", *pages).splitlines():
        fields = line.split("\t")
        if fields[0] == "5":  # word
            by_page[int(fields[1])].append((float(fields[7]), float(fields[6]), fields[11]))
    for page, words in by_page.items():
        yield page, sorted(words)


def join_words(words):
    # The PDFs wrap compounds such as "owner-known" after their hyphen.
    return " ".join(words).replace("- ", "-")


def cards():
    bank = []
    for page, words in positioned_pages(BOOK, 142, 155):
        # Each flashcard starts at its ID. Cut the table above the page footer.
        starts = [(y, text) for y, x, text in words if x < 110 and re.fullmatch(r"F-\d{3}", text)]
        for (top, card_id), (bottom, _) in zip(starts, starts[1:] + [(780, None)]):
            row = [(x, t) for y, x, t in words if top <= y < bottom]
            term = join_words(t for x, t in row if 110 <= x < 215)
            definition = join_words(t for x, t in row if 215 <= x < 480)
            refs = join_words(t for x, t in row if x >= 480).split(", ")
            require(term and definition.endswith(".") and all(r in REFS for r in refs),
                    f"Check {card_id} on p. {page}: {row}")
            bank.append(dict(id=card_id, term=term, definition=definition, refs=refs, page=page))
    require([c["id"] for c in bank] == [f"F-{i:03}" for i in range(1, 300)], "Check card IDs")
    require({r for card in bank for r in card["refs"]} == set(REFS), "Missing card topic")
    return bank


def question(item_id, ref, prompt, choices, letter, reason, page, source):
    require(len(choices) == 4 and all(c.startswith(k + ". ") for c, k in zip(choices, "ABCD")),
            f"Check choices for {item_id}: {choices}")
    options = [choice[3:] for choice in choices]
    require(ref in REFS and prompt and all(options) and len(set(options)) == 4
            and reason.endswith("."), f"Incomplete question {item_id} on p. {page}")
    return dict(id=item_id, ref=ref, prompt=prompt, options=options, answer="ABCD".index(letter),
                reason=reason, page=page, source=source)


def checks():
    bank = []
    ref = None
    for page, words in positioned_pages(SLIDES):
        first = words[0][2]
        if first in REFS:
            ref = first
        if [w[2] for w in words[:2]] != ["Quick", "check"]:
            continue
        # Each slide has a two-by-two option grid with independently wrapped cells.
        prompt = join_words(t for y, x, t in words if 70 <= y < 145)
        choices = [join_words(t for y, x, t in words if top <= y < bottom and left <= x < right)
                   for top, bottom in [(145, 200), (200, 280)]
                   for left, right in [(0, 360), (360, 720)]]
        answer = join_words(t for y, x, t in words if 280 <= y < 370)
        match = re.fullmatch(r"Answer: ([ABCD])\. (.+)", answer)
        require(match and prompt.endswith("?"), f"Check slide {page}")
        bank.append(question(f"Q-{ref}", ref, prompt, choices, *match.groups(), page, "slides"))
    require([q["ref"] for q in bank] == REFS, "Expected one slide check per topic")
    return bank


def exams():
    # Chapter 8 repeats verbatim after p. 300. Read the first copy only.
    pages = extract(BOOK, "-layout", 160, 297).split("\f")
    keys = {}
    stems = {}
    bank = []
    for page, text in enumerate(pages, 160):
        if not text.strip():
            continue
        lines = [line.strip() for line in text.splitlines() if line.strip()]
        body = "\n".join(lines[1:-1]).replace("-\n", "-")  # drop header and page number
        for item_id, letter, domain in re.findall(r"(E[12]-Q\d{3})\s+([ABCD])\s+([1-6])\b", body):
            keys[item_id] = (letter, domain)
        # Both the original exam and its discussion include each full question.
        # Check both renderings against each other and the separate answer key.
        for block in re.split(r"(?=^E[12]-Q\d{3}\s+Ref\.)", body, flags=re.M)[1:]:
            stem, sep, explanation = block.strip().partition("\nAnswer: ")
            header, content = stem.split("\n", 1)
            item_id, ref = header.split(" Ref. ")
            if not sep:
                stems[item_id] = " ".join(stem.split())
                continue
            letter, reason = explanation.split("\nReason: ")
            require(stems.get(item_id) == " ".join(stem.split()), f"Question mismatch for {item_id}")
            require(keys.get(item_id) == (letter, ref[0]), f"Answer key mismatch for {item_id}")
            prompt, *choices = [" ".join(s.split()) for s in re.split(r"\n(?=[ABCD]\. )", content)]
            bank.append(question(item_id, ref, prompt, choices, letter, " ".join(reason.split()),
                                 page, "book"))
    require([q["id"] for q in bank] == [f"E{n}-Q{i:03}" for n in (1, 2) for i in range(1, 161)],
            "Expected two ordered 160-question exams")
    for exam in (bank[:160], bank[160:]):
        counts = Counter(q["ref"][0] for q in exam)
        require({q["ref"] for q in exam} == set(REFS)
                and [counts[d] for d in "123456"] == [16, 27, 30, 29, 31, 27],
                "Check exam coverage against Table 8.2")
    return bank


if __name__ == "__main__":
    banks = {"cards": cards(), "checks": checks(), "exams": exams()}
    DATA.mkdir(parents=True, exist_ok=True)
    for name, records in banks.items():
        (DATA / f"{name}.json").write_text(json.dumps(records, indent=2, ensure_ascii=False) + "\n",
                                         encoding="utf-8")
        print(f"Validated and wrote {len(records)} {name}")
