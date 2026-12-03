// The local projector receives the same narration coordinates as the web relay.
const themes = { keynote: "暗场", editorial: "纸白", swiss: "网格", atelier: "画册" };
const actions = { focus: "观察位置", benchmark: "比较样品", curve: "横轴游标", stack: "扫描深度",
  flow: "流程步骤", compare: "对照分界", video: "片段时间", metric: "指标对照" };
function element(tag, cls, content) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (content) node.textContent = content;
  return node;
}
function button(label, id) {
  const b = element("button", "", label);
  b.type = "button"; b.id = id;
  return b;
}
const clamp = n => Math.max(0, Math.min(0.999999, n));
function applyTheme(theme) {
  if (Object.hasOwn(themes, theme) && document.documentElement.dataset.theme !== theme) {
    document.documentElement.dataset.theme = theme;
    window.dispatchEvent(new CustomEvent("strata-theme", {detail:theme}));
  }
}
function syncVideo(state, video, frame) {
  state.playing = frame.playing === true;
  if (state.playing && video.readyState >= 2 && Number.isFinite(frame.time)) {
    if (Math.abs(video.currentTime - frame.time) > .14) video.currentTime = frame.time;
    if (video.paused && !video.ended) video.play().catch(()=>{});
  } else if (!video.paused) video.pause();
}
function linkProjector(deck, videoState, launch) {
  let screen, last = "", latest, received = false;
  const isScreen = deck.MODE === "screen";
  function send(force = false) {
    if (!screen || screen.closed) return;
    const {k,f} = deck.posFromScroll(), v = videoState.element;
    const message = {tag:"strata-frame", k, f, ...deck.U, theme:document.documentElement.dataset.theme,
      playing:!!v && videoState.playing, time:v?.currentTime || 0};
    const key = JSON.stringify(message);
    if (force || key !== last) { last=key; screen.postMessage(message,"*"); }
  }
  if (launch) launch.onclick = () => {
    const url = new URL(location.href);
    url.searchParams.set("screen","1"); url.hash="";
    screen = window.open(url.href, "stage"+performance.timeOrigin, "popup,width=1280,height=720");
    if (!screen) document.querySelector("#howto").textContent="请在浏览器地址栏允许弹出观众窗，然后再点一次。";
    else screen.focus();
  };
  addEventListener("message", event => {
    const m = event.data;
    if (screen && event.source === screen && m?.tag === "strata-ready") {send(true);return;}
    if (!isScreen || !window.opener || event.source !== window.opener || m?.tag !== "strata-frame") return;
    if (!Number.isInteger(m.k) || !deck.STEPS[m.k] || !Number.isFinite(m.f)) return;
    received = true; latest = m;
    deck.remotePos = {k:m.k,f:m.f}; deck.followRemote = true;
    Object.assign(deck.U, {az:m.az,el:m.el,zoom:m.zoom}); applyTheme(m.theme);
  });
  if (isScreen && window.opener) {
    const announce = () => window.opener.postMessage({tag:"strata-ready"},"*");
    announce();
    const retry = setInterval(()=>{if(received || !window.opener || window.opener.closed)clearInterval(retry);else announce();},400);
  }
  return () => {
    if (!isScreen) {send();return;}
    const v = videoState.element;
    if (!latest || !v) return;
    syncVideo(videoState,v,latest);
  };
}
export function initConsole(deck, scenes, videoState, {web = false} = {}) {
  const manifest=JSON.parse(document.querySelector("#manifest").textContent);
  applyTheme(manifest.theme || "keynote");
  const previous = deck.onFrame;
  let relayFrame;
  if (web) {
    deck.stageState = () => ({theme:document.documentElement.dataset.theme,
      playing:!!videoState.element && videoState.playing, time:Number((videoState.element?.currentTime || 0).toFixed(2))});
    deck.applyStageState = frame => {
      applyTheme(frame.theme);
      if (deck.MODE==="screen") relayFrame=frame;
    };
  }
  if (deck.MODE === "screen") {
    const projectTick = web ? null : linkProjector(deck,videoState,null);
    deck.onFrame = () => { previous?.();projectTick?.(); if(relayFrame && videoState.element)syncVideo(videoState,videoState.element,relayFrame); };
    return;
  }
  const dock = element("nav","stage-dock");
  dock.setAttribute("aria-label","讲者控制台");
  const jump = button("选择场景","sceneJump"), theme = button("主题","themePreview");
  const play = button("原速播放","play"), project=button("观众窗 ↗","project");
  play.hidden=true;
  const slider = element("div","cue-slider"),sliderLabel = element("span","cue-label","讲解进度");
  slider.id="sceneProgress";slider.setAttribute("role","slider");slider.tabIndex=0;
  slider.setAttribute("aria-valuemin","0");slider.setAttribute("aria-valuemax","100");
  const rail=element("div","cue-rail");rail.append(element("i","cue-fill"),element("i","cue-thumb"));
  slider.append(sliderLabel,rail);
  const menu = element("div","dock-menu"); menu.id="sceneMenu";menu.hidden=true;
  const palette = element("div","dock-palette");palette.id="themeMenu";palette.hidden=true;
  for (const [b, panel] of [[jump,menu],[theme,palette]]) {
    b.setAttribute("aria-expanded","false");b.setAttribute("aria-controls",panel.id);
  }
  function dismiss(){
    menu.hidden=true;palette.hidden=true;jump.setAttribute("aria-expanded","false");theme.setAttribute("aria-expanded","false");
  }
  function toggle(panel,b){
    const open=panel.hidden;dismiss();
    if(open){panel.hidden=false;b.setAttribute("aria-expanded","true");panel.querySelector("[aria-current=true], [aria-pressed=true], button")?.focus({preventScroll:true});}
  }
  jump.onclick=()=>toggle(menu,jump);theme.onclick=()=>toggle(palette,theme);
  document.addEventListener("pointerdown",e=>{if(!dock.contains(e.target))dismiss();});
  dock.addEventListener("keydown",e=>{
    if(e.key==="Escape"){const b=menu.hidden?theme:jump;dismiss();b.focus();e.stopPropagation();}
    if(menu.contains(e.target)||palette.contains(e.target)){
      const items=[...e.target.parentElement.querySelectorAll("button")],i=items.indexOf(e.target);
      if(["ArrowDown","ArrowUp"].includes(e.key)&&i>=0){e.preventDefault();e.stopPropagation();items[(i+(e.key==="ArrowDown"?1:-1)+items.length)%items.length].focus();}
    }
  });
  let active=-1, progress=0;
  function seek(i,p){
    if (!scenes[i])return;
    videoState.playing=false;videoState.element?.pause();
    // Keep both ends inside the step after the browser rounds scrollY to pixels.
    progress=clamp(p);
    const count=scenes[i].steps.length;
    const offset=Math.max(.002,Math.min(count-.002,progress*count));
    deck.scrollToPos(deck.firstOf[i]+Math.floor(offset),offset%1,false);
  }
  scenes.forEach((s,i)=>{
    const b=button("","jumpScene"+i);
    b.append(element("span","scene-number",String(i+1).padStart(2,"0")),element("span","",deck.T(s.title).replaceAll("\n","")));
    b.onclick=()=>{seek(i,0);dismiss();jump.focus({preventScroll:true});};
    menu.append(b);
  });
  for(const [id,label] of Object.entries(themes)){
    const b=button(label,"preview-"+id);b.dataset.preset=id;
    b.prepend(element("i","palette-chip"));
    b.onclick=()=>{applyTheme(id);dismiss();theme.focus({preventScroll:true});};palette.append(b);
  }
  const scrub=x=>{const box=rail.getBoundingClientRect();seek(active,(x-box.left)/box.width);};
  slider.onpointerdown=e=>{slider.setPointerCapture(e.pointerId);scrub(e.clientX);};
  slider.onpointermove=e=>{if(slider.hasPointerCapture(e.pointerId))scrub(e.clientX);};
  slider.onkeydown=e=>{
    const shifts={ArrowRight:.03,ArrowLeft:-.03,ArrowUp:.1,ArrowDown:-.1,Home:-1,End:1};
    if (Object.hasOwn(shifts,e.key)){e.preventDefault();e.stopPropagation();seek(active,progress+shifts[e.key]);}
  };
  addEventListener("stage-progress",e=>{if(Number.isFinite(e.detail?.p))seek(e.detail.scene,e.detail.p);});
  dock.append(jump,slider,play,theme);
  if(!web)dock.append(project);
  else {const remote=document.querySelector("#bPresent");if(remote)dock.append(remote);}
  dock.append(menu,palette);document.body.append(dock);
  const projectTick = web ? null : linkProjector(deck,videoState,project);
  play.onclick=async()=>{
    const v=videoState.element;if(!v)return;
    if(videoState.playing){videoState.playing=false;v.pause();}
    else {if(v.ended)v.currentTime=0;try{await v.play();videoState.playing=true;}catch{videoState.playing=false;}}
  };
  const badge=document.createElement("span");badge.className="console-title";badge.textContent="讲者台";
  const brand=document.querySelector(".brand");brand?.append(badge);
  let prevPct=-1, prevTheme="",prevPlaying=null;
  deck.onFrame=()=>{
    previous?.();projectTick?.();
    const {k,f}=deck.posFromScroll(),entry=deck.STEPS[k],i=entry.scene;
    if(i!==active){
      const title=deck.T(scenes[i].title).replaceAll("\n","");
      jump.textContent=String(i+1).padStart(2,"0")+" / "+String(scenes.length).padStart(2,"0")+"  ▾";
      jump.setAttribute("aria-label","选择场景，当前"+title);
      [...menu.children].forEach((b,j)=>b.setAttribute("aria-current",String(j===i)));
      sliderLabel.textContent=actions[scenes[i].mode]||"讲解进度";slider.setAttribute("aria-label",sliderLabel.textContent);active=i;
    }
    progress=clamp((entry.j+f)/entry.n);const pct=Math.round(progress*100);
    if(pct!==prevPct){slider.style.setProperty("--progress",pct+"%");slider.setAttribute("aria-valuenow",pct);prevPct=pct;}
    const currentTheme=document.documentElement.dataset.theme;
    if(currentTheme!==prevTheme){
      theme.textContent="主题 · "+(themes[currentTheme]||"暗场");
      for(const b of palette.children)b.setAttribute("aria-pressed",String(b.dataset.preset===currentTheme));
      prevTheme=currentTheme;
    }
    const v=videoState.element;
    if(v?.ended && videoState.playing)videoState.playing=false;
    play.hidden=!v;
    if(prevPlaying!==videoState.playing){play.textContent=videoState.playing?"跟随讲稿":"原速播放";prevPlaying=videoState.playing;}
  };
}
