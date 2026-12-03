import {paint} from 'treatments';

const show = JSON.parse(document.getElementById("manifest").textContent);
const stage = document.getElementById("stage");
document.documentElement.dataset.theme=show.theme || "keynote";
if (show.accent) document.documentElement.style.setProperty("--deck-accent",show.accent);
function resizePlate() {
  stage.style.setProperty("--plate-scale",stage.getBoundingClientRect().width/1920);
}
new ResizeObserver(resizePlate).observe(stage);
resizePlate();
export const videoState = {element:null,playing:false};

function createScene(item,index) {
  const sc={
    title:item.title,steps:item.notes,mode:item.type,
    draw(_canvas,p,{step,dt}) {paint(item,index,show,videoState,!!sc.group,p,step,dt)}
  };
  if(item.type==="stack"){
    sc.setup=(group,{THREE})=>{
      const loader=new THREE.TextureLoader();
      const geometry=new THREE.PlaneGeometry(2.3,2.3*item.aspect);
      item.frames.forEach((name,i)=>{
        const tex=loader.load(show.media[name]);tex.colorSpace=THREE.SRGBColorSpace;
        const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide,depthWrite:false,opacity:.71});
        const slice=new THREE.Mesh(geometry,mat);
        slice.rotation.x=-Math.PI/2;
        slice.position.y=(i-(item.frames.length-1)/2)*(item.zScale??.11);
        group.add(slice);
      });
    };
    sc.cam=()=>({az:.37,el:.53,d:5.65,shift:.16});
  }
  return sc;
}
export const scenes=show.scenes.map(createScene);
export const i18n={title:show.title,h1:show.title,sub:show.subtitle||"",howto:"滚动讲稿或按上下键推进。",end:"报告结束"};
