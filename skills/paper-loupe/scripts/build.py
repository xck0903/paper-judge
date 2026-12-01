"""Render a paper-loupe manifest as portable HTML using Python's standard library."""
import argparse
import base64
import html
import json
import mimetypes
from pathlib import Path
from urllib.parse import urlsplit

def esc(value):
    return html.escape(str(value), quote=True)

def render(source):
    data = json.loads(source.read_text(encoding="utf-8-sig"))
    chapters = data["chapters"]
    if not chapters:
        raise ValueError("At least one chapter is required")
    menu, articles = [], []
    for number, ch in enumerate(chapters, 1):
        menu.append(f'<a href="#c{number}">{number:02d}　{esc(ch["title"])}</a>')
        views, switches = [], []
        for index, fig in enumerate(ch["images"]):
            file = source.parent / fig["file"]
            mime = {".webp":"image/webp",".webm":"video/webm",".mp4":"video/mp4",".svg":"image/svg+xml"}.get(file.suffix.lower()) or mimetypes.guess_type(file.name)[0]
            if mime not in {"image/jpeg","image/png","image/svg+xml","image/webp","image/gif"}:
                raise ValueError(f"Unsupported figure {file.name}")
            uri = base64.b64encode(file.read_bytes()).decode("ascii")
            views.append(f'<figure {"" if index == 0 else "hidden"}><button class="zoom" aria-label="放大当前图"><img src="data:{mime};base64,{uri}" alt="{esc(fig["caption"])}"></button><figcaption>{esc(fig["caption"])}</figcaption></figure>')
            switches.append(f'<button data-view="{index}" aria-pressed="{str(index == 0).lower()}">{esc(fig["label"])}</button>')
        detail = []
        for item in ch["details"]:
            url = item.get("url","")
            ref = esc(item["source"])
            if url:
                if urlsplit(url).scheme not in {"http","https"}:
                    raise ValueError(f"Invalid source URL: {url}")
                ref = f'<a href="{esc(url)}" target="_blank" rel="noreferrer">{ref}</a>'
            detail.append(f'<details><summary>{esc(item["title"])}</summary><p>{esc(item["text"])}</p><small>{ref}</small></details>')
        articles.append(f'<article id="c{number}"><h2>{esc(ch["title"])}</h2><p class="answer">{esc(ch["answer"])}</p><div class="pick">{"".join(switches)}</div>{"".join(views)}{"".join(detail)}</article>')
    template = (Path(__file__).resolve().parents[1]/"assets"/"reader.html").read_text(encoding="utf-8-sig")
    values = {key:esc(data[key]) for key in ("topic","question","thread","verdict")}
    values.update(menu="".join(menu),articles="".join(articles))
    from string import Template
    return Template(template).substitute(values)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    document = render(args.source)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(document, encoding="utf-8")


