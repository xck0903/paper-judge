// Local projector uses messages between this document and its own child window.
export function localControls(deck, videoState) {
  const button=document.getElementById('project'),play=document.getElementById('play');
  let projector=null,last='',received=false;
  function snapshot(){
    const pos=deck.posFromScroll(),v=videoState.element;
    return {tag:'strata-frame',k:pos.k,f:pos.f,az:deck.U.az,el:deck.U.el,zoom:deck.U.zoom,
      playing:!!v&&videoState.playing,time:v&&videoState.playing?v.currentTime:0};
  }
  function send(force=false){
    if(!projector||projector.closed)return;
    const frame=snapshot(),key=JSON.stringify(frame);
    if(force||key!==last){last=key;projector.postMessage(frame,'*')}
  }
  button.hidden=deck.MODE==='screen';
  button.onclick=()=>{
    const url=new URL(location.href);url.searchParams.set('screen','1');url.hash='';
    projector=window.open(url.href,'strata'+performance.timeOrigin,'popup,width=1200,height=720');
    if(!projector)document.getElementById('howto').textContent='请允许此文件打开观众窗，或在同一文件地址后加 ?screen=1 进入放映。';
  };
  play.onclick=async()=>{
    const v=videoState.element;if(!v)return;
    if(videoState.playing){v.pause();videoState.playing=false}
    else{if(v.ended)v.currentTime=0;try{await v.play();videoState.playing=true}catch{videoState.playing=false}}
    send(true);
  };
  let latest=null;
  window.addEventListener('message',e=>{
    if(projector && e.source===projector && e.data?.tag==='strata-ready'){send(true);return}
    const m=e.data;
    if(!window.opener||e.source!==window.opener||m?.tag!=='strata-frame'||!Number.isInteger(m.k))return;
    received=true;latest=m;deck.remotePos={k:m.k,f:m.f};deck.followRemote=true;
    Object.assign(deck.U,{az:m.az,el:m.el,zoom:m.zoom});
  });
  deck.onFrame=()=>{
    const v=videoState.element;
    if(deck.MODE==='screen'){
      if(latest && v){
        if(latest.playing){videoState.playing=true;if(Math.abs(v.currentTime-latest.time)>.12)v.currentTime=latest.time}
        else{videoState.playing=false;v.pause()}
      }
    }else{
      play.hidden=!v;play.textContent=videoState.playing?'回到讲稿进度':'原速播放';
      if(v?.ended && videoState.playing)videoState.playing=false;
      send();
    }
  };
  if(deck.MODE==='screen' && window.opener){
    window.opener.postMessage({tag:'strata-ready'},'*');
    const retry=setInterval(()=>{if(received||window.opener.closed)clearInterval(retry);else window.opener.postMessage({tag:'strata-ready'},'*')},500);
  }
}

