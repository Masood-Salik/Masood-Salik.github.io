import * as T from "../vendor/three-runtime.min.js";

import {depth} from "./depth.js";

// Measurements use the two orthogonal views of the approved portrait.
// The eyes sit near y=370. The z origin is column 1200 of the profile.
const { sin, cos, abs, exp, PI, min, max, sqrt } = Math;
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
const bell = (d, w) => exp(-((d / w) ** 2));
const V = (x, y, z) => new T.Vector3(x, -y, z);
function mesh(parent, geometry, material, x=0, y=0, z=0) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, -y, z);
  parent.add(m);
  return m;
}

function surface(n, m, sample) {
  const points=[], front=[], side=[], blend=[], rear=[], throat=[], cheeks=[], triangles=[];
  for(let j=0; j<=m; j++) {
    for(let i=0; i<=n; i++) {
      const [x,y,z,u=0,v=0,s=0,t=0,b=0,back=0,bx=0,by=0,skin=0,cheek=0] = sample(i/n, j/m);
      points.push(x,-y,z);
      front.push(u/1536,1-v/1024);
      side.push(s/1536,1-t/1024);
      blend.push(b);
      rear.push(bx/1254,1-by/1254,back);
      throat.push(skin);
      cheeks.push(cheek);
      if(i && j) {
        const k=j*(n+1)+i;
        triangles.push(k-n-2,k-1,k-n-1,k-1,k,k-n-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(front,2));
  geo.setAttribute("profile",new T.Float32BufferAttribute(side,2));
  geo.setAttribute("rear",new T.Float32BufferAttribute(rear,3));
  geo.setAttribute("throat",new T.Float32BufferAttribute(throat,1));
  geo.setAttribute("cheek",new T.Float32BufferAttribute(cheeks,1));
  geo.setAttribute("weight",new T.Float32BufferAttribute(blend,1));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  return geo;
}

// Piecewise cubic interpolation keeps each measured section on the surface.
function section(table, y) {
  let k=0;
  while(k<table.length-2 && table[k+1][0]<y) k++;
  const a=table[max(0,k-1)], b=table[k], c=table[k+1], d=table[min(k+2,table.length-1)];
  const h=c[0]-b[0], t=T.MathUtils.clamp((y-b[0])/h,0,1);
  return b.slice(1).map((v,j)=>{
    const i=j+1;
    const l=(c[i]-a[i])/(c[0]-a[0]), r=(d[i]-v)/(d[0]-b[0]);
    return v+(c[i]-v)*t*t*(3-2*t) + h*t*(1-t)*(l*(1-t)-r*t);
  });
}

// Height, half width, front plane (before facial features), rear plane.
const skull = [
  [31,1,12,10],[44,93,99,-95],[68,138,152,-166],[110,198,201,-218],
  [155,222,219,-251],[183,226,211,-266],[212,227,211,-280],
  [268,229,248,-291],[320,225,246,-294],[369,213,232,-280],
  [418,208,243,-261],[465,211,247,-242],[512,212,263,-222],
  [555,211,279,-202],[598,209,287,-169],[655,207,305,-105],
  [702,204,312,-32],[740,198,316,8],[783,188,313,57],
  [815,159,302,115],[838,119,283,160],[851,74,256,190],[858,1,225,223]
];
function facialDepth(x,y){
  const u=min(49.999,x/4),v=T.MathUtils.clamp((y-216)/4,0,101.999);
  const i=Math.floor(u),j=Math.floor(v);
  const row=r=>T.MathUtils.lerp(depth[r][i],depth[r][i+1],u-i);
  return T.MathUtils.lerp(row(j),row(j+1),v-j);
}

// Position of the beard edge measured from the ear toward the chin.
function beardEdge(y) {
  return -11+.46*(y-536)+.0031*max(0,y-697)**2;
}

function cranium() {
  const n=176, m=204;
  const rows=Array.from({length:m+1},(_,i)=>section(skull,31+827*i/m));
  return surface(n,m,(u,v)=>{
    const y=31+827*v, a=(u-.5)*2*PI;
    const [r,f,b]=rows[Math.round(m*v)];
    const sa=sin(a), ca=cos(a), near=max(0,ca);
    const x=sa*r, d=abs(x), h=abs(a);
    const edge=smooth(y,125,275)*(1-smooth(y,710,855));
    let z=(f+b)/2+(f-b)*.5*ca;
    z+=edge*near*sa*sa*85;
    // Join the fitted human face surface to the cranium at the temples,
    // forehead and beard. Taper before the occluded jaw landmarks.
    const jaw=smooth(y,455,570);
    const blend=smooth(y,221,276)*(1-smooth(y,546,610))*
      (1-smooth(d,151-45*jaw,188-42*jaw))*smooth(near,.38,.60);
    if(blend>0) z=T.MathUtils.lerp(z,facialDepth(d,y),blend);
    // Add fine curls to the silhouette without displacing the skin.
    const hair=max(1-smooth(y,139,183), smooth(y,530,608), smooth(h,1.16,1.7));
    const textureAmount=hair*(1-smooth(y,550,602)*smooth(-z,24,80));
    const curl=textureAmount*(sin(39*a+y*.078)+sin(15*a-y*.12)+.68*sin(81*a+y*.19));
    z+=ca*curl*2.1;
    // Tuck the trimmed underside toward the neck without narrowing the chin.
    const taper=smooth(y,510,621)*(1-smooth(y,742,818))*(1-smooth(z-beardEdge(y),-12,66));
    const px=x*(1-.19*taper)+sa*curl*2.1, py=y+curl*1.45;
    let fu=391+x-12*near*bell(y-431,188)+5*bell(y-690,148);
    let su=1200-z, sv=y;
    // Walk through the temple in angle space to exclude the profile's far eye.
    const temple=smooth(y,91,163)*(1-smooth(y,460,542));
    const scalp=1-smooth(y,108,185);
    const beard=smooth(y,450,539);
    su=T.MathUtils.lerp(su,1162+128*(h-.94)+78*bell(y-172,88),temple);
    su=T.MathUtils.lerp(su,(1122+114*(h-.98))-167*smooth(y,578,727),beard);
    su=T.MathUtils.lerp(su,1228+124*(h-1.17),scalp);
    sv+=scalp*max(0,90-y)*.64;
    // The rear has its own projection. Keep the photo ears out of both
    // textures, leaving a single pair of separately modeled ears.
    const ears=smooth(y,305,370)*(1-smooth(y,476,541));
    su=T.MathUtils.lerp(su,1115+154*(h-.98),ears);
    sv-=30*smooth(h,1.37,1.84)*ears;
    su=min(su,1201+202*smooth(y,511,558)+210*(1-smooth(y,301,377)));
    su=T.MathUtils.lerp(su,1012+52*(h-1.68),smooth(h,1.72,2.9)*smooth(y,550,683));
    su-=smooth(y,730,825)*smooth(h,1.48,2.85)*144;
    sv-=smooth(y,768,858)*48;
    const rear=smooth(h,1.61-.15*ears,2.38-.5*ears)*(1-smooth(y,580,646));
    const bx=627-x*(1.43-.36*smooth(y,350,570));
    const by=min(884,42+1.41*(y-31))+max(0,105-y)*.45;
    fu=T.MathUtils.lerp(fu,390+211*sa,temple*.4);
    fu=T.MathUtils.lerp(fu,391+x*.91,scalp);
    const mix=smooth(h,.92-.08*beard,1.3-.04*beard);
    // Lower the outer cheek line gradually between the sideburn and moustache.
    const cheek=bell(y-499,54)*bell(h-.98,.34);
    sv-=18*cheek;
    // Sample bare skin separately. Interpolating texture coordinates here
    // would drag the ear and sideburn across the underside of the jaw.
    const jawline=z-beardEdge(y);
    const underEar=smooth(y,430,506)*(1-smooth(jawline,-17,20));
    const nape=smooth(-z,50,141);
    // Taper the back hairline at the skull. Keep all hair off the neck mesh
    // so turning or nodding cannot reveal a second patch at the collar.
    const hairline=603-16*(x/160)**2-27*smooth(d,148,203)+1.5*sin(x*.27)+.45*curl;
    const skin=underEar*T.MathUtils.lerp(1,smooth(y,hairline-22,hairline+17),nape);
    // Curve the cheek line from the sideburn into the moustache.
    const line=35+.21*(y-385)+.006*max(0,y-427)**2;
    const corner=534-y-.005*max(0,135-z)**2;
    const bare=smooth(y,355,419)*smooth(corner,-14,16)*smooth(d,95,160)*
      smooth(z-line,-16,24)*(1-smooth(z,152,220));
    return [px,py,z,fu,y-16*cheek,su,sv,mix,rear,bx,by,skin,bare];
  });
}

// Short, seeded strands follow the mesh normals and break up the silhouette.
function curls(parent, geometry) {
  const {position,normal}=geometry.attributes;
  const strands=[];
  let seed=777;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=-position.getY(i),z=position.getZ(i);
    const crown=y<127+sin(x*.035)*12+min(121,.0023*x*x) ||
      (abs(x)>199 && y<391-49*smooth(z,-36,93)) || (z<-157 && y<473);
    const beard=y>587 || (y>550-12*smooth(abs(x),139,190) && abs(x)>138);
    if(!crown && !beard) continue;
    if((!crown && z<beardEdge(y)+5) || rand()>.64) continue;
    const n=new T.Vector3().fromBufferAttribute(normal,i);
    const origin=V(x,y,z).addScaledVector(n,-2);
    const length=rand()*(crown?26-15*smooth(y,140,260):14)+4;
    const phase=rand()*6.28;
    const wave=rand()*4+2;
    let last=origin;
    for(let j=1;j<=6;j++){
      const t=j/6;
      const next=origin.clone().addScaledVector(n,length*sin(2.8*t)*.56);
      next.x+=wave*sin(t*7+phase)+t*(crown?-length*.16:length*.22);
      next.y+=crown?wave*sin(4*t): -length*t;
      next.z+=wave*cos(t*8+phase);
      strands.push(last.x,last.y,last.z,next.x,next.y,next.z);
      last=next;
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(strands,3));
  parent.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0x18171b,transparent:true,opacity:.45,depthWrite:false})));
}

function complexion(sheet, back) {
  return new T.ShaderMaterial({
    uniforms:{sheet:{value:sheet},back:{value:back}},
    vertexShader:`
      attribute vec2 profile;
      attribute float weight, throat, cheek;
      attribute vec3 rear;
      varying vec2 faceUV, sideUV;
      varying float fade;
      varying vec3 skinUV;
      varying vec4 cheekUV;
      varying vec3 N, occiput;
      void main(){
        N=normalMatrix*normal; occiput=rear;
        // Sample the clean area below the eye, shading toward the sideburn.
        float shade=mix(.63,.94,smoothstep(38.,182.,position.z));
        cheekUV=vec4((1134.-.51*position.z)/1536.,1.-(389.-.34*(position.y+377.))/1024.,cheek,shade);
        float neckX=1254.-.19*position.z+.19*position.x*smoothstep(65.,140.,-position.z);
        skinUV=vec3(neckX/1536.,1.-(568.-.42*(position.y+444.))/1024.,throat);
        faceUV=uv; sideUV=profile; fade=weight;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D sheet,back;
      varying vec2 faceUV, sideUV;
      varying float fade;
      varying vec3 skinUV;
      varying vec4 cheekUV;
      varying vec3 N, occiput;
      void main(){
        vec3 n=normalize(N);
        vec3 base=mix(texture2D(sheet,faceUV).rgb,texture2D(sheet,sideUV).rgb,fade);
        base=mix(base,texture2D(back,occiput.xy).rgb,occiput.z);
        base=mix(base,texture2D(sheet,skinUV.xy).rgb,skinUV.z);
        base=mix(base,texture2D(sheet,cheekUV.xy).rgb*cheekUV.w,cheekUV.z);
        float light=dot(n,normalize(vec3(-0.56,.48,.86)));
        vec3 colour=base*(.84+.235*light);
        float rim=pow(1.-abs(n.z),3.)*max(.0,n.y*.6+n.x*.8);
        colour+=vec3(.044,.034,.022)*rim;
        gl_FragColor=vec4(colour,1.);
        #include <colorspace_fragment>
      }`
  });
}

// The rim follows the profile texture, from the rear edge around the lobe
// and up to the helix. Coordinates are in a 3x crop based at (1170,320).
const outline = new T.CatmullRomCurve3([
  [541,342],[513,405],[482,476],[438,545],[381,593],[313,642],
  [253,658],[202,641],[177,609],[180,550],[201,478],[213,434],
  [207,379],[218,326],[245,271],[287,214],[343,158],[407,130],
  [464,144],[515,182],[545,231],[551,291]
].map(([x,y])=>new T.Vector3(x,y,0)),true);

function ear(side) {
  return surface(100,54,(u,v)=>{
    const edge=outline.getPointAt(u);
    const radius=sin(PI*v), shell=cos(PI*v);
    const s=353+(edge.x-353)*radius, t=375+(edge.y-375)*radius;
    const upper=1-smooth(t,423,580);
    const lip=smooth(s,245,327)*upper;
    const outer=bell(radius-.89,.12)*9*lip;
    const inner=bell(s-441+.29*(t-340),36)*bell(t-335,156)*8;
    const bowl=bell(s-327,82)*bell(t-369,88)*10;
    const tragus=bell(s-226,33)*bell(t-412,54)*9;
    const lobe=bell(s-262,87)*bell(t-568,75);
    const fold=outer+inner-bowl+tragus+6*lobe;
    // The helix rolls outwards. The back rounds into the skull at the root.
    const thickness=T.MathUtils.lerp(29,13,smooth(shell,-.5,.24));
    const x=224+.101*(s-352)-.012*(t-375)+shell*thickness
      +fold*smooth(shell,-.18,.32)+4*lobe-8*(1-smooth(s,210,280));
    const y=351+(t-130)*.329;
    const z=-71-(s-353)*.331+shell*4;
    // Keep hair from the texture border off the rolled rim and back.
    const inset=1-.061*smooth(radius,.83,1);
    return [side*x,y,z,0,0,1170+(353+(s-353)*inset)/3,320+(375+(t-375)*inset)/3,
      1,smooth(v,.482,.635),627-side*(311+.066*(s-350)),644+.275*(t-375)];
  });
}

function pipe(parent, points, thickness, material, closed=false) {
  const path = new T.CatmullRomCurve3(points.map(p=>V(...p)),closed);
  return mesh(parent,new T.TubeGeometry(path, Math.max(14,points.length*6),thickness,8,closed),material);
}

const fabric=(color,roughness=.8)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});
function spectacles(parent) {
  // A silver rim and a second, flatter top bar, measured from the front view.
  const silver = new T.MeshStandardMaterial({color:0xb7ada2,roughness:.24,metalness:.38});
  const gloss = new T.MeshPhongMaterial({color:0xcde5ee,shininess:110,transparent:true,opacity:.058,
    side:T.DoubleSide,depthWrite:false});
  const arms=fabric(0x4e382d,.35);
  const rim=[[23,372],[41,346],[66,339],[137,338],[171,344],[184,366],[185,411],
    [177,444],[158,460],[119,467],[79,466],[59,460],[41,439],[28,405]];
  const depth=(x,y)=>281-x*.19-(y-370)*.054;
  for (const s of [-1,1]) {
    const frame = rim.map(([x,y])=>[x*s,y,depth(x,y)]);
    pipe(parent,frame,3.15,silver,true);
    const lens=new T.Shape(frame.map(([x,y])=>new T.Vector2(x,-y)));
    const pane=new T.ShapeGeometry(lens);
    const pts=pane.attributes.position;
    for(let i=0;i<pts.count;i++) pts.setZ(i,depth(abs(pts.getX(i)),-pts.getY(i)));
    pane.computeVertexNormals();
    mesh(parent,pane,gloss);
    const arm=[[185*s,371,246],[200*s,371,244],[217*s,368,142],[222*s,361,21],[219*s,360,-47]];
    pipe(parent,arm,4.4,silver);
    pipe(parent,[[219*s,360,-47],[216*s,363,-75],[205*s,378,-95],[183*s,402,-96],[163*s,426,-92]],5.4,arms);
    mesh(parent,new T.BoxGeometry(17,10,9),silver,192*s,371,245);
    pipe(parent,[[30*s,402,284],[39*s,398,275],[43*s,411,268]],2,silver);
    mesh(parent,new T.SphereGeometry(1,16,10),gloss,45*s,413,265).scale.set(7,14,7);
  }
  for(const y of [341,372]){
    const x=y===341?60:25;
    pipe(parent,[[-x,y,depth(x,y)],[0,y-1,282],[x,y,depth(x,y)]],3.55,silver);
  }
}

// Tailor the panels against the same cross sections so that they stay fitted in profile.
function suit(group,skin) {
  const navy=fabric(0x161c2e), lapel=fabric(0x1f2536,.71);
  const shirt=fabric(0xd5d8e1);
  const body=[
    [654,183,141,-203],[694,213,154,-220],[753,289,179,-228],
    [800,412,206,-236],[872,553,245,-265],[946,626,267,-280],
    [1050,664,284,-289],[1220,694,302,-305],[1480,711,318,-315],
  ];
  const cloth=(x,y)=>{
    const [r,f,b]=section(body,y);
    return b+(f-b)*.5*(1+sqrt(max(0,1-(x/r)**2)));
  };
  // Mild contact shading below the beard and along the folded collar.
  for (const mat of [shirt,navy,lapel]) {
    mat.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 localPoint;\n"+shader.vertexShader.replace(
        "#include <begin_vertex>","#include <begin_vertex>\nlocalPoint=position;");
      shader.fragmentShader="varying vec3 localPoint;\n"+shader.fragmentShader.replace(
        "#include <color_fragment>",`#include <color_fragment>
        vec2 p=localPoint.xy;
        float ao=exp(-pow(abs(p.x)/228.,2.)-pow(abs(p.y+708.)/153.,2.));
        float grain=fract(sin(dot(floor(p*1.25),vec2(12.98,78.23)))*43758.);
        diffuseColor.rgb*=.96+.08*grain-.59*ao;`);
    };
  }
  const throat=[[314,144,123,-171],[430,167,121,-166],[540,166,130,-170],[615,173,131,-179],[719,182,158,-194]];
  mesh(group,surface(84,36,(u,v)=>{
    const a=2*PI*(u-.5), y=314+405*v;
    const [r,f,b]=section(throat,y);
    const z=(b+f)/2+(f-b)/2*cos(a);
    const sideX=1254-z*.19+.19*r*sin(a)*smooth(-z,65,140);
    const sideY=568+.42*(y+109-444);
    return [r*sin(a),y,z,sideX,sideY];
  }),skin);
  // White collar follows the nape around to the open front.
  mesh(group,surface(96,18,(u,v)=>{
    const a=2*PI*(u-.5),y=612+67*v+77*(1+cos(a))*.5;
    return [(179+16*v)*sin(a),y,(167+15*v)*cos(a)-25+21*max(0,cos(a))];
  }),shirt);
  mesh(group, surface(104,76,(u,v)=>{
    const y=654+826*v;
    const [r,f,b]=section(body,y);
    const a=(u-.5)*2*PI;
    const slope=(cos(a)+1)*.5;
    const rise=62*slope*(1-smooth(y,654,794));
    return [sin(a)*r,y+rise,(b+f)/2+(f-b)/2*cos(a)];
  }),navy);
  function panel(s, mat, offset, rows) {
    const y0=rows[0][0], end=rows[rows.length-1][0];
    const geo=surface(20,72,(u,v)=>{
      const y=y0+(end-y0)*v, [l,r]=section(rows,y);
      const x=s*(l*(1-u)+r*u);
      const z=cloth(x,y)+offset*.36+sin(PI*u)*2.2;
      return [x,y,z,768+2*x,1024-1024*v];
    });
    mesh(group,geo,mat);
  }
  panel(1,shirt,4,[[689,-121,121],[795,-166,166],[855,-146,146],[1030,-105,105],[1250,-57,57],[1430,0,0]]);
  const tie=fabric(0xffffff);
  const weave=document.createElement("canvas");
  weave.width=weave.height=256;
  const ctx=weave.getContext("2d");
  ctx.fillStyle="#284f84"; ctx.fillRect(0,0,256,256);
  for(let i=-256;i<=510;i+=64) {
    for(const [offset,width,color] of [[0,14,"#42699a"],[11,3,"#afc7e0"],[22,2,"#91aacc"]]){
      ctx.strokeStyle=color;ctx.lineWidth=width;
      ctx.beginPath();ctx.moveTo(0,i+offset);ctx.lineTo(256,i-256+offset);ctx.stroke();
    }
  }
  tie.map=new T.CanvasTexture(weave);
  tie.map.colorSpace=T.SRGBColorSpace;
  tie.map.wrapS=tie.map.wrapT=T.RepeatWrapping;
  tie.map.repeat.set(2.9,1.7);
  panel(1,tie,17,[[867,-29,29],[957,-41,41],[1155,-60,60],[1300,-47,47],[1410,0,0]]);
  panel(1,tie,33,[[761,-56,56],[796,-69,69],[821,-65,65],[888,-32,32]]);
  for(const s of [-1,1]){
    panel(s,lapel,15,[[706,138,139],[756,148,211],[823,138,304],[833,135,309],[855,125,246],[870,117,211]]);
    panel(s,lapel,25,[[838,270,272],[849,175,320],[876,118,342],[905,107,331],[1080,69,219],[1265,27,120],[1430,-20,-18]]);
    panel(s,shirt,32,[[701,145,147],[751,82,166],[779,47,163],[810,76,158],[879,145,146]]);
  }
}

export function buildPortrait(texture, back) {
  const root=new T.Group(), pivot=new T.Group(), head=new T.Group();
  const material=complexion(texture, back);
  const skullMesh=mesh(head,cranium(),material);
  curls(head,skullMesh.geometry);
  material.side=T.DoubleSide;
  for(const sign of [-1,1]) mesh(head,ear(sign),material);
  spectacles(head);
  head.position.y=438;
  pivot.position.y=-438;
  pivot.add(head);
  root.add(pivot);
  const jacket=new T.Group();
  suit(jacket,material);
  jacket.position.y=-109;
  jacket.scale.set(.936,1,1);
  root.add(jacket);
  return {root,pivot};
}
