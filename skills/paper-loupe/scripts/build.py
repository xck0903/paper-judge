"""Pack a paper-loupe reader and its cited figures for offline reading."""
import argparse
import base64
import html
import json
import math
from pathlib import Path
from string import Template

ASSETS = Path(__file__).resolve().parents[1] / "assets"
MIME = {".webp":"image/webp", ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".gif":"image/gif", ".svg":"image/svg+xml"}

def render(source):
    data = json.loads(source.read_text(encoding="utf-8-sig"))
    if not data.get("chapters"):
        raise ValueError("Supply at least one chapter")
    supports = data.get("supports", {})
    paths = []
    for entry in supports.values():
        paths.append(entry["file"])
    if data.get("model"):
        paths.append(data["model"]["file"])
    for chapter in data["chapters"]:
        if not chapter["images"]:
            raise ValueError("Each chapter needs a figure")
        paths.extend(i["file"] for i in chapter["images"])
        for panel in chapter.get("panels", []):
            if not panel["boxes"]:
                raise ValueError("A panel needs coordinates")
            for x,y,w,h in panel["boxes"]:
                if not all(math.isfinite(n) for n in (x,y,w,h)) or min(x,y)<0 or min(w,h)<=0 or x+w>100 or y+h>100:
                    raise ValueError("Panel lies outside its figure")
            for key,relationship in panel["links"]:
                if key not in supports or not relationship:
                    raise ValueError(f"Missing companion or relationship: {key}")
    media = {}
    for name in dict.fromkeys(paths):
        path = source.parent / name
        mime = MIME[path.suffix.lower()]
        media[name] = f"data:{mime};base64,"+base64.b64encode(path.read_bytes()).decode("ascii")
    data["media"] = media
    template = Template((ASSETS/"reader.html").read_text(encoding="utf-8-sig"))
    return template.substitute(title=html.escape(data["topic"]), payload=json.dumps(data,ensure_ascii=False).replace("<",r"\u003c"), script=(ASSETS/"reader.js").read_text(encoding="utf-8-sig"), style=(ASSETS/"reader.css").read_text(encoding="utf-8-sig"))

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path)
    parser.add_argument("output",type=Path)
    args=parser.parse_args()
    document=render(args.source)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(document,encoding="utf8")

