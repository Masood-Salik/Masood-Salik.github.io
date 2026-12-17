const header=document.querySelector("header");
const menu=document.querySelector("#menu");
function setMenu(open){
  menu.setAttribute("aria-expanded",String(open));
  header.classList.toggle("open",open);
}
menu.onclick=()=>setMenu(menu.getAttribute("aria-expanded")!=="true");
document.addEventListener("click",e=>{if(!menu.contains(e.target))setMenu(false);});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape" && header.classList.contains("open")){
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener("focusout",e=>{if(!header.contains(e.relatedTarget))setMenu(false);});
const clock=document.querySelector("#clock");
const format=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Karachi",hour:"numeric",minute:"2-digit"});
function tick(){
  const now=new Date();
  clock.textContent=format.format(now);
  clock.dateTime=now.toISOString();
}
tick();
setInterval(tick,15000);

// Illustrative plots, never presented as measured data.
function draw(layer,tag,props){
  const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
  for(const [key,value] of Object.entries(props)) el.setAttribute(key,value);
  document.querySelector("."+layer).append(el);
}
for(let i=-9;i<=9;i++){
  const y=i*1.63, d=i*1.17;
  draw("traces","path",{d:"M-10 "+(55+y)+" C110 56 "+(80+d)+" 177 200 "+(177-y)+" S290 56 410 "+(55+y)});
  draw("traces","path",{d:"M-10 "+(177+y)+" C110 176 "+(80+d)+" 55 200 "+(55-y)+" S290 176 410 "+(177+y)});
}
for(let row=-15;row<=15;row++){
  const points=[];
  for(let column=-25;column<=25;column++){
    const x=column*5.7, z=row*5.7;
    const height=58*Math.exp(-((x-31)**2+(z+17)**2)/2400)-34*Math.exp(-((x+54)**2+(z-22)**2)/1900);
    points.push([200+x-z*.6,117+x*.19+z*.62-height]);
  }
  draw("plots","polyline",{points:points.join(" ")});
}
for(let i=0;i<4;i++){
  const transform="rotate("+i*90+" 200 116)";
  for(let j=-5;j<=5;j++){
    const x=200+j*8, turn=2+Math.abs(j)*7, end=turn+j*4-14;
    draw("tracks","path",{transform,d:"M"+x+" 61V"+(turn+9)+"L"+(x-j*6)+" "+end+"v-100"});
    if(j%2===0)draw("tracks","circle",{transform,cx:x,cy:turn+10,r:2.5,fill:"currentColor"});
  }
}
