// The disc behind the portrait. Each chapter turns it into a different instrument.
// Illustrations and simple models only, never measured data.
const INK="#13203a", BLUE="#2f6bea", GOLD="#ffc936", GREEN="#7fcba8", TAU=Math.PI*2;
const BIT=40; // picoseconds per bit at 25 Gbps

export function createDisc(canvas){
  const c=canvas.getContext("2d");
  const tau=10.6; // a 15 GHz first-order filter
  let size=0, path=[], began=0, step=0;

  // Fixed pseudo-random bits, so the eye looks the same on every visit.
  let seed=7;
  const random=()=>(seed=seed*16807%2147483647)/2147483647;
  const bits=Array.from({length:130},()=>random()>.5?1:0);
  const jitter=bits.map(()=>[random()-.5,random()-.5]);

  function eyeDiagram(t){
    fill("#dbe5f5");
    c.strokeStyle="#13203a1c"; c.lineWidth=1;
    for(let i=1;i<10;i++){ line(i*.1,0,i*.1,1); line(0,i*.1,1,i*.1); }
    // First-order response of a filter with time constant tau to each bit.
    c.strokeStyle=BLUE; c.lineWidth=size*.0032; c.globalAlpha=.5;
    let v=bits[0];
    const steps=14, drift=(t*.00006)%1;
    const wave=[];
    for(const b of bits) for(let k=0;k<steps;k++){ wave.push(v); v=b+(v-b)*Math.exp(-BIT/steps/tau); }
    const first=Math.floor(t*.004)%40;
    for(let n=first;n<first+84;n++){
      const age=(n-first+1-(t*.004)%1)/84;
      c.globalAlpha=.12+.5*age;
      c.beginPath();
      for(let k=0;k<=steps*3;k++){
        const y=wave[n*steps+k]; if(y===undefined) break;
        c.lineTo((k/steps/2-.5+jitter[n][0]*.022)*size,(.61-.4*y+jitter[n][1]*.022)*size);
      }
      c.stroke();
    }
    c.globalAlpha=1;
    const x=.02+drift*.96;
    c.strokeStyle="#13203a66"; line(x,0,x,1);
  }

  // Eight stations either side of the head, in the order of the steps on the page.
  const stations=[[.15,.67],[.11,.5],[.145,.33],[.235,.18],[.765,.18],[.855,.33],[.89,.5],[.85,.67]];
  // One icon per station, drawn in a box from -1 to 1.
  const icons=[
    "M-.5-.5H.5V.5H-.5ZM-.25-.5V-.9M.25-.5V-.9M-.25 .5V.9M.25 .5V.9M-.5-.25H-.9M-.5 .25H-.9M.5-.25H.9M.5 .25H.9",
    "M0-.9V.35M-.5-.15L0 .35L.5-.15M-.8 .4V.85H.8V.4",
    "M-.75-.6A.75 .3 0 1 0 .75-.6A.75 .3 0 1 0-.75-.6V.6A.75 .3 0 0 0 .75 .6V-.6M-.75 0A.75 .3 0 0 0 .75 0",
    "M-.45-.55L-.95 0L-.45 .55M.45-.55L.95 0L.45 .55M.18-.8L-.18 .8",
    "M-.5-.4V.4M-.7-.6A.2 .2 0 1 0-.3-.6A.2 .2 0 1 0-.7-.6M-.7 .6A.2 .2 0 1 0-.3 .6A.2 .2 0 1 0-.7 .6M.3-.4A.2 .2 0 1 0 .7-.4A.2 .2 0 1 0 .3-.4M.5-.2C.5 .2-.5 0-.5 .4",
    "M-.9 0H0V.8H-.9ZM0 0H.9V.8H0ZM-.45-.8H.45V0H-.45Z",
    "M-.8-.6L-.1 0L-.8 .6M.1 .65H.85",
    "M-.8-.8H.8V.8H-.8ZM-.8-.25H.8M-.8 .28H.8M-.1-.8V.8"
  ].map(d=>new Path2D(d));
  function pipeline(t){
    fill(GOLD);
    c.save(); c.scale(size,size); c.lineJoin=c.lineCap="round";
    c.beginPath(); c.moveTo(.2,.95); stations.forEach(p=>c.lineTo(...p)); c.lineTo(.8,.95);
    c.strokeStyle=INK; c.lineWidth=.007; c.stroke();
    // Records move from the first station to the last.
    c.strokeStyle="#fff"; c.lineWidth=.018; c.setLineDash([.025,.135]); c.lineDashOffset=-t*.00009%.16; c.stroke(); c.setLineDash([]);
    stations.forEach(([x,y],i)=>{
      const on=i===step, r=on?.08:.06;
      c.save(); c.translate(x,y);
      c.beginPath(); c.arc(0,0,r,0,TAU);
      c.fillStyle=on?INK:"#fff"; c.fill();
      c.strokeStyle=INK; c.lineWidth=.006; c.stroke();
      c.scale(r*.5,r*.5); c.strokeStyle=on?"#fff":INK; c.lineWidth=.19; c.stroke(icons[i]);
      c.restore();
    });
    c.restore();
  }

  const tracks=[];
  for(let q=0;q<4;q++) for(let j=-6;j<=6;j++){
    const s=j*.021, bend=.31-Math.abs(j)*.016, out=s*2.6;
    const end=bend+Math.abs(out-s);
    tracks.push({q,p:[[s,.15],[s,bend],[out,end],[out,.75]],via:j%3===0});
  }
  function board(t){
    fill(GREEN);
    c.save(); c.translate(size/2,size*.42); c.rotate(-.35);
    c.lineJoin="round";
    tracks.forEach(({q,p,via},i)=>{
      c.save(); c.rotate(q*Math.PI/2); c.scale(size,size);
      c.strokeStyle=INK; c.lineWidth=.0042;
      c.beginPath(); p.forEach(a=>c.lineTo(a[0],-a[1])); c.stroke();
      // A pulse leaves the chip along every third track.
      if(i%3===0){
        c.strokeStyle="#fff"; c.lineWidth=.011; c.lineCap="round";
        c.setLineDash([.05,2]); c.lineDashOffset=-((t*.00035+i*.13)%1)*.8;
        c.stroke(); c.setLineDash([]);
      }
      if(via){ c.fillStyle=GOLD; c.beginPath(); c.arc(p[2][0],-p[2][1],.011,0,TAU); c.fill(); c.strokeStyle=INK; c.lineWidth=.005; c.stroke(); }
      c.restore();
    });
    c.fillStyle=INK; c.beginPath(); c.roundRect(-.15*size,-.15*size,.3*size,.3*size,.02*size); c.fill();
    c.restore();
  }

  // Two valleys and a ridge, on x and z from -1 to 1.
  const height=(x,z)=>.36*Math.exp(-((x-.1)**2+(z+.5)**2)/.16)-.36*Math.exp(-((x+.62)**2+(z-.1)**2)/.22)
    -.42*Math.exp(-((x-.62)**2+(z-.2)**2)/.22);
  const project=(x,z)=>[(.5+x*.56+z*.07)*size,(.44+z*.25-height(x,z)*.42)*size];
  let side=1;
  function descend(t){
    // Start clear of the head, on alternate sides.
    let x=side*(.36+random()*.45), z=-.5-random()*.3; side=-side;
    path=[[x,z]]; began=t;
    for(let i=0;i<200;i++){
      const e=.01, dx=(height(x+e,z)-height(x-e,z))/(2*e), dz=(height(x,z+e)-height(x,z-e))/(2*e);
      const slope=Math.hypot(dx,dz);
      if(slope<.05) break;
      x-=dx/slope*.012; z-=dz/slope*.012; path.push([x,z]);
    }
  }
  function surface(t,still){
    fill("#8db2fb");
    c.strokeStyle=INK; c.lineWidth=size*.0028;
    for(let j=0;j<=34;j++){
      const z=-1.3+j*.075;
      c.beginPath();
      for(let i=0;i<=70;i++) c.lineTo(...project(-1.1+i*2.2/70,z));
      c.stroke();
    }
    if(!path.length) descend(t);
    const n=still?path.length-1:Math.min(path.length-1,Math.max(0,(t-began)/22));
    c.strokeStyle="#fff"; c.lineWidth=size*.009; c.lineCap="round";
    c.beginPath(); for(let i=0;i<=n;i++) c.lineTo(...project(...path[i])); c.stroke();
    const [x,y]=project(...path[Math.floor(n)]);
    c.fillStyle="#fff"; c.beginPath(); c.arc(x,y,size*.02,0,TAU); c.fill();
    c.strokeStyle=INK; c.lineWidth=size*.005; c.stroke();
  }

  function cover(){
    const g=c.createLinearGradient(size*.2,0,size*.7,size*.8);
    g.addColorStop(0,"#8fb6ff"); g.addColorStop(1,"#2f6bea");
    fill(g);
  }
  function fill(style){ c.fillStyle=style; c.fillRect(0,0,size,size); }
  function line(a,b,d,e){ c.beginPath(); c.moveTo(a*size,b*size); c.lineTo(d*size,e*size); c.stroke(); }

  const scenes=[cover,pipeline,eyeDiagram,board,surface];
  return {
    // The next instrument opens outward from behind the head.
    draw(scene,t,still){
      const i=Math.min(scenes.length-1,Math.floor(scene+.001)), f=scene-i;
      c.save(); scenes[i](t,still); c.restore();
      if(f>.002 && scenes[i+1]){
        c.save(); c.beginPath(); c.arc(size/2,size*.42,f*size*.62,0,TAU); c.clip();
        scenes[i+1](t,still); c.restore();
      }
    },
    resize(){
      size=canvas.width=canvas.height=Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio));
    },
    select(i){ step=i; },
    descend
  };
}
