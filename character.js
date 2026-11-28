import * as T from "./vendor/three.module.min.js";

export function createCharacter() {
  const mat = (color, roughness = 0.8, metalness = 0) =>
    new T.MeshStandardMaterial({color, roughness, metalness, flatShading:true});
  const skin = mat(0xbc7c5a), earShade = mat(0xa56950), hair = mat(0x17171b);
  skin.flatShading = false;
  const hairHighlight = mat(0x29262a), beard = mat(0x1e1b20), lip = mat(0x884e42);
  const frame = mat(0xb4a18a, .33, .62), white = mat(0xe5cfc1), iris = mat(0x291e1b);
  const jacket = mat(0x202934), lapel = mat(0x343e4b), shirt = mat(0xe9e1d3), tie = mat(0x557696);
  const root = new T.Group();


  function add(parent, geo, material, pos, scale = [1,1,1]) {
    const m = new T.Mesh(geo, material);
    m.position.set(...pos);
    m.scale.set(...scale);
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  const sphere = new T.SphereGeometry(1, 16, 12);
  const faceted = new T.IcosahedronGeometry(1, 2);
  const oval = (p,m,xyz,s) => add(p,sphere,m,xyz,s);
  const box = (p,m,xyz,s) => add(p,new T.BoxGeometry(1,1,1),m,xyz,s);
  function curve(p, m, coords, radius, closed=false) {
    const path = new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v)), closed);
    return add(p,new T.TubeGeometry(path,24,radius,6,closed),m,[0,0,0]);
  }
  function ringForm(parent, material, rings, sides = 16) {
    const vertices=[], indices=[];
    for(const [y,width,depth,center] of rings) {
      for(let i=0;i<sides;i++){
        const a=i*2*Math.PI/sides;
        vertices.push(width*Math.sin(a),y,center+depth*Math.cos(a));
      }
    }
    for(let j=0;j<rings.length-1;j++) for(let i=0;i<sides;i++){
      const a=j*sides+i,b=j*sides+(i+1)%sides;
      indices.push(a,b,a+sides,b,b+sides,a+sides);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return add(parent,geometry,material,[0,0,0]);
  }

  const head = new T.Group();
  head.position.set(0,2.58,0);
  head.scale.set(1.07, 1.035, 1.02);
  root.add(head);
  ringForm(head,skin,[
    [-.56,.015,.02,.02],[-.48,.26,.26,.03],[-.35,.39,.34,.01],
    [-.17,.445,.383,-.01],[.03,.45,.385,-.02],[.23,.415,.365,-.033],
    [.43,.36,.31,-.05],[.51,.24,.22,-.08],[.56,.01,.01,-.08],
  ]);
  oval(root,skin,[0,2.02,-.02],[.2,.30,.19]);
  for(const side of [-1,1]){
    const ear=oval(head,skin,[side*.425,-.045,-.045],[.084,.15,.083]);
    ear.rotation.z=-side*.20;
    oval(head,earShade,[side*.462,-.042,.014],[.032,.075,.024]);
  }

  oval(head,hair,[0,.33,-.13],[.428,.305,.389]);
  oval(head,hair,[0,.07,-.255],[.397,.41,.25]);
  const bun=add(head,faceted,hair,[-.13,.585,-.34],[.198,.216,.186]);
  bun.rotation.z=-.28;
  for(let i=0;i<5;i++){
    const x=(i-2)*.114;
    curve(head,i%2?hair:hairHighlight,[[x,.425+.045*(1-Math.abs(x)*2),.222],[x*.86,.551,.11],[x*.55-.04,.606,-.08],[x*.32-.10,.54,-.28]],.012);
  }

  ringForm(head,beard,[
    [-.81,.015,.02,.24],[-.762,.18,.135,.235],[-.66,.29,.203,.186],
    [-.51,.349,.236,.139],[-.35,.367,.236,.112],[-.23,.355,.19,.107],
    [-.126,.244,.104,.139],[-.06,.072,.02,.092],
  ]);
  for(const side of [-1,1]){
    const sideburn=oval(head,hair,[side*.335,-.237,.117],[.084,.185,.128]);
    sideburn.rotation.z=side*.22;
    curve(head,beard,[[side*.006,-.206,.423],[side*.077,-.193,.414],[side*.177,-.216,.369],[side*.226,-.253,.319]],.031);
  }
  curve(head,lip,[[-.082,-.263,.358],[0,-.279,.381],[.09,-.252,.357]],.012);

  const eyes = [];
  const pupils = [];
  for(const side of [-1,1]){
    const x=side*.176;
    eyes.push(oval(head,white,[x,.046,.345],[.085,.033,.032]));
    pupils.push(oval(head,iris,[x,.048,.373],[.034,.030,.012]));
    curve(head,earShade,[[x-.087,.043,.359],[x-.039,.078,.378],[x+.034,.078,.378],[x+.085,.047,.356]],.009);
    curve(head,hair,[[x-.084,.13,.347],[x-.034,.155,.365],[x+.034,.151,.365],[x+.079,.132,.346]],.017);

    const rim=[[-.145,.064],[-.106,.099],[.097,.098],[.145,.056],[.129,-.065],[.076,-.101],[-.082,-.095],[-.134,-.052]];
    curve(head,frame,rim.map(([dx,y])=>[x+dx,.045+y,.423-side*dx*.21]),.008,true);
    curve(head,frame,[[side*.322,.103,.389],[side*.422,.101,.281],[side*.469,.061,.027]],.009);
  }
  curve(head,frame,[[-.039,.097,.418],[0,.111,.444],[.039,.097,.418]],.008);
  add(head,faceted,skin,[0,-.018,.385],[.069,.137,.086]);
  oval(head,skin,[0,-.104,.426],[.069,.048,.063]);

  ringForm(root,jacket,[[.70,.41,.238,0],[.93,.45,.267,0],[1.49,.50,.295,0],[1.88,.575,.289,-.01],[2.02,.275,.212,-.015],[2.04,.02,.01,0]]);
  const shirtFront=box(root,shirt,[0,1.79,.248],[.31,.50,.058]);
  shirtFront.rotation.z=-.035;
  const tieKnot=add(root,faceted,tie,[0,1.955,.296],[.071,.071,.046]);
  const tieBlade=box(root,tie,[0,1.721,.296],[.076,.395,.032]);
  tieBlade.rotation.z=-.065;
  for(const side of [-1,1]){
    const collar=box(root,shirt,[side*.091,1.965,.288],[.155,.13,.045]);
    collar.rotation.z=side*.41;
    const sideLapel=box(root,lapel,[side*.189,1.73,.283],[.119,.51,.065]);
    sideLapel.rotation.z=side*.46;
  }
  for(const y of [1.28,1.12]) oval(root,hair,[.065,y,.26],[.032,.032,.019]);
  const arms=[];
  for(const side of [-1,1]){
    const arm=new T.Group(), elbow=new T.Group();
    arm.position.set(side*.5,1.82,0);
    arm.rotation.z=side*.12;
    root.add(arm);
    oval(arm,jacket,[0,-.235,0],[.158,.345,.157]);
    elbow.position.y=-.49;
    arm.add(elbow);
    oval(elbow,jacket,[0,-.16,0],[.132,.225,.137]);
    oval(elbow,shirt,[0,-.329,0],[.118,.052,.105]);
    oval(elbow,skin,[0,-.419,.018],[.105,.123,.088]);
    oval(elbow,skin,[-side*.074,-.402,.059],[.046,.059,.042]);
    arms.push({arm,elbow});
    oval(root,jacket,[side*.223,.45,0],[.201,.49,.192]);
    oval(root,hair,[side*.223,.075,.095],[.21,.091,.285]);
  }

  return { root, head, eyes, pupils, wavingArm: arms[1] };
}
