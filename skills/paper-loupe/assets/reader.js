"use strict";
const data = JSON.parse(document.querySelector("#data").textContent);
const book = document.querySelector("#book");
const outline = document.querySelector("#contents");
const dialog = document.querySelector("#viewer");
const viewerBody = dialog.querySelector(".viewer-body");
const svgNS = "http://www.w3.org/2000/svg";
const chapters = [];
const sections = [];
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function btn(text, action, cls) {
  const b = el("button", text, cls);
  b.type = "button";
  b.addEventListener("click", action);
  return b;
}
function link(text, href, cls) {
  const a = el("a", text, cls);
  a.href = href;
  return a;
}
function source(text, url) {
  if (!/^https?:\/\//i.test(url || "")) return el("span", text || "");
  const a = link(text, url);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
function photo(file, alt) {
  const im = el("img");
  im.src = data.media[file];
  im.alt = alt || "";
  return im;
}
function register(node, id, name, marker="") {
  node.id = id;
  const a = link("", "#" + id);
  a.append(el("small",marker),el("span",name));
  outline.append(a);
  sections.push({node,a});
}
function sectionTitle(mark,title) {
  const h=el("div",null,"section-heading");
  if(mark) h.append(el("span",mark,"folio"));
  h.append(el("h2",title));
  return h;
}
function classify(item){
  if (["背景","方法","证据","漏洞"].includes(item.category)) return item.category;
  if (/漏洞|边界|复现|弱|竞争|替代|剂量/.test(item.title)) return "漏洞";
  if (/方法|原理|制样|怎么拍|谱图怎么|条件/.test(item.title)) return "方法";
  return /背景|团队|材料|作者/.test(item.title) ? "背景" : "证据";
}
function detail(item){
  const d=el("details",null,"reading-detail");
  d.dataset.category=classify(item);
  const s=el("summary"), parts=item.title.split(/\s*[·｜]\s*/);
  s.append(el("span",d.dataset.category,"category"),el("span",parts.length>1?parts.slice(1).join(" · "):item.title),el("i",null,"cross"));
  const note=el("div",null,"detail-body");
  note.append(el("p",item.text));
  if(item.source){const foot=el("small");foot.append(source(item.source,item.url));note.append(foot);}
  d.append(s,note);
  return d;
}

/* 前后对比：把可比的量并排放，标出关键读数，不让读者自己心算。
   columns 定义列头，rows 每行给 label 和与列头等长的 cells。
   单元格可写成 "值" 或 {"text":"值","tone":"key|dim|warn"}。 */
function deltas(spec){
  if(!spec?.rows?.length||!spec.columns?.length)return null;
  const box=el("section",null,"deltas");
  if(spec.title)box.append(el("h3",spec.title));
  if(spec.note)box.append(el("p",spec.note));
  const table=el("div",null,"delta-table");
  table.style.setProperty("--cols",String(spec.columns.length+1));
  const head=el("div",null,"delta-row head");
  head.append(el("span",spec.rowLabel||""));
  spec.columns.forEach(c=>head.append(el("span",c)));
  table.append(head);
  spec.rows.forEach(r=>{
    const row=el("div",null,"delta-row");
    row.append(el("strong",r.label));
    (r.cells||[]).forEach(cell=>{
      const text=typeof cell==="string"?cell:cell.text;
      const tone=typeof cell==="string"?"":cell.tone||"";
      row.append(el("span",text,"num"+(tone?" "+tone:"")));
    });
    table.append(row);
  });
  box.append(table);
  if(spec.footnote)box.append(el("p",spec.footnote,"delta-note"));
  if(spec.source)box.append(el("p",spec.source,"delta-note"));
  return box;
}

function drawOpening(){
  const hero=el("section",null,"hero"), copy=el("div",null,"hero-copy");
  register(hero,"overview","论证总览","◎");
  if(data.paper)copy.append(source(data.paper.source,data.paper.url));
  const title=el("h1",data.question||data.topic);
  if(data.questionLines?.join("")===data.question) {
    title.replaceChildren(...data.questionLines.map(line=>el("span",line,"headline-line")));
  }
  copy.append(title);
  if(data.summary||data.thread)copy.append(el("p",data.summary||data.thread,"deck"));
  if(data.paper?.title)copy.append(el("p",data.paper.title,"paper-title"));
  hero.append(copy);
  if(data.cover){
    const c=data.cover, figure=el("figure",null,"cover-specimen"), a=link("","#"+c.target);
    a.append(photo(c.file,c.caption));
    a.setAttribute("aria-label","定位原图 "+c.label);
    a.addEventListener("click",()=>chapters.find(ch=>ch.id===c.target)?.chooseLetter(c.panel));
    const caption=el("figcaption");
    caption.append(el("b",c.label,"spec-label"),el("span",c.caption),el("small",c.credit));
    figure.append(a,caption);
    hero.append(figure);
  }
  book.append(hero);
  const spine=data.spine||[];
  if(spine.length){
    const band=el("section",null,"logic");
    band.append(el("h2","论证主线"));
    const row=el("div",null,"spine");
    spine.forEach((s,i)=>{
      const a=link("","#"+s.target);
      a.append(el("small",String(i+1).padStart(2,"0")+" / "+s.label),el("b",s.title));
      if(s.weak){a.classList.add("weak");a.append(el("span","待检验","weak-mark"));}
      row.append(a);
    });
    band.append(row);book.append(band);
  }
  if(data.intro){
    const s=el("section",null,"opening");register(s,"opening","背景与团队","01");
    s.append(sectionTitle("背景",data.intro.title||"问题从哪里来？"));
    if(data.intro.body)s.append(el("p",data.intro.body,"chapter-lead"));
    const cards=el("div",null,"intro-cards");
    (data.intro.cards||[]).forEach(c=>{
      const card=el("div");card.append(el("h3",c.title),el("p",c.text));cards.append(card);
    });
    if(cards.childElementCount)s.append(cards);
    if(data.intro.team)s.append(detail({category:"背景",title:"谁完成了哪些测量？",text:data.intro.team}));
    const cmp=deltas(data.intro.deltas);
    if(cmp)s.append(cmp);
    (data.intro.items||[]).forEach(it=>s.append(detail(it))); book.append(s);
  }
  (data.widgets||[]).forEach(spec=>book.append(PaperModules.widget(spec)));
  if(data.model){
    const m=data.model, legacy=el("details",null,"legacy-model");
    const layers=el("div",null,"legacy-layers");
    layers.setAttribute("role","img");layers.setAttribute("aria-label",m.caption);
    for(let i=0;i<4;i++){const im=photo(m.file,"");im.style.setProperty("--slice",String(i));layers.append(im);}
    const toggle=btn("展开层片",()=>{const on=layers.classList.toggle("separated");toggle.textContent=on?"合拢层片":"展开层片";toggle.setAttribute("aria-pressed",String(on));});
    toggle.setAttribute("aria-pressed","false");
    legacy.append(el("summary",m.title),layers,toggle,el("p",m.caption));
    book.append(legacy);
  }
}

function spotlight(scene,boxes){
  scene.querySelector(".shade")?.remove();
  if(!boxes?.length)return;
  const svg=document.createElementNS(svgNS,"svg");
  svg.classList.add("shade");
  svg.setAttribute("aria-hidden","true");
  svg.setAttribute("viewBox","0 0 100 100");
  svg.setAttribute("preserveAspectRatio","none");
  const path=document.createElementNS(svgNS,"path");
  path.setAttribute("fill-rule","evenodd");
  path.setAttribute("d","M0 0H100V100H0Z "+boxes.map(([x,y,w,h])=>"M"+x+" "+y+"h"+w+"v"+h+"h-"+w+"Z").join(" "));
  svg.append(path);scene.append(svg);
}
function rect(node,box){
  ["left","top","width","height"].forEach((key,i)=>node.style[key]=box[i]+"%");
}
function plate(image, panels, number, onSelect){
  const view=el("div",null,"viewport"),scene=el("div",null,"picture");
  const img=photo(image.file,image.caption);
  scene.append(img);view.append(scene);
  const setAspect=()=>{if(img.naturalWidth)view.style.aspectRatio=img.naturalWidth+"/"+img.naturalHeight;};
  img.addEventListener("load",setAspect);setAspect();
  panels.forEach((p,i)=>p.boxes.forEach((box,k)=>{
    const region=onSelect?btn("",()=>onSelect(i),"region"):el("span",null,"region");
    region.dataset.index=i;rect(region,box);
    region.setAttribute("aria-label","定位 "+number+p.letter+" "+p.title);
    if(!k)region.append(el("span",number+p.letter));
    scene.append(region);
  }));
  let scale=1, panel;
  function select(i){
    panel=panels[i];
    spotlight(scene,panel?.boxes);
    scene.querySelectorAll(".region").forEach(r=>r.classList.toggle("active",+r.dataset.index===i));
    if(scale>1)center();
  }
  function center(){
    const [x,y,w,h]=panel?.boxes?.[0]||[0,0,100,100];
    view.scrollTo(Math.max(0,(x+w/2)*scene.clientWidth/100-view.clientWidth/2),Math.max(0,(y+h/2)*scene.clientHeight/100-view.clientHeight/2));
  }
  const toolbar=el("div",null,"zoom-tools");
  function zoom(z){
    scale=z;scene.style.width=(z*100)+"%";view.dataset.zoom=z;
    toolbar.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.z)===z)));
    center();
  }
  scene.addEventListener("transitionend",event=>{
    if(event.propertyName==="width")center();
  });
  const stops=[1,1.5,2.2];
  stops.forEach(z=>{const b=btn(z+"×",()=>zoom(z));b.dataset.z=z;b.setAttribute("aria-label","原图缩放 "+z+" 倍");toolbar.append(b);});
  view.addEventListener("wheel",e=>{
    if(!e.ctrlKey)return;
    e.preventDefault();
    zoom(stops[Math.max(0,Math.min(stops.length-1,stops.indexOf(scale)+(e.deltaY<0?1:-1)))]);
  },{passive:false});
  let drag,suppressClick=false;
  view.addEventListener("pointerdown",e=>{
    if(scale===1||e.button!==0||e.pointerType==="touch")return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:view.scrollLeft,top:view.scrollTop};
  });
  view.addEventListener("pointermove",e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)>5){suppressClick=true;view.setPointerCapture(e.pointerId);}
    if(suppressClick){view.scrollLeft=drag.left-dx;view.scrollTop=drag.top-dy;}
  });
  const end=()=>{drag=null;setTimeout(()=>{suppressClick=false;},0);};
  view.addEventListener("pointerup",end);view.addEventListener("pointercancel",end);
  view.addEventListener("pointerleave",()=>{if(!suppressClick)drag=null;});
  view.addEventListener("click",e=>{if(suppressClick){e.preventDefault();e.stopImmediatePropagation();}},true);
  img.draggable=false;zoom(1);
  return {view,toolbar,select};
}
function showCompare(title,current,right,reason){
  dialog.querySelector("h2").textContent=title;
  const cols=el("div",null,"compare-panes");
  const switches=el("div",null,"viewer-switch");
  function pane(label, image, imageControls, caption){
    const f=el("figure",null,"compare-pane");
    const head=el("div",null,"pane-head");
    head.append(el("b",label));if(imageControls)head.append(imageControls);
    f.append(head,image);
    if(caption)f.append(el("figcaption",caption));return f;
  }
  if(current){
    const m=plate(current.image,current.panels,current.number);
    m.select(current.index);
    cols.append(pane("主文原图 · "+current.number+(current.panels[current.index]?.letter||""),m.view,m.toolbar,current.image.caption));
  }
  const r=el("div",null,"peer-content");r.append(right.node);
  cols.append(pane(right.title,r,null,right.caption));
  if(current){
    ["双栏对照","只看主图","只看对照图"].forEach((t,i)=>{
      const b=btn(t,()=>{cols.dataset.solo=String(i);[...switches.children].forEach((n,j)=>n.setAttribute("aria-pressed",String(i===j)));});
      b.setAttribute("aria-pressed",String(i===0));switches.append(b);
    });
    cols.dataset.solo="0";
  }else cols.classList.add("alone");
  viewerBody.replaceChildren(switches,cols);
  if(reason)viewerBody.append(el("p",reason,"mutual"));
  if(!dialog.open)dialog.showModal();
}
function showSI(key,reason,current){
  const s=data.supports[key];
  showCompare(s.label+" · "+s.title,current,{title:s.label,node:photo(s.file,s.title),caption:[s.hint,s.role,s.source].filter(Boolean).join("\n")},reason&&"互证关系　"+reason);
}
dialog.querySelector(".close-viewer").onclick=()=>dialog.close();
dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener("close",()=>viewerBody.replaceChildren());
function chapter(c,idx){
  const number=String(idx+1), ch=el("article",null,"chapter");
  register(ch,"c"+number,c.short||c.title,String(idx+2).padStart(2,"0"));
  ch.append(sectionTitle("图 "+number,c.title),el("p",c.answer,"chapter-lead"));
  const panels=c.panels||[], image=c.images[0], space=el("div",null,"workspace"),fig=el("figure",null,"original"),notes=el("div",null,"notes");
  const mainPlate=plate(image,panels,number,i=>select(i));
  const head=el("div",null,"figure-head");head.append(el("span",c.source||image.label),mainPlate.toolbar);
  fig.append(head,mainPlate.view,el("figcaption",image.caption));
  const tabrow=el("div",null,"tabrow"),tabs=el("div",null,"pick"),progress=el("small",null,"progress"),info=el("div",null,"reading");
  info.setAttribute("aria-live","polite");tabrow.append(tabs,progress);notes.append(tabrow,info);
  let selected=0;
  function current(){return {image,number,panels,index:selected};}
  function select(i){
    selected=i;const p=panels[i];if(!p)return;
    mainPlate.select(i);
    [...tabs.children].forEach((b,j)=>b.setAttribute("aria-pressed",String(j===i)));
    progress.textContent=(i+1)+" / "+panels.length;
    const lead=el("div",null,"evidence-line");lead.append(el("span",p.evidence||"见原图图注","evidence"));
    const linked=el("div",null,"links");
    (p.links||[]).forEach(([key,why])=>{
      const b=btn("",()=>showSI(key,why,current()));
      b.append(el("b",data.supports[key].label),el("span",why),el("i","↗"));linked.append(b);
    });
    info.replaceChildren(lead,el("h3",p.title),el("h4","看哪里 · 看到什么"),el("p",p.text),el("h4","论证作用"),el("p",p.role));
    if(linked.childElementCount) info.append(el("h4","关联补图"),linked);
  }
  panels.forEach((p,i)=>tabs.append(btn(p.letter,()=>select(i))));
  if(panels.length){
    select(0);space.tabIndex=0;space.setAttribute("aria-label","图 "+number+" 工作台，左右键切换子图");
    space.addEventListener("keydown",e=>{
      if(!["ArrowLeft","ArrowRight"].includes(e.key))return;e.preventDefault();
      select((selected+(e.key==="ArrowLeft"?-1:1)+panels.length)%panels.length);
      if(tabs.contains(e.target))tabs.children[selected].focus();
    });
  }else{tabrow.hidden=true;info.append(el("h3",image.label),el("p",image.explain||image.caption));}
  space.append(fig,notes); ch.append(space);
  const tools=el("div",null,"teaching");
  (c.widgets||[]).forEach(w=>{
    const b=btn(w.title||"原理示意",()=>showCompare(w.title||"原理对照",current(),{title:"原创教学示意",node:PaperModules.widget(w)}));
    tools.append(b);
  });
  c.images.slice(1).forEach(v=>tools.append(btn(v.label,()=>showCompare(v.label,current(),{title:"补充视图",node:photo(v.file,v.caption),caption:v.explain||v.caption}))));
  if(tools.childElementCount){tools.prepend(el("span","对照阅读"));ch.append(tools);}
  const cmp=deltas(c.deltas);
  if(cmp)ch.append(cmp);
  if(c.role){
    const wrap=el("div",null,"chapter-take");
    wrap.append(el("span","这一章的结论","take-label"),el("p",c.role,"chapter-role"));
    ch.append(wrap);
  }
  (c.details||[]).forEach(item=>ch.append(detail(item)));
  if(c.next)ch.append(link(c.next+"　→",idx+1<data.chapters.length?"#c"+(idx+2):"#verdict","next"));
  book.append(ch);
  chapters.push({id:ch.id,chooseLetter(l){const i=panels.findIndex(p=>p.letter===l);if(i>=0)select(i);}});
}
function drawAppendix(){
  if(!data.supports||!Object.keys(data.supports).length)return;
  const section=el("section",null,"appendix");register(section,"support","补图索引","SI");
  section.append(sectionTitle("SI","补图索引"));
  const grid=el("div",null,"support-grid");
  Object.entries(data.supports).forEach(([key,s])=>{const b=btn("",()=>showSI(key,null,null));b.append(el("b",s.label),el("span",s.title));grid.append(b);});
  section.append(grid);book.append(section);
}
document.querySelector("#topic").textContent=data.topic;
drawOpening();data.chapters.forEach(chapter);drawAppendix();
const verdict=PaperModules.verdict(data);
register(verdict,"verdict","证据裁决","◆");book.append(verdict);
const densityButtons=[...document.querySelectorAll("[data-density]")];
densityButtons.forEach(b=>b.addEventListener("click",()=>{
  const deep=b.dataset.density==="deep";
  densityButtons.forEach(t=>t.setAttribute("aria-pressed",String(t===b)));
  document.querySelectorAll("details.reading-detail").forEach(d=>{
    if(!deep||["方法","漏洞"].includes(d.dataset.category))d.open=deep;
  });
}));
let scheduled=false;
function spy(){
  const active=[...sections].reverse().find(({node})=>node.getBoundingClientRect().top<=130)||sections[0];
  sections.forEach(s=>{if(s===active)s.a.setAttribute("aria-current","location");else s.a.removeAttribute("aria-current");});
  scheduled=false;
}
addEventListener("scroll",()=>{if(!scheduled){scheduled=true;requestAnimationFrame(spy);}},{passive:true});
spy();
