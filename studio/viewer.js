import * as T from "../vendor/three-runtime.min.js";
import {buildPortrait} from "./portrait.js?v=2";

const viewer=document.querySelector(".viewer");
const canvas=viewer.querySelector("canvas");
const reset=document.querySelector("#reset");
const expand=document.querySelector("#expand");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const overlay=document.querySelector("dialog");
const home=document.querySelector(".visual");
const pose={spin:-.235,turn:.098,nod:0};
let down=null,raf=0,last=0,visible=true,greeting=0;

async function start(){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"});
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-800,800,800,-800,10,6000);
  camera.position.set(0,-655,3200);
  const light=new T.DirectionalLight(0xfff8f0,2.12);
  light.position.set(-700,800,1400);
  const rim=new T.DirectionalLight(0xe8ecff,1.7);
  rim.position.set(1300,700,-900);
  scene.add(new T.HemisphereLight(0xffffff,0xc7cad6,1.82),light,rim);
  const [texture,back]=await Promise.all(["masood","nape"].map(name=>
    new T.TextureLoader().loadAsync("./assets/"+name+".webp")));
  back.colorSpace=T.SRGBColorSpace;
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const {root,pivot}=buildPortrait(texture,back);
  root.rotation.y=pose.spin;
  pivot.rotation.y=pose.turn;
  scene.add(root);
  function paint(now){
    raf=0;
    if(!visible || document.hidden) return;
    const t=Math.min(64,now-last);
    last=now;
    const ease=reduced.matches?1:1-Math.exp(-t/(down?40:100));
    const age=(now-greeting)/950;
    const nod=greeting && !reduced.matches && age<1 ? Math.sin(Math.PI*age)**2 : 0;
    const turn=pose.turn-nod*.06, tilt=pose.nod+nod*.152;
    root.rotation.y+=(pose.spin-root.rotation.y)*ease;
    pivot.rotation.y+=(turn-pivot.rotation.y)*ease;
    pivot.rotation.x+=(tilt-pivot.rotation.x)*ease;
    renderer.render(scene,camera);
    viewer.classList.add("ready");
    const error=Math.abs(pose.spin-root.rotation.y)+Math.abs(turn-pivot.rotation.y)+Math.abs(tilt-pivot.rotation.x);
    if(error>.0005 || (greeting && age<1)) schedule();
  }
  function schedule(){
    if(!raf) raf=requestAnimationFrame(paint);
  }
  function resize(){
    const size=canvas.clientWidth;
    camera.zoom=overlay.open?1.17:1;
    camera.position.y=overlay.open?-549:-655;
    camera.updateProjectionMatrix();
    if(!size) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio*1.28,2.5,1600/size));
    renderer.setSize(size,size,false);
    schedule();
  }
  const center=()=>{
    pose.spin=pose.turn=pose.nod=0;
    root.rotation.y=T.MathUtils.euclideanModulo(root.rotation.y+Math.PI,Math.PI*2)-Math.PI;
    schedule();
  };
  function focusView(){
    viewer.classList.toggle("zoomed",overlay.open);
    expand.setAttribute("aria-label",overlay.open?"Exit close-up":"Open close-up");
    (overlay.open?overlay:home).append(viewer);
    expand.focus({preventScroll:true});
    resize();
  }
  expand.onclick=()=>{
    if(overlay.open) overlay.close();
    else {overlay.showModal();focusView();}
  };
  overlay.onclose=()=>{focusView();expand.focus({preventScroll:true});};
  overlay.onclick=e=>{if(e.target===overlay) overlay.close();};
  reset.onclick=center;
  canvas.onkeydown=e=>{
    if(e.key==="Home") center();
    else if(e.key==="ArrowLeft" || e.key==="ArrowRight"){
      pose.spin+=(e.key==="ArrowLeft"?-1:1)*Math.PI/12;
      schedule();
    } else if(e.key==="Enter" || e.key===" "){
      greeting=performance.now();schedule();
    } else return;
    e.preventDefault();
  };
  const release=()=>{
    pose.turn=pose.nod=0; schedule();
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    down={x:e.clientX,y:e.clientY,start:pose.spin};
    release();
  };
  canvas.onpointermove=e=>{
    if(!e.isPrimary) return;
    if(down) {
      pose.spin=down.start+(e.clientX-down.x)*5.5/canvas.clientWidth;
      pose.nod=T.MathUtils.clamp((e.clientY-down.y)/canvas.clientWidth,-.13,.13);
    } else if(!reduced.matches && e.pointerType==="mouse"){
      pose.turn=(e.offsetX/canvas.clientWidth-.5)*.55;
      pose.nod=(e.offsetY/canvas.clientHeight-.44)*.24;
    }
    schedule();
  };
  canvas.onpointerup=e=>{
    if(!down || !e.isPrimary) return;
    if(Math.hypot(e.clientX-down.x,e.clientY-down.y)<6){
      greeting=performance.now();
      if(reduced.matches) center();
    }
    down=null;release();
  };
  canvas.onpointercancel=()=>{down=null;release();};
  canvas.onlostpointercapture=()=>{down=null;release();};
  canvas.onpointerleave=()=>{if(!down)release();};
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible) schedule();
  }).observe(canvas);
  document.addEventListener("visibilitychange",schedule);
  canvas.addEventListener("webglcontextlost",()=>viewer.classList.remove("ready"));
  canvas.addEventListener("webglcontextrestored",resize);
  resize();
}
start().catch(()=>{
  viewer.classList.add("static");
  canvas.hidden=true;
});
