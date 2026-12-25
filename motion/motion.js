import {createDisc} from "./disc.js";

const $=s=>document.querySelector(s);
const visual=$(".visual"), canvas=$("#portrait");
const chapters=[...document.querySelectorAll("[data-scene]")];
const dots=document.querySelectorAll(".orbit b");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const disc=createDisc($("#disc"));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);

// One pose per chapter: turn of the body, extra turn of the head, tilt, size.
const poses=[[-.2,.06,0,1],[.42,.14,.05,.87],[-.62,-.12,.03,.87],[.5,.16,.09,.87],[-.42,.1,-.02,.87]];
const look={x:0,y:0};
let portrait=null, down=null, raf=0, last=0, time=0, visible=true;
let scene=0, offset=0, speed=0, nodAt=-1e4, blinkAt=1500, chapter=0;
let slow=0, calm=false, drawn="", acted=0;

// Where the reader is, from 0 (introduction) to the last. Each chapter holds, then hands over.
function measure(){
  const middle=innerHeight*(innerWidth>820?.5:.72);
  const at=chapters.map(c=>{const r=c.getBoundingClientRect();return r.top+r.height/2-middle;});
  let i=0;
  while(i<at.length-2 && at[i+1]<0) i++;
  const f=clamp(-at[i]/(at[i+1]-at[i]),0,1);
  return i+smooth(clamp((f-.3)/.4,0,1));
}

function frame(now){
  raf=0;
  if(!visible || document.hidden) return;
  const still=reduced.matches, gap=now-last, dt=Math.min(100,gap);
  last=now;
  // Without a graphics card every 3D frame is slow. Then redraw the portrait only
  // when it has to move, and rest the disc 4 seconds after the visitor's last action.
  if(portrait && !still && !calm){
    slow=gap>80?slow+1:0;
    calm=slow>3;
  }
  if(!still) time+=dt;
  const target=measure();
  scene=still||calm?target:lerp(scene,target,1-Math.exp(-dt/110));
  if(Math.round(scene)!==chapter){ chapter=Math.round(scene); blinkAt=time; offset=speed=0; }
  disc.draw(scene,time,still);
  dots.forEach((d,i)=>d.style.transform="rotate("+(38+i*24+scene*95+time*.004)+"deg)");
  const pose=scene.toFixed(3)+" "+offset.toFixed(3);
  if(!calm || pose!==drawn || now-nodAt<1100){ portrait?.(now,dt,still||calm); drawn=now-nodAt<1100?"":pose; }
  if(!still && (!calm || now-acted<4000)) wake();
}
function wake(){ if(!raf) raf=requestAnimationFrame(frame); }

async function start(){
  const [T,{buildPortrait}]=await Promise.all([
    import("../vendor/three-runtime.min.js"),import("../studio/portrait.js?v=6")]);
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
  const world=new T.Scene();
  const camera=new T.OrthographicCamera(-800,800,800,-800,10,6000);
  camera.position.set(0,-655,3200);
  const key=new T.DirectionalLight(0xfff8f0,2.12), rim=new T.DirectionalLight(0xe8ecff,1.7);
  key.position.set(-700,800,1400);
  rim.position.set(1300,700,-900);
  world.add(new T.HemisphereLight(0xffffff,0xc7cad6,1.82),key,rim);
  const [face,back]=await Promise.all(["masood","nape"].map(n=>
    new T.TextureLoader().loadAsync("../studio/assets/"+n+".webp")));
  face.colorSpace=back.colorSpace=T.SRGBColorSpace;
  face.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const {root,pivot}=buildPortrait(face,back);
  const eyes=animateEyes(root);
  world.add(root);

  portrait=(now,dt,still)=>{
    const ease=still?1:1-Math.exp(-dt/(down?40:120));
    const i=Math.min(poses.length-2,Math.floor(scene)), f=scene-i;
    const [spin,turn,tilt,size]=poses[i].map((v,k)=>lerp(v,poses[i+1][k],f));
    if(!down && !still){ offset+=speed*dt; speed*=Math.exp(-dt/260); }
    const age=(now-nodAt)/950, nod=!reduced.matches && age>0 && age<1?Math.sin(Math.PI*age)**2:0;
    const idle=still?0:Math.sin(time*.0007)*.018+Math.sin(time*.00043)*.014;
    const gx=still?0:look.x, gy=still?0:look.y;
    root.rotation.y=lerp(root.rotation.y,spin+offset,ease);
    pivot.rotation.y=lerp(pivot.rotation.y,turn+gx*.24+idle,ease);
    pivot.rotation.x=lerp(pivot.rotation.x,tilt+gy*.09+nod*.15,ease);
    const breath=still?0:Math.sin(time*.0016);
    root.scale.setScalar(size*(1+breath*.0025));
    root.position.y=-1455*(1-size);
    // The eyes arrive first, then the head follows.
    const fast=still?1:1-Math.exp(-dt/45);
    eyes.gaze.value.x=lerp(eyes.gaze.value.x,clamp(gx*7+(turn+gx*.24-pivot.rotation.y)*26,-7,7),fast);
    eyes.gaze.value.y=lerp(eyes.gaze.value.y,clamp(gy*3,-2,2.5),fast);
    eyes.brow.value=nod*4;
    const lid=(time-blinkAt)/190;
    eyes.blink.value=!still && lid>0 && lid<1?Math.sin(Math.PI*lid)**.7:0;
    if(lid>=1) blinkAt=time+1800+Math.random()*3600;
    renderer.render(world,camera);
    visual.classList.add("ready");
  };
  const resize=()=>{
    const size=canvas.clientWidth;
    if(!size) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio*1.25,2.25,1500/size));
    renderer.setSize(size,size,false);
    drawn="";
    wake();
  };
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener("webglcontextlost",()=>visual.classList.remove("ready"));
  canvas.addEventListener("webglcontextrestored",resize);
  controls();
  resize();
}

// The portrait is one texture. Warp it around the eyes so the lids close and
// the irises move. Coordinates are texture pixels in studio/assets/masood.webp.
function animateEyes(root){
  const uniforms={gaze:{value:{x:0,y:0}},blink:{value:0},brow:{value:0}};
  let patched=false;
  root.traverse(({material:m})=>{
    if(!m?.isShaderMaterial || patched) return;
    const sample="texture2D(sheet,faceUV)";
    if(!m.fragmentShader.includes(sample)) throw new Error("studio/portrait.js changed its face shader");
    Object.assign(m.uniforms,uniforms);
    m.fragmentShader=m.fragmentShader.replace("void main(){",`
      uniform vec2 gaze; uniform float blink,brow;
      vec2 eye(vec2 p,vec2 c,float w,float up,float lo,vec2 iris){
        float t=(p.x-c.x)/w;
        if(abs(t)>=1.) return p;
        float k=1.-t*t, top=c.y-up*k, low=c.y+lo*k, lid=mix(top,low,blink), crease=top-9.;
        // The skin stretches; the last 5 pixels, the lashes, ride down unchanged.
        if(p.y>crease && p.y<lid) p.y=p.y>lid-5.?p.y-lid+top:crease+(p.y-crease)*4./(lid-5.-crease);
        else if(p.y>=lid && p.y<low){
          float m=1.-smoothstep(17.,30.,distance(p,iris));
          p-=gaze*m*smoothstep(top,top+4.,p.y)*(1.-smoothstep(low-4.,low,p.y));
        }
        return p;
      }
      vec2 live(vec2 uv){
        vec2 p=vec2(uv.x*1536.,(1.-uv.y)*1024.);
        p.y+=brow*smoothstep(285.,318.,p.y)*(1.-smoothstep(332.,349.,p.y));
        p=eye(p,vec2(296.,377.),42.,18.,7.,vec2(291.,371.));
        p=eye(p,vec2(467.,373.),46.,20.,8.,vec2(473.,366.));
        return vec2(p.x/1536.,1.-p.y/1024.);
      }
      void main(){`).replace(sample,"texture2D(sheet,live(faceUV))");
    patched=true;
  });
  return uniforms;
}

function controls(){
  canvas.onkeydown=e=>{
    if(e.key==="Home") offset=speed=0;
    else if(e.key==="ArrowLeft") offset-=Math.PI/12;
    else if(e.key==="ArrowRight") offset+=Math.PI/12;
    else if(e.key==="Enter"||e.key===" ") nodAt=performance.now();
    else return;
    e.preventDefault(); wake();
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button) return;
    canvas.setPointerCapture(e.pointerId);
    down={x:e.clientX,y:e.clientY,last:e.clientX,at:e.timeStamp};
    speed=0;
  };
  canvas.onpointermove=e=>{
    if(!down||!e.isPrimary) return;
    const step=(e.clientX-down.last)*5/canvas.clientWidth;
    offset+=step;
    speed=clamp(step/Math.max(8,e.timeStamp-down.at),-.006,.006);
    down.last=e.clientX; down.at=e.timeStamp;
    wake();
  };
  canvas.onpointerup=e=>{
    if(!down||!e.isPrimary) return;
    if(Math.hypot(e.clientX-down.x,e.clientY-down.y)<6){ nodAt=performance.now(); wake(); }
    if(e.timeStamp-down.at>80) speed=0;
    down=null;
  };
  canvas.onpointercancel=()=>{down=null;speed=0;};
}

addEventListener("pointermove",e=>{
  if(e.pointerType!=="mouse"||down) return;
  const r=canvas.getBoundingClientRect();
  look.x=clamp((e.clientX-r.left-r.width/2)/innerWidth*2,-1,1);
  look.y=clamp((e.clientY-r.top-r.height*.4)/innerHeight*2,-1,1);
});
document.documentElement.addEventListener("pointerleave",()=>{look.x=look.y=0;});
for(const type of ["scroll","click","keydown"])
  addEventListener(type,()=>{acted=performance.now();wake();},{passive:true});
document.addEventListener("visibilitychange",wake);
reduced.addEventListener("change",wake);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake();}).observe(visual);
new ResizeObserver(()=>{disc.resize();wake();}).observe($("#disc"));
document.querySelectorAll(".steps details").forEach((d,i)=>d.ontoggle=()=>{
  if(d.open){ disc.select(i); wake(); }
});
$("#descend").onclick=()=>{disc.descend(time);wake();};

wake();
start().catch(e=>{console.error(e);canvas.hidden=true;});
