"""Package one portable slide deck or a Scroll Remote web directory."""
import argparse
from scene_modes import check_theme, scene_mode, validate_chart, validate_regions, validate_flow, validate_annotations
import base64
import html
import json
import math
import mimetypes
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UP = ROOT / "upstream"
PUBLIC = UP / "public"
ASSETS = ROOT / "assets"

def read(path):
    return path.read_text(encoding="utf-8-sig")

def uri(mime, contents):
    return "data:"+mime+";base64,"+base64.b64encode(contents).decode("ascii")

def manifest(path):
    deck = json.loads(read(path))
    if not deck.get("title") or not deck.get("scenes"):
        raise ValueError("Supply a title and at least one scene")
    check_theme(deck)
    media = {}
    for scene in deck["scenes"]:
        kind = scene["type"] = scene_mode(scene)
        if scene.get('mood') not in (None, 'light', 'dark'):
            raise ValueError('Scene mood must be light or dark')
        for key in ("title","line","source"):
            if not isinstance(scene.get(key), str) or not scene[key].strip():
                raise ValueError(f"Expected nonempty {key} in {kind}")
        if not isinstance(scene["notes"], list) or not scene["notes"] or not all(isinstance(s,str) and s for s in scene["notes"]):
            raise ValueError("Each scene needs at least one speaker step")
        if kind == "stack":
            if not isinstance(scene.get("frames"),list) or len(scene["frames"])<2:
                raise ValueError("Stack requires two or more ordered slices")
            if not all(math.isfinite(scene.get(k,1)) and scene.get(k,1)>0 for k in ("aspect","zScale")):
                raise ValueError("aspect and zScale must be positive")
            scene.setdefault("aspect",1)
            names = [(n, "image/") for n in scene["frames"]]
        elif kind == "video":
            validate_annotations(scene)
            names = [(scene["video"],"video/"),(scene["poster"],"image/")]
        elif kind == "compare":
            if not scene.get("registered") or len(scene.get("pair",[]))!=2 or len(scene.get("labels",[]))!=2:
                raise ValueError("Wipe needs two registered images and two labels")
            names = [(name,"image/") for name in scene["pair"]]
        elif kind in ('curve','benchmark','metric'):
            validate_chart(scene,kind)
            names = []
        elif kind in ('hero', 'closing'):
            if 'imageBox' in scene:
                if not scene.get('image'):
                    raise ValueError('imageBox needs a source image')
                validate_regions({'regions': [{'label': 'opening', 'box': scene['imageBox']}]})
            names = [(scene['image'], 'image/')] if scene.get('image') else []
        elif kind == 'flow':
            validate_flow(scene)
            names = []
        elif kind in ('focus','image'):
            if kind=='focus':
                validate_regions(scene)
            names = [(scene["image"],"image/")]
        else:
            raise ValueError(f"Unknown scene type: {kind}")
        for name,prefix in names:
            if name in media:
                if not media[name].startswith("data:"+prefix):
                    raise ValueError(f"Unexpected media type: {name}")
                continue
            file = path.parent / name
            mime = {".webp":"image/webp",".webm":"video/webm",".mp4":"video/mp4",".svg":"image/svg+xml"}.get(file.suffix.lower()) or mimetypes.guess_type(file.name)[0] or ""
            if not mime.startswith(prefix):
                raise ValueError(f"Unexpected media type: {name}")
            media[name] = uri(mime,file.read_bytes())
    deck["media"] = media
    return deck

def engine():
    js=read(PUBLIC/"js/engine.js")
    # Preserve the upstream camera and scroll timeline. Render 2D data without a GPU.
    start=js.index("  const R3 =")
    stop=js.index("  // ---------- 2D",start)
    init=js[start:stop]
    renderer,setup=init.split("  R3.toneMapping",1)
    renderer=renderer.replace("const R3 = new","R3 = new")
    setup=("  R3.toneMapping"+setup).replace("const cam =","cam =").replace("const S3 =","S3 =")
    js=js[:start]+"  let R3=null, cam, S3;\n  if (scenes.some(s=>s.setup)) { try {\n"+renderer+"  } catch {} }\n  if (R3) {\n"+setup+"  }\n"+js[stop:]
    js=js.replace("R3.setPixelRatio(dpr); R3.setSize","R3?.setPixelRatio(dpr); R3?.setSize")
    js=js.replace("} else { R3.setClearColor", "} else if (R3) { R3.setClearColor")
    js=js.replace("const dt = Math.min", "const minimal = matchMedia('(prefers-reduced-motion: reduce)').matches;\n    const dt = Math.min")
    js=js.replace("if (snap || Math.abs", "if (minimal || snap || Math.abs").replace("if (fadeT < 1)", "if (!minimal && fadeT < 1)")
    js=js.replace("sc.draw && sc.draw", "stage.setAttribute('aria-label', T(sc.title)+' · '+T(st.txt));\n    sc.draw && sc.draw")
    js=js.replace('Math.min(.95, (now - L.t0) / 4500)', 'clamp((now - L.t0) / 4500, 0, .95)')
    return js

def package(source, output, web=False):
    deck=manifest(source)
    js={"three":read(PUBLIC/"vendor/three.module.min.js"),
        "environment":read(PUBLIC/"vendor/RoomEnvironment.js"),
        "engine":engine().replace("'../vendor/RoomEnvironment.js'","'environment'"),
        "treatments":read(ASSETS/"treatments.js"),"scenes":read(ASSETS/"scenes.js"),"local":read(ASSETS/"local.js")}
    start="import {createDeck} from 'engine';import {scenes,i18n,videoState} from 'scenes';const deck=createDeck({scenes,i18n});"
    if web:
        js["remote"]=read(PUBLIC/"js/remote.js").replace("'./engine.js'","'engine'")
        js['remote'] = js['remote'].replace('lang: deck.lang}', 'lang: deck.lang, ...deck.stageState?.()}').replace('function applyRemote(m) {','function applyRemote(m) { deck.applyStageState?.(m);')
        start+="import {initRemote} from 'remote';await initRemote(deck);"
    start+="import {initConsole} from 'local';initConsole(deck,scenes,videoState,{web:"+str(web).lower()+"});"
    doc=read(PUBLIC/"index.html").replace("Scroll&nbsp;Remote","层映").replace('<div class="eyebrow">Open-source demo</div>','')
    doc=doc.replace('<button class="tbtn" id="bLang"','<button hidden class="tbtn" id="bLang"')
    doc=doc.replace('Scroll Remote · 手机遥控的滚动式演示',html.escape(deck["title"]))
    css=read(PUBLIC/"style.css")+read(ASSETS/"stage.css")+read(ASSETS/"console.css")
    doc=doc.replace('<link rel="stylesheet" href="./style.css">',"<style>"+css+"</style>")
    payload=json.dumps(deck,ensure_ascii=False).replace("<",r"\u003c")
    license_text=read(UP/"LICENSE")+"\n"+read(PUBLIC/"vendor/THREE-LICENSE")
    modules={}
    if web:
        output.mkdir(parents=True,exist_ok=True)
        if any(output.iterdir()):
            raise ValueError("Use an empty web output directory")
        public=output/"public"
        public.mkdir()
        for name,code in js.items():
            (public/(name+".js")).write_text(code,encoding="utf-8")
            modules[name]="./"+name+".js"
        shutil.copytree(UP/"worker",output/"worker")
        conf=output/"worker/wrangler.jsonc"
        conf.write_text(read(conf).replace('"name": "scroll-remote"','"name": "strata-stage"').replace('"PUBLIC_ROOMS": "1"','"PUBLIC_ROOMS": "0"'),encoding="utf-8")
        dest=public/"index.html"
    else:
        modules={name:uri("text/javascript",code.encode()) for name,code in js.items()}
        dest=output
        dest.parent.mkdir(parents=True,exist_ok=True)
    includes='<script type="application/json" id="manifest">'+payload+'</script>\n'
    includes+='<script type="text/plain" id="licenses">'+license_text+'</script>\n'
    includes+='<script type="importmap">'+json.dumps({"imports":modules})+'</script>\n'
    includes+='<script type="module">'+start+'</script>'
    doc=doc[:doc.index('<script type="importmap">')]+includes+"\n</body></html>"
    dest.write_bytes("\n".join(line if line.strip() else "" for line in doc.split("\n")).encode("utf-8"))

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("output",type=Path)
    parser.add_argument("--web",action="store_true")
    args=parser.parse_args()
    package(args.source,args.output,args.web)
