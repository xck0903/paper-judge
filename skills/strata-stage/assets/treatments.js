// A slide keeps its DOM while the upstream timeline advances. Geometry uses the
// slide's 1920 × 1080 coordinate system; the browser paints text and SVG sharply.
const ns = "http://www.w3.org/2000/svg";
const clamp = (x, lo=0, hi=1) => Math.max(lo, Math.min(hi, x));
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const fmt = (n, digits=2) => Number(n.toFixed(digits)).toLocaleString("en-US", {maximumFractionDigits:digits});
const pad = n => String(n).padStart(2,"0");

function html(parent, tag, cls, value) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (value != null) el.textContent = value;
  parent.append(el);
  return el;
}
function svg(parent, tag, attrs={}, value) {
  const el=document.createElementNS(ns,tag);
  for(const [key,val] of Object.entries(attrs)) el.setAttribute(key,val);
  if(value!=null) el.textContent=value;
  parent.append(el);
  return el;
}
function chart(parent, name, w, h) {
  return svg(parent,"svg",{class:name,viewBox:"0 0 "+w+" "+h,role:"img"});
}
function image(parent, url, label, cls="") {
  const el=html(parent,"img",cls);
  el.alt=label;el.draggable=false;el.src=url;return el;
}
function label(parent,x,y,value,cls="",align="start") {
  return svg(parent,"text",{x,y,class:cls,"text-anchor":align},value);
}
function line(parent,x1,y1,x2,y2,cls) {
  return svg(parent,"line",{x1,y1,x2,y2,class:cls});
}
function svgImage(parent,url,w,h) {
  return svg(parent,"image",{href:url,x:0,y:0,width:w,height:h});
}
function footer(root, scene, index, total) {
  const foot=html(root,"footer","plate-foot");
  html(foot,"span","source",scene.source);
  html(foot,"span","folio",pad(index+1)+" / "+pad(total));
}
function heading(root,scene) {
  const head=html(root,"header","plate-head");
  html(head,"span","kind",scene.kind || scene.type);
  html(head,"h2","",scene.type === "stack" ? scene.title : scene.title.replaceAll("\n"," "));
  return head;
}
function opening(root,scene,files) {
  let picture;
  if (scene.imageBox) {
    picture=svg(root,"svg",{class:"opening-picture opening-crop",preserveAspectRatio:"xMidYMid meet",role:"img","aria-label":scene.kind||scene.title});
    const original=new Image();
    original.onload=()=>{
      const w=original.naturalWidth,h=original.naturalHeight;
      const [x,y,a,b]=scene.imageBox;
      picture.setAttribute("viewBox",[x*w,y*h,a*w,b*h].join(" "));
      picture.style.aspectRatio=(a*w)/(b*h);
      svgImage(picture,original.src,w,h);
    };
    original.src=files[scene.image];
  } else if(scene.image){
    picture=image(root,files[scene.image],scene.kind||scene.title,"opening-picture");
  }
  const text=html(root,"section","opening-copy");
  html(text,"div","kind",scene.kind || (scene.type==="hero"?"开场":"结论"));
  html(text,"h2","opening-title",scene.title);
  html(text,"p","opening-line",scene.line);
  return p=>{
    const movement=motion.matches?0:p;
    text.style.transform="translateY("+(-20*movement)+"px)";
    if(picture)picture.style.transform="scale("+(1+movement*.085)+")";
  };
}
function metric(root,scene) {
  heading(root,scene);
  const area=html(root,"section","metric-area");
  html(area,"div","condition",scene.condition);
  const number=html(area,"div","metric-display");
  const value=html(number,"strong","metric-value"),unit=html(number,"span","metric-unit",scene.unit);
  const name=html(area,"p","metric-label"),keys=html(area,"div","metric-keys");
  const chips=scene.values.map(row=>html(keys,"span","",row.label+"  "+(row.bound||"")+fmt(row.value)+" "+scene.unit));
  let active=-1,current=scene.values[0].value;
  return (p,step,dt)=>{
    const i=Math.min(scene.values.length-1,Math.floor(p*scene.values.length)),row=scene.values[i];
    if(i!==active){active=i;chips.forEach((el,j)=>el.classList.toggle("active",j===i));name.textContent=row.label}
    current=motion.matches?row.value:current+(row.value-current)*(1-Math.exp(-dt*12));
    const precision=String(row.value).split(".")[1]?.length || 0;
    value.textContent=(row.bound||"")+fmt(current,Math.min(precision,4));
  };
}
function benchmark(root,scene) {
  const head=heading(root,scene);html(head,"p","condition",scene.condition);
  const c=chart(root,"bench-chart",1736,530), rows=scene.values;
  const low=Math.min(0,...rows.map(r=>r.value-(r.error||0))),high=Math.max(0,...rows.map(r=>r.value+(r.error||0)));
  const left=430,right=1345, X=n=>left+(n-low)/(high-low||1)*(right-left);
  const spacing=Math.min(106,356/rows.length);
  for(let i=0;i<=4;i++){
    const n=low+(high-low)*i/4;
    line(c,X(n),55,X(n),112+(rows.length-1)*spacing+40,"gridline");
    label(c,X(n),35,fmt(n),"axis-num","middle");
  }
  const groups=rows.map((r,i)=>{
    const g=svg(c,"g",{class:"bench-row"}),y=122+i*spacing;
    label(g,0,y+10,r.label,"row-label");
    line(g,X(0),y,X(r.value),y,"base-track");
    const bar=line(g,X(0),y,X(0),y,"data-bar");
    const end=svg(g,"g",{});svg(end,"circle",{r:9,cy:y,class:"endpoint"});
    if(r.bound){
      const sign=r.bound.includes(">")||r.bound==="≥"?1:-1;
      svg(end,"path",{d:"M0 "+y+"h"+(38*sign)+"m"+(-12*sign)+" -10 l"+(12*sign)+" 10 l"+(-12*sign)+" 10",class:"bound-arrow"});
    }
    if(r.error!=null){
      const a=X(r.value-r.error)-X(r.value), b=X(r.value+r.error)-X(r.value);
      svg(end,"path",{d:"M"+a+" "+(y-12)+"v24m0 -12 H"+b+"m0 -12v24",class:"whisker"});
    }
    label(g,1733,y+14,(r.bound||"")+fmt(r.value)+(r.error!=null?" ± "+fmt(r.error):"")+" "+scene.unit,"row-value","end");
    return {g,bar,end,value:r.value};
  });
  html(root,"p","plate-finding",scene.line);
  let elapsed=0;
  return(p,step,dt)=>{
    elapsed+=dt;
    const hot=Math.min(rows.length-1,Math.floor(p*rows.length));
    groups.forEach(({g,bar,end,value},i)=>{
      g.classList.toggle("active",i===hot);
      const t=motion.matches?1:1-Math.pow(1-clamp((elapsed-i*.07)/.85),3);
      const tip=X(value*t);
      bar.setAttribute("x2",tip);end.setAttribute("transform","translate("+tip+" 0)");
    });
  };
}
function curve(root,scene) {
  heading(root,scene);
  const area=html(root,"div","curve-area"), c=chart(area,"curve-svg",1150,565), readout=html(area,"div","readout");
  const sets=scene.series;
  const xs=sets.flatMap(s=>s.points.map(pt=>pt[0])),ys=sets.flatMap(s=>s.points.map(pt=>pt[1]));
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(0,...ys),y1=Math.max(0,...ys);
  const X=x=>112+(x-x0)/(x1-x0||1)*995,Y=y=>440-(y-y0)/(y1-y0||1)*354;
  label(c,12,35,scene.yLabel,"axis-label");label(c,1107,553,scene.xLabel,"axis-label","end");
  for(let i=0;i<=4;i++){
    const v=y0+(y1-y0)*i/4,x=x0+(x1-x0)*i/4;
    line(c,112,Y(v),1107,Y(v),"gridline");
    label(c,90,Y(v)+9,fmt(v),"axis-num","end");label(c,X(x),490,fmt(x),"axis-num","middle");
  }
  const series=sets.map((s,i)=>{
    const cls="trace-"+(i%4),g=svg(c,"g",{class:cls});
    const d=s.points.map(([x,y],j)=>(j?"L":"M")+X(x)+" "+Y(y)).join(" ");
    svg(g,"path",{d,class:"trace"});
    const dot=svg(g,"circle",{r:10,class:"cursor-ring"});
    const read=html(readout,"div","curve-reading "+cls);
    html(read,"span","",s.label);const v=html(read,"strong","");
    return {s,dot,v};
  });
  const delta=sets.length===2?html(readout,"p","curve-delta"):null;
  const guide=line(c,0,70,0,450,"curve-guide");
  const cursor=html(root,"p","plate-finding");
  return p=>{
    const x=x0+(x1-x0)*p,px=X(x);
    guide.setAttribute("x1",px);guide.setAttribute("x2",px);
    const vals=series.map(({s,dot,v})=>{
      const pts=s.points;
      if(x<pts[0][0]||x>pts.at(-1)[0]){dot.style.display="none";v.textContent="量程外";return null}
      const right=Math.max(1,pts.findIndex(pt=>pt[0]>=x)),a=pts[right-1],b=pts[right];
      const y=a[1]+(b[1]-a[1])*((x-a[0])/(b[0]-a[0]));
      dot.style.display="";dot.setAttribute("cx",px);dot.setAttribute("cy",Y(y));v.textContent=fmt(y);
      return y;
    });
    if(delta)delta.textContent=vals.includes(null)?"Δ 量程外":"Δ (A−B)  "+fmt(vals[0]-vals[1]);
    cursor.textContent=scene.xLabel+"   "+fmt(x)+"   ·   相邻采样点线性插值";
  };
}
function regionView(root,scene,files) {
  heading(root,scene);
  const c=chart(root,"focus-view",1736,593), full=files[scene.image];
  const isPan=scene.layout==="cinematic-pan";
  const left=isPan?[0,0,1736,480]:[0,0,763,480],right=[905,0,831,480];
  const whitebox=(box,cls)=>svg(c,"rect",{x:box[0],y:box[1],width:box[2],height:box[3],class:cls});
  whitebox(left,"focus-matte");
  if(!isPan)whitebox(right,"focus-matte");
  const img=new Image();img.src=full;let w=1,h=1,bounds;
  // One normalized coordinate system for the mask, leader and detail crop.
  const overview=svg(c,"svg",{x:left[0],y:left[1],width:left[2],height:left[3]});
  const fullArt=svgImage(overview,full,1,1);
  const shade=svg(overview,"path",{class:"focus-shade","fill-rule":"evenodd"});
  const box=svg(overview,"rect",{class:"focus-frame","vector-effect":"non-scaling-stroke"});
  const leader=!isPan&&svg(c,"path",{class:"focus-leader"});
  const crop=!isPan&&svg(c,"svg",{x:right[0],y:right[1],width:right[2],height:right[3],overflow:"hidden",preserveAspectRatio:"xMidYMid meet"});
  const detail=crop&&svgImage(crop,full,1,1);
  if(!isPan)label(c,0,539,"原图定位","focus-caption");
  const cap=label(c,isPan?0:right[0],543,"","focus-label"), explanation=label(c,isPan?0:right[0],588,"","focus-caption");
  img.onload=()=>{w=img.naturalWidth;h=img.naturalHeight;for(const im of [fullArt,detail].filter(Boolean)){im.setAttribute("width",w);im.setAttribute("height",h)}overview.setAttribute("viewBox","0 0 "+w+" "+h)};
  let rect=[...scene.regions[0].box];
  return(p,step,dt)=>{
    const r=scene.regions[Math.min(step,scene.regions.length-1)];
    const k=motion.matches?1:1-Math.exp(-dt*9);
    rect=rect.map((v,i)=>v+(r.box[i]-v)*k);
    const [x,y,a,b]=rect.map((v,i)=>v*(i%2?h:w));
    const view=[x,y,a,b].join(" ");
    cap.textContent=r.label;explanation.textContent=r.note||"";
    if(isPan){overview.setAttribute("viewBox",view);shade.setAttribute("d","");box.style.display="none";return}
    crop.setAttribute("viewBox",view);
    // Keep neighboring pixels out of the letterbox around a wide/tall crop.
    const cropScale=Math.min(right[2]/a,right[3]/b);
    crop.setAttribute("x",right[0]+(right[2]-a*cropScale)/2);crop.setAttribute("width",a*cropScale);
    crop.setAttribute("y",(right[3]-b*cropScale)/2);crop.setAttribute("height",b*cropScale);
    shade.setAttribute("d","M0 0H"+w+"V"+h+"H0Z M"+x+" "+y+"h"+a+"v"+b+"h"+(-a)+"Z");
    for(const [k,v] of Object.entries({x,y,width:a,height:b}))box.setAttribute(k,v);
    const sc=Math.min(left[2]/w,left[3]/h),lx=(left[2]-w*sc)/2+(x+a)*sc,ly=(left[3]-h*sc)/2+(y+b*.5)*sc;
    leader.setAttribute("d","M"+lx+" "+ly+" H803 L865 240 H905");
  };
}
function flow(root,scene) {
  heading(root,scene);
  const c=chart(root,"flow-chart",1736,490);
  const marker=svg(svg(c,"defs"),"marker",{id:"flow-tip",viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:9,markerHeight:9,orient:"auto-start-reverse"});
  svg(marker,"path",{d:"M0 0 L10 5 L0 10 Z",fill:"var(--accent)"});
  const n=scene.nodes.length,cols=Math.min(n,4), rows=Math.ceil(n/cols), cellWidth=1680/cols,cellHeight=475/rows;
  const positions=new Map(scene.nodes.map((node,i)=>{
    const row=Math.floor(i/cols),col=i%cols;
    return [node.id,{x:28+cellWidth*((row%2?cols-1-col:col)+.5),y:cellHeight*(row+.5)}];
  }));
  const boxWidth=Math.min(350,cellWidth*.8),boxHeight=Math.min(145,cellHeight*.74);
  const links=scene.edges.map(({from,to})=>{
    const a=positions.get(from),b=positions.get(to),horizontal=a.y===b.y;
    const sign=Math.sign(horizontal?b.x-a.x:b.y-a.y);
    const start=[a.x+(horizontal?sign*boxWidth/2:0),a.y+(horizontal?0:sign*boxHeight/2)];
    const end=[b.x-(horizontal?sign*(boxWidth/2+9):0),b.y-(horizontal?0:sign*(boxHeight/2+9))];
    return {from,to,el:svg(c,"path",{class:"flow-edge",d:"M"+start.join(" ")+" L"+end.join(" "),"marker-end":"url(#flow-tip)"})};
  });
  const nodes=scene.nodes.map((node,i)=>{
    const {x,y}=positions.get(node.id),g=svg(c,"g",{class:"flow-node","data-node":node.id});
    svg(g,"rect",{x:x-boxWidth/2,y:y-boxHeight/2,width:boxWidth,height:boxHeight,rx:4});
    label(g,x,y-20,pad(i+1),"node-no","middle");
    const outer=svg(g,"foreignObject",{x:x-boxWidth/2+6,y:y-6,width:boxWidth-12,height:boxHeight/2+6});
    html(outer,"div","node-label",node.label);
    return {id:node.id,g};
  });
  html(root,"p","plate-finding",scene.line);
  return(p,step)=>{
    const active=scene.steps[step].active;
    nodes.forEach(({id,g})=>g.classList.toggle("active",active.includes(id)));
    links.forEach(({from,to,el})=>el.classList.toggle("active",active.includes(to)));
  };
}
function compare(root,scene,files,index) {
  heading(root,scene);
  const stage=html(root,"section","compare-stage"), viewer=html(stage,"div","wipe-view");
  const b=image(viewer,files[scene.pair[1]],scene.labels[1]),a=image(viewer,files[scene.pair[0]],scene.labels[0],"wipe-left");
  const line=html(viewer,"div","wipe-line");html(line,"span","","‹  ›");
  const labels=html(stage,"div","wipe-labels");scene.labels.forEach(s=>html(labels,"span","",s));
  const warning=html(stage,"span","registration-warning");warning.hidden=true;
  const confirm=()=>{
    if(!a.naturalWidth||!b.naturalWidth)return;
    const valid=a.naturalWidth*b.naturalHeight===b.naturalWidth*a.naturalHeight;
    warning.hidden=valid;viewer.hidden=!valid;labels.hidden=!valid;
    warning.textContent="两图宽高比不符，请核对配准。";
    const ratio=a.naturalWidth/a.naturalHeight;
    viewer.style.width=Math.min(1230,525*ratio)+"px";
    viewer.style.height=Math.min(525,1230/ratio)+"px";
  };
  a.addEventListener("load",confirm);b.addEventListener("load",confirm);confirm();
  let dragging=false;
  function seek(e) {
    const r=viewer.getBoundingClientRect();if(!r.width)return;
    dispatchEvent(new CustomEvent("stage-progress",{detail:{scene:index,p:clamp((e.clientX-r.left)/r.width)}}));
  }
  viewer.onpointerdown=e=>{if(document.body.classList.contains("screen"))return;dragging=true;viewer.setPointerCapture(e.pointerId);seek(e)};
  viewer.onpointermove=e=>{if(dragging)seek(e)};viewer.onpointerup=viewer.onpointercancel=()=>dragging=false;
  return p=>{
    const pos=clamp(p)*100+"%";a.style.clipPath="inset(0 calc(100% - "+pos+") 0 0)";line.style.left=pos;
  };
}
function stack(root,scene,files,has3d) {
  const head=heading(root,scene);html(head,"p","stack-line",scene.line);
  const scan=image(root,files[scene.frames[0]],"当前断层切面","scan-plane");
  const axis=html(root,"span","depth-axis","↑ Z");
  const strip=html(root,"div","filmstrip");
  const thumbs=scene.frames.map((f,i)=>image(strip,files[f],"切面 "+(i+1)));
  const measure=html(root,"div","slice-count");
  let prev=-1;
  return(p,step)=>{
    const sweep=scene.notes.length>1 && step>0 ? clamp((p*scene.notes.length-1)/(scene.notes.length-1)):p;
    const z=scene.notes.length===scene.frames.length+1?Math.max(0,step-1):Math.min(scene.frames.length-1,Math.floor(sweep*scene.frames.length));
    const overview=step===0&&has3d;
    root.classList.toggle("orbit",overview);root.parentElement.classList.toggle("orbit",overview);
    scan.style.opacity=overview?"0":"1";axis.hidden=!overview;
    if(z!==prev){
      prev=z;scan.src=files[scene.frames[z]];
      thumbs.forEach((im,i)=>im.classList.toggle("active",i===z));
    }
    measure.textContent=overview?"三维总览 · 可拖动旋转":"切面 "+pad(z+1)+" / "+pad(scene.frames.length);
  };
}
function videoSlide(root,scene,files,state) {
  const head=heading(root,scene);html(head,"p","video-line",scene.line);
  const video=html(root,"video","movie");
  video.muted=true;video.playsInline=true;video.preload="auto";video.poster=files[scene.poster];video.src=files[scene.video];
  state.element=video;state.playing=false;
  const line=html(root,"div","time-track"),progress=html(line,"i","");
  const clock=html(root,"div","movie-time"),cue=html(root,"div","movie-cue");
  return p=>{
    if(!Number.isFinite(video.duration)||video.duration<=0){clock.textContent="00:00.0";cue.hidden=true;return}
    if(!state.playing&&!video.seeking){
      const wanted=Math.min(Math.max(0,video.duration-.05),p*video.duration);
      if(Math.abs(wanted-video.currentTime)>.05)video.currentTime=wanted;
    }
    const t=video.currentTime, m=Math.floor(t/60);
    progress.style.transform="scaleX("+clamp(t/video.duration)+")";clock.textContent=pad(m)+":"+((t%60)<10?"0":"")+(t%60).toFixed(1);
    const ann=(scene.annotations||[]).find(a=>t>=a.start&&t<=a.end);cue.hidden=!ann;if(ann)cue.textContent=ann.label;
  };
}

let activeRoot, update, activeIndex=-1;
export function paint(scene,index,show,state,has3d,p,step,dt) {
  const stage=document.querySelector("#stage");
  if(activeIndex!==index) {
    activeIndex=index;
    if(state.element){state.element.pause();state.element=null;state.playing=false}
    stage.classList.remove("orbit");activeRoot?.remove();
    activeRoot=html(stage,"article","plate");
    activeRoot.dataset.type=scene.type;activeRoot.dataset.index=index;
    stage.dataset.mood=scene.mood || (scene.theme==="studio"?"light":"");
    stage.dataset.type=scene.type;
    switch(scene.type) {
      case "hero":case "closing":update=opening(activeRoot,scene,show.media);break;
      case "metric":update=metric(activeRoot,scene);break;
      case "benchmark":update=benchmark(activeRoot,scene);break;
      case "curve":update=curve(activeRoot,scene);break;
      case "flow":update=flow(activeRoot,scene);break;
      case "focus":update=regionView(activeRoot,scene,show.media);break;
      case "compare":update=compare(activeRoot,scene,show.media,index);break;
      case "stack":update=stack(activeRoot,scene,show.media,has3d);break;
      case "video":update=videoSlide(activeRoot,scene,show.media,state);break;
      case "image":{
        heading(activeRoot,scene);const pic=image(activeRoot,show.media[scene.image],scene.title,"image-proof");
        html(activeRoot,"p","plate-finding",scene.line);
        update=p=>pic.style.transform=motion.matches?"":"scale("+(1+p*.04)+")";break;
      }
    }
    footer(activeRoot,scene,index,show.scenes.length);
  }
  update(p,step,dt);
}
