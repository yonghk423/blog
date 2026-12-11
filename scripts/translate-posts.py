"""Prepare Sanity postTranslation documents locally using an installed on-device translation command."""
import argparse
import json
import re
import subprocess
from pathlib import Path


KOREAN = re.compile(r"[가-힣ㄱ-ㅎㅏ-ㅣ]")
SENTENCES = re.compile(r"(?<=[.!?。])(?=\s)|(?=\n)")

def text_slots(post):
    for key in ("title", "description"):
        if isinstance(post.get(key), str):
            yield post, key
    for block in post["body"]:
        if block["_type"] == "block":
            for child in block.get("children", []):
                if child["_type"] == "span" and "code" not in child.get("marks", []):
                    yield child, "text"
        elif block["_type"] == "table":
            for cells in [block.get("headers", []), *(r.get("cells", []) for r in block.get("rows", []))]:
                for index in range(len(cells)):
                    yield cells, index
        elif block["_type"] == "image":
            for key in ("alt", "caption"):
                if isinstance(block.get(key), str):
                    yield block, key

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("translator", type=Path, help="Executable accepting and returning a JSON array of strings")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    posts = [
        {"_type": "postTranslation", "language": "en",
         "source": {"_type": "reference", "_ref": post["_id"]},
         "sourceRevision": post["_rev"],
         "title": post["title"], "body": post["body"],
         **({"description": post["seo"]["description"]} if (post.get("seo") or {}).get("description") else {})}
        for post in json.loads(args.source.read_text()) if post.get("body")
    ]
    slots = []
    pending = {}
    for post in posts:
        for record, key in text_slots(post):
            raw = record[key]
            if not isinstance(raw, str) or not KOREAN.search(raw):
                continue
            parts = SENTENCES.split(raw)
            slots.append((record, key, parts))
            for part in parts:
                if KOREAN.search(part):
                    pending.setdefault(part.strip(), None)

    phrases = list(pending)
    if phrases:
        result = subprocess.run(
            [str(args.translator)], input=json.dumps(phrases, ensure_ascii=False),
            text=True, stdout=subprocess.PIPE, check=True,
        )
        for phrase, translated in zip(phrases, json.loads(result.stdout), strict=True):
            translated = translated.strip()
            if not translated:
                raise RuntimeError("The model returned an empty translation")
            pending[phrase] = translated

    for record, key, parts in slots:
        record[key] = "".join(
            part[:len(part) - len(part.lstrip())] + pending[part.strip()] + part[len(part.rstrip()):]
            if KOREAN.search(part) else part for part in parts
        )
    args.output.write_text(json.dumps(posts, ensure_ascii=False))
    print(f"Prepared {len(posts)} English posts")

if __name__ == "__main__":
    main()
