/* Whispering Island — original 3D exploration study
   Three.js scene + character PNGs supplied in the Interaction Island asset pack. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const root = $('scene');
if (!window.THREE) { $('loading').innerHTML = '3D ENGINE COULD NOT LOAD — CHECK YOUR CONNECTION'; return; }
const THREE = window.THREE;
let scene, camera, renderer, clock, player, playerGroup, island, water, keys = {}, started = false, paused = true;
let yaw = 0, pitch = .42, dragging = false, lastX = 0, lastY = 0, soundOn = false, audioCtx = null;
let nearest = null, visited = new Set(), fragments = new Set(), toastTimer = null, tideHour = 18, tideMeshes = [];
let suppliedRecipes = {};
const ASSET_BASE = 'assets/original-pack/';
const characterData = [
 {id:'owl',name:'The Owl',role:'KEEPER OF OLD STORIES',x:-8,z:-5,area:'THE OLD GROVE',line:'The trees remember every voice that has passed through here. The radio used to carry those voices across the water.',choices:[['Ask what happened to the signal','The last clear message came from the lighthouse. I heard three notes, then the sea swallowed the rest. Take this frequency mark.'],['Tell the Owl about the silence','Silence is not always an absence. Sometimes it is a place where a new answer can grow. Take this old signal mark.']],fragment:'Owl’s frequency mark'},
 {id:'frog',name:'The Frog',role:'LISTENER OF THE TIDELINE',x:7,z:6,area:'THE TIDELINE',line:'When the tide is low, little sounds travel a long way. I heard a rhythm beneath the pier — almost like a code.',choices:[['Ask about the rhythm','Three short pulses, one long pulse. The sea repeats it every evening. Keep this rhythm mark; you may need it.'],['Listen together','Close your eyes. The water is speaking in patterns. Here, take this rhythm mark and listen for the spaces between notes.']],fragment:'Frog’s rhythm mark'},
 {id:'bear',name:'The Bear',role:'THE LIGHTHOUSE KEEPER',x:9,z:-6,area:'LIGHTHOUSE POINT',line:'I kept the lamp burning for years. Then the radio faded, and the light began to answer only itself.',choices:[['Offer to help relight the lighthouse','Then we need the three fragments. The Owl has the frequency, the Frog knows the rhythm, and the island itself must complete the circuit.'],['Ask about the lighthouse','It was built to guide people home, not to keep them away. I can open the lantern room when the signal is ready.']] ,fragment:'Keeper’s access key'},
 {id:'mushroom',name:'Mushroom',role:'A SMALL GUIDE',x:-10,z:5,area:'MOSSY HOLLOW',line:'Psst… I found a shiny little thing near the old bandstand. It hums when the wind turns east.',choices:[['Ask to see the shiny thing','It is not much, but it catches the light. Maybe it belongs near the old radio. I will leave it here for you.'],['Thank Mushroom','You are kind. The island notices small kindnesses. I hope the path feels a little brighter now.']],fragment:null},
 {id:'snowman',name:'The Snowman',role:'VISITOR FROM THE HIGH PATH',x:1,z:-10,area:'THE NORTH PATH',line:'I came here on a cold morning and never quite left. The island is warmer when people remember to say hello.',choices:[['Ask about the north path','Follow the pale stones toward the old grove. You can see almost the whole island from there.'],['Share a moment of quiet','…That is a good sound, too. Not every answer needs words.']],fragment:null},
 {id:'towner.c',name:'The Towner',role:'THE ISLAND’S MAKER',x:-1,z:9,area:'THE LITTLE SQUARE',line:'I helped build the first transmitter. We made it from driftwood, copper and a promise that no one here would feel alone.',choices:[['Ask how to restore it','Bring the three fragments to the lighthouse. The receiver is tuned to people, not machines.'],['Ask what the island needs','A shared story. Something each neighbour can add to, until it becomes more than one voice.']],fragment:null}
];
const dialogues = {};
function mat(color,roughness=.9,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function box(parent,x,y,z,sx,sy,sz,material,rot=0){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);m.rotation.y=rot;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function cone(parent,x,y,z,r,h,material,segments=7){const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,segments),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
function cylinder(parent,x,y,z,rt,rb,h,material,segments=8){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
function makeTree(x,z,scale=1){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);cylinder(g,0,.55*scale,0,.12*scale,.17*scale,1.1*scale,mat('#715b43'));for(let i=0;i<3;i++)cone(g,0,(1.15+i*.45)*scale,0,(.8-i*.13)*scale,1.35*scale,mat(['#315b4b','#3e7056','#527d5b'][i]),7);return g;}
function makeHouse(x,z,rot=0,scale=1){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);box(g,0,.65*scale,0,1.5*scale,1.3*scale,1.25*scale,mat('#d7c39b'));const roof=new THREE.Mesh(new THREE.ConeGeometry(1.2*scale,.8*scale,4),mat('#925e4b'));roof.position.y=1.65*scale;roof.rotation.y=Math.PI/4;roof.castShadow=true;g.add(roof);box(g,0,.42*scale,.64*scale,.32*scale,.82*scale,.04*scale,mat('#5b4b3d'));box(g,-.45*scale,.86*scale,.64*scale,.28*scale,.28*scale,.035*scale,mat('#8eb5ad'));box(g,.45*scale,.86*scale,.64*scale,.28*scale,.28*scale,.035*scale,mat('#8eb5ad'));return g;}
function makeRock(x,z,s=1){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),mat('#78877b'));m.position.set(x,s*.38,z);m.rotation.set(.2,.7,.15);m.castShadow=true;scene.add(m);}
function recipeMaterial(paint={}){
 const palette={ink:'#243a3a',paper:'#f0e4c9',wood:'#876348',green:'#6f8c62',warm:'#d69a69',cool:'#8eb6b3',hot:'#bd7259',grass:'#82956b'};
 const color=palette[paint.color]||palette[(paint.colors||[])[0]]||'#9a8969';
 return new THREE.MeshStandardMaterial({color,roughness:.88,flatShading:true,side:THREE.DoubleSide});
}
function recipePart(parent,p){
 if(!p||!p.type)return;
 if(p.type==='group'){
   const g=new THREE.Group(); const at=p.at||[0,0,0],rot=p.rot||[0,0,0];g.position.set(...at);g.rotation.set(...rot);parent.add(g);(p.parts||[]).forEach(q=>recipePart(g,q));return g;
 }
 if(p.type==='ring'){
   const count=p.count||8,r=p.radius||2,start=p.start||0;
   for(let i=0;i<count;i++){const a=start+i*Math.PI*2/count;const child=p.part||{type:'cyl',r:.06,rTop:.06,h:1.6,at:[0,.8,0],paint:{color:'wood'}};const clone=JSON.parse(JSON.stringify(child));const at=clone.at||[0,0,0];clone.at=[at[0]+Math.cos(a)*r,at[1],at[2]+Math.sin(a)*r];recipePart(parent,clone);}return;
 }
 if(p.type==='grid'){
   const [sx,sz]=p.step||[.8,.8],nx=p.nx||3,nz=p.nz||2,at=p.at||[0,0,0];
   for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){const g=new THREE.Group();g.position.set(at[0]+(ix-(nx-1)/2)*sx,at[1],at[2]+(iz-(nz-1)/2)*sz);parent.add(g);recipePart(g,{type:'cyl',r:.06,rTop:.05,h:.65,at:[0,.32,0],paint:{color:'wood'}});recipePart(g,{type:'cone',r:.34,h:.8,at:[0,.95,0],paint:{color:'green'}});}return;
 }
 if(p.type==='char')return;
 const m=recipeMaterial(p.paint||{});let geo;
 if(p.type==='box')geo=new THREE.BoxGeometry(...(p.size||[1,1,1]));
 else if(p.type==='cyl')geo=new THREE.CylinderGeometry(p.rTop??p.r??.5,p.r??.5,p.h??1,p.seg||10);
 else if(p.type==='cone')geo=new THREE.ConeGeometry(p.r||.5,p.h||1,p.seg||8);
 else if(p.type==='torus')geo=new THREE.TorusGeometry(p.r||1,p.tube||.05,8,24);
 else if(p.type==='lathe')geo=new THREE.CylinderGeometry(.5,.7,1,12);
 else if(p.type==='sphere')geo=new THREE.SphereGeometry(p.r||.25,12,10);
 else return;
 const mesh=new THREE.Mesh(geo,m),at=p.at||[0,0,0],rot=p.rot||[0,0,0];mesh.position.set(...at);mesh.rotation.set(...rot);mesh.castShadow=p.shadow!==false;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function buildSuppliedPlaces(){
 const layouts=[
  {key:'01-bandstand.json',at:[-1,.24,1],scale:1},
  {key:'02-owl-forest.json',at:[-8,.23,-5],scale:1.28},
  {key:'05-beach.json',at:[8,.24,7],scale:1.18}
 ];
 for(const item of layouts){const data=suppliedRecipes[item.key];if(!data)continue;const rootGroup=new THREE.Group();rootGroup.position.set(...item.at);rootGroup.scale.setScalar(item.scale);scene.add(rootGroup);(data.parts||[]).forEach(part=>recipePart(rootGroup,part));}
}
function buildMarketIslandFromRecipe(){
 const plan=suppliedRecipes['pazarlik-adacigi.json'];if(!plan)return;
 const group=new THREE.Group();group.position.set(19,0,2.5);scene.add(group);
 const shape=new THREE.Shape();plan.coast.forEach((pt,i)=>i?shape.lineTo(pt[0],pt[1]):shape.moveTo(pt[0],pt[1]));shape.closePath();
 const landGeo=new THREE.ShapeGeometry(shape,2);landGeo.rotateX(-Math.PI/2);const land=new THREE.Mesh(landGeo,new THREE.MeshStandardMaterial({color:'#8c9d70',roughness:1,flatShading:true,side:THREE.DoubleSide}));land.position.y=.32;land.receiveShadow=true;group.add(land);
 const shore=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.55,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:'#d9c18f',roughness:1}));shore.rotation.x=-Math.PI/2;shore.position.y=-.12;shore.receiveShadow=true;group.add(shore);
 (plan.hills||[]).forEach(h=>{const hill=new THREE.Mesh(new THREE.ConeGeometry(h.r,h.h,9),recipeMaterial({color:'green'}));hill.position.set(h.at[0],.32+h.h/2,h.at[1]);group.add(hill);});
 (plan.zones||[]).forEach(zone=>{const zShape=new THREE.Shape();zone.poly.forEach((pt,i)=>i?zShape.lineTo(pt[0],pt[1]):zShape.moveTo(pt[0],pt[1]));zShape.closePath();const zoneMesh=new THREE.Mesh(new THREE.ShapeGeometry(zShape),recipeMaterial({color:zone.kind==='sand'?'warm':zone.kind==='forest'?'green':'paper'}));zoneMesh.rotation.x=-Math.PI/2;zoneMesh.position.y=.35;group.add(zoneMesh);if(zone.kind==='forest'){for(let i=0;i<(zone.trees||5);i++){const pt=zone.poly[i%zone.poly.length];const tree=new THREE.Group();tree.position.set(pt[0]+((i%3)-1)*.35,.36,pt[1]+((i%2)-.5)*.35);group.add(tree);recipePart(tree,{type:'cyl',r:.09,h:.75,at:[0,.38,0],paint:{color:'wood'}});recipePart(tree,{type:'cone',r:.48,h:1.2,at:[0,1.1,0],paint:{color:'green'}});}}});
 (plan.items||[]).forEach(item=>{const at=item.at||[0,0],x=at[0],z=at[1];if(item.kind==='house')makeRecipeHouse(group,x,.35,z,item.rot||0,item.v||0);else if(item.kind==='tree'){const g=new THREE.Group();g.position.set(x,.35,z);g.rotation.y=item.rot||0;group.add(g);recipePart(g,{type:'cyl',r:.12,rTop:.09,h:1,at:[0,.5,0],paint:{color:'wood'}});recipePart(g,{type:'cone',r:.65,h:item.h||1.5,at:[0,1.35,0],paint:{color:'green'}});}else if(item.kind==='rock'){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(item.s||.5),recipeMaterial({color:'ink'}));rock.position.set(x,.35+(item.s||.5)*.35,z);group.add(rock);}else if(item.kind==='boat'){const boat=new THREE.Group();boat.position.set(x,.35,z);boat.rotation.y=item.rot||0;group.add(boat);recipePart(boat,{type:'box',size:[1.5,.22,.55],at:[0,.12,0],paint:{color:'wood'}});recipePart(boat,{type:'box',size:[.05,1,.05],at:[0,.65,0],paint:{color:'ink'}});}else if(item.kind==='lamp'){recipePart(group,{type:'cyl',r:.07,h:1.5,at:[x,.75,z],paint:{color:'wood'}});recipePart(group,{type:'sphere',r:.18,at:[x,1.55,z],paint:{color:'warm'}});}});
 (plan.paths||[]).forEach(path=>{const pts=path.pts.map(pt=>new THREE.Vector3(pt[0],.39,pt[1]));const curve=new THREE.CatmullRomCurve3(pts);const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,32,.16,6,false),recipeMaterial({color:'warm'}));group.add(tube);});
 // A clear timber bridge links the supplied side-island plan to the main shore.
 for(let i=0;i<12;i++){const plank=new THREE.Mesh(new THREE.BoxGeometry(.72,.16,.82),recipeMaterial({color:'wood'}));plank.position.set(12.8+i*.58,.16,1.2+i*.1);plank.rotation.y=-.1;scene.add(plank);}
}
function makeRecipeHouse(parent,x,y,z,rot=0,variant=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;parent.add(g);recipePart(g,{type:'box',size:[1.25,1.05,1.05],at:[0,.52,0],paint:{color:variant%2?'paper':'warm'}});recipePart(g,{type:'cone',r:.95,h:.7,at:[0,1.35,0],paint:{color:'wood'}});recipePart(g,{type:'box',size:[.25,.58,.035],at:[0,.3,.54],paint:{color:'ink'}});}
function makeIsland(){
 const seaGeo=new THREE.PlaneGeometry(180,180,1,1);water=new THREE.Mesh(seaGeo,new THREE.MeshStandardMaterial({color:'#285e69',roughness:.35,metalness:.12,transparent:true,opacity:.97}));water.rotation.x=-Math.PI/2;water.position.y=-.48;scene.add(water);
 // broad sandy shore, then softly irregular green land mesh
 const shore=new THREE.Mesh(new THREE.CylinderGeometry(16.7,17.5,.65,80,1),mat('#d9c18f'));shore.position.y=-.05;shore.scale.z=.88;shore.receiveShadow=true;scene.add(shore);
 const geo=new THREE.CircleGeometry(16,96);geo.rotateX(-Math.PI/2);const pos=geo.attributes.position;const colors=[];const c1=new THREE.Color('#78966d'),c2=new THREE.Color('#9eaa79');for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i),r=Math.sqrt(x*x+z*z);let edge=1+.035*Math.sin(Math.atan2(z,x)*7)+.025*Math.cos(Math.atan2(z,x)*11);let k=Math.min(1,r/16);pos.setY(i,.22+Math.max(0,1-r/16)*(.5+.2*Math.sin(x*.4)*Math.cos(z*.3)));let c=c1.clone().lerp(c2,Math.max(0,Math.sin(x*.27+z*.15))*.25);colors.push(c.r,c.g,c.b);}geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();const land=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:THREE.DoubleSide}));land.position.y=.06;land.receiveShadow=true;scene.add(land);island=land;
 // paths winding through the island
 const pathMat=mat('#d8bd8b');function path(points,r=.48){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],.28,p[1])));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,50,r,7,false),pathMat);mesh.scale.y=.15;mesh.receiveShadow=true;scene.add(mesh);}path([[-13,2],[-8,1],[-4,2],[0,1],[5,2],[10,1],[13,-1]],.43);path([[0,1],[-1,-3],[-4,-7],[-7,-9]],.38);path([[0,1],[3,-3],[7,-6],[9,-8]],.38);
 // woodland clusters
 [[-12,-6],[-10,-7],[-8,-8],[-6,-6],[-12,-2],[-9,-3],[-6,-4],[10,-9],[12,-7],[13,-4],[11,-2],[8,-3],[-12,7],[-9,8]].forEach((p,i)=>makeTree(p[0],p[1],.8+(i%3)*.12));
 // The supplied Bandstand recipe is rendered below from the original JSON.
 // lighthouse tower
 const tower=new THREE.Group();tower.position.set(10,0,-7);scene.add(tower);cylinder(tower,0,1.5,0,.7,.95,3,mat('#e0d6bc'),10);cylinder(tower,0,3.15,0,.9,.9,.22,mat('#674d3f'),10);cylinder(tower,0,3.58,0,.64,.64,.7,mat('#d3b78c'),10);const lamp=new THREE.Mesh(new THREE.SphereGeometry(.32,16,12),new THREE.MeshBasicMaterial({color:0xffd58c}));lamp.position.y=3.6;tower.add(lamp);const light=new THREE.PointLight(0xffd18a,0,17);light.position.set(10,4,-7);scene.add(light);tower.userData={lamp,light};
 // The supplied Beach recipe is rendered below from the original JSON.
 // props, stones, flowers
 [[-3,-7],[-1,-8],[1,-7],[3,-8],[6,0],[-8,0],[4,8],[-4,8]].forEach((p,i)=>makeRock(p[0],p[1],.25+(i%3)*.12));
 // Apply the supplied place recipes and the exact Pazarlık Adacığı island plan.
 buildSuppliedPlaces();
 buildMarketIslandFromRecipe();
 return {tower};
}
function terrainHeight(x,z){
 const r=Math.sqrt(x*x+z*z);
 return .06+.22+Math.max(0,1-r/16)*(.5+.2*Math.sin(x*.4)*Math.cos(z*.3));
}
function part(parent,geo,material,x=0,y=0,z=0,sx=1,sy=1,sz=1){
 const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function charMat(color,rough=.92){return new THREE.MeshStandardMaterial({color,roughness:rough,flatShading:true});}
function spherePart(g,color,x,y,z,sx,sy,sz){return part(g,new THREE.SphereGeometry(1,16,12),charMat(color),x,y,z,sx,sy,sz);}
function addEyes(g,spacing,y,z,eyeColor='#fff8e8'){
 for(const side of [-1,1]){
  spherePart(g,eyeColor,side*spacing,y,z,.105,.12,.07);
  spherePart(g,'#202b2b',side*spacing,y,z+.061,.047,.065,.035);
  spherePart(g,'#ffffff',side*spacing-.018,y+.025,z+.091,.018,.022,.012);
 }
}
function makeSuppliedCharacterModel(id){
 const rootModel=new THREE.Group();
 const recipe=(window.SUPPLIED_CHARACTERS||{})[id]||{};
 const scale=recipe.scale||1;
 const fur=charMat('#9a704c'), cream=charMat('#eadfc8'), dark=charMat('#293b37'), green=charMat('#66885b'), pale=charMat('#f0e8d7'), orange=charMat('#c77c53'), red=charMat('#b95645'), wood=charMat('#795b43');
 const limb=(x1,y1,z1,x2,y2,z2,r,color)=>{
  const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),d=new THREE.Vector3().subVectors(b,a);
  const m=part(rootModel,new THREE.CylinderGeometry(r*.72,r,d.length(),8),color,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;
 };
 if(id==='owl'){
  spherePart(rootModel,'#876346',0,.78,0,.53,.72,.42);spherePart(rootModel,'#d9c6a4',0,.72,.34,.34,.48,.12);
  spherePart(rootModel,'#876346',0,1.48,0,.52,.48,.42);spherePart(rootModel,'#a77d55',-.33,1.82,0,.16,.28,.16);spherePart(rootModel,'#a77d55',.33,1.82,0,.16,.28,.16);
  addEyes(rootModel,.19,1.52,.36);part(rootModel,new THREE.ConeGeometry(.12,.2,5),orange,0,1.34,.49);
  for(const side of [-1,1]){spherePart(rootModel,'#a77d55',side*.48,.92,0,.22,.48,.18);limb(side*.16,.22,0,side*.2,.04,.03,.07,wood);}
  for(let i=0;i<3;i++)limb(-.22+i*.22,.08,.05,-.28+i*.22,-.08,.12,.035,orange);
 } else if(id==='frog'){
  spherePart(rootModel,'#6f965c',0,.7,0,.55,.72,.48);spherePart(rootModel,'#b9c99a',0,.56,.37,.37,.32,.14);
  spherePart(rootModel,'#78a365',0,1.36,.03,.57,.43,.48);
  for(const side of [-1,1]){spherePart(rootModel,'#78a365',side*.32,1.68,.02,.2,.22,.2);spherePart(rootModel,'#fff5df',side*.32,1.69,.16,.13,.14,.09);spherePart(rootModel,'#26342c',side*.32,1.69,.235,.055,.075,.035);limb(side*.36,.82,.02,side*.68,.48,.2,.09,green);limb(side*.28,.28,0,side*.4,.08,.12,.1,green);}
  const smile=part(rootModel,new THREE.TorusGeometry(.16,.025,6,18,Math.PI),dark,0,1.18,.47);smile.rotation.z=Math.PI;
 } else if(id==='bear'){
  spherePart(rootModel,'#916b4a',0,.76,0,.62,.72,.48);spherePart(rootModel,'#d7bd96',0,.7,.4,.39,.45,.13);
  spherePart(rootModel,'#916b4a',0,1.48,0,.52,.5,.45);for(const side of [-1,1])spherePart(rootModel,'#916b4a',side*.4,1.82,0,.17,.18,.16);
  spherePart(rootModel,'#d7bd96',0,1.35,.42,.23,.19,.13);spherePart(rootModel,'#252d29',0,1.39,.54,.075,.06,.04);addEyes(rootModel,.19,1.54,.39);
  for(const side of [-1,1]){limb(side*.45,1.05,0,side*.72,.42,.08,.16,fur);limb(side*.25,.28,0,side*.3,.06,.1,.13,fur);}
  // tiny beekeeper satchel, matching the supplied bear's islander/beekeeper role
  const satchel=part(rootModel,new THREE.BoxGeometry(.34,.3,.12),charMat('#c69a57'),.42,.82,.25);satchel.rotation.z=-.2;
 } else if(id==='mushroom'){
  part(rootModel,new THREE.CylinderGeometry(.28,.38,.9,12),pale,0,.55,0,1,.95,1);
  spherePart(rootModel,'#f5ead5',0,1.02,.02,.29,.23,.27);addEyes(rootModel,.12,1.04,.26);
  const cap=part(rootModel,new THREE.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI/2),red,0,1.36,0,.72,.42,.68);
  for(const [x,z] of [[-.3,.12],[.22,.2],[0,-.2]])spherePart(rootModel,'#fff1d8',x,1.57,z,.055,.04,.055);
  for(const side of [-1,1])limb(side*.25,.7,0,side*.43,.42,.12,.06,pale);
 } else if(id==='snowman'){
  spherePart(rootModel,'#eee9dc',0,.48,0,.48,.48,.43);spherePart(rootModel,'#f4eee1',0,1.15,0,.36,.38,.34);spherePart(rootModel,'#f4eee1',0,1.75,0,.29,.29,.28);
  addEyes(rootModel,.11,1.79,.25);part(rootModel,new THREE.ConeGeometry(.075,.36,7),orange,0,1.68,.43,1,1,1).rotation.x=Math.PI/2;
  for(const side of [-1,1])limb(side*.34,1.18,0,side*.68,1.42,0,.055,wood);
  const scarf=part(rootModel,new THREE.TorusGeometry(.34,.075,7,20),charMat('#b65e4c'),0,1.42,0);scarf.rotation.x=Math.PI/2;
  part(rootModel,new THREE.CylinderGeometry(.22,.28,.18,8),dark,0,2.05,0);part(rootModel,new THREE.CylinderGeometry(.14,.14,.35,8),dark,0,2.28,0);
 } else { // Towner rabbit
  spherePart(rootModel,'#e8ddc6',0,.68,0,.43,.65,.38);spherePart(rootModel,'#f0e6d2',0,1.42,.02,.38,.36,.34);
  for(const side of [-1,1]){const ear=spherePart(rootModel,'#e8ddc6',side*.2,1.93,-.01,.12,.43,.11);ear.rotation.z=side*-.16;spherePart(rootModel,'#bd8e7b',side*.2,1.94,.09,.055,.31,.035);limb(side*.32,.9,0,side*.56,.55,.12,.065,cream);}
  addEyes(rootModel,.13,1.45,.31);spherePart(rootModel,'#bd8e7b',0,1.32,.36,.07,.05,.04);
  const book=part(rootModel,new THREE.BoxGeometry(.3,.38,.1),charMat('#66885b'),.28,.76,.31);book.rotation.z=-.2;
 }
 rootModel.scale.setScalar(scale*1.12);
 return rootModel;
}
function addCharacter(c){
 const model=makeSuppliedCharacterModel(c.id);
 const baseY=terrainHeight(c.x,c.z);
 model.position.set(c.x,baseY,c.z);model.userData.character=c;scene.add(model);
 const shadow=part(scene,new THREE.CircleGeometry(.62,24),new THREE.MeshBasicMaterial({color:'#17332c',transparent:true,opacity:.28}),c.x,baseY+.025,c.z);shadow.rotation.x=-Math.PI/2;
 const marker=part(scene,new THREE.RingGeometry(.48,.56,28),new THREE.MeshBasicMaterial({color:'#e8bd8c',transparent:true,opacity:.82,side:THREE.DoubleSide}),c.x,baseY+.045,c.z);marker.rotation.x=-Math.PI/2;
 c.mesh=model;c.marker=marker;c.shadow=shadow;c.baseY=baseY;
}
function makePlayer(){
 playerGroup=makeSuppliedCharacterModel('towner.c');
 // Explorer details distinguish the playable character from the Towner NPC.
 const backpack=part(playerGroup,new THREE.BoxGeometry(.38,.48,.22),charMat('#b87952'),0,.78,-.34);backpack.rotation.x=-.12;
 const scarf=part(playerGroup,new THREE.TorusGeometry(.34,.07,7,20),charMat('#d17c5c'),0,1.12,0);scarf.rotation.x=Math.PI/2;
 playerGroup.scale.multiplyScalar(.94);
 scene.add(playerGroup);playerGroup.position.set(0,terrainHeight(0,12),12);player=playerGroup;
}
function applyTide(hour){
 tideHour=Number(hour);const high=(Math.cos((tideHour-2)/24*Math.PI*2)+1)/2;
 const timeLabel=String(tideHour).padStart(2,'0')+':40';$('tide-time').textContent=timeLabel;$('clock-label').textContent=timeLabel;
 const state=high>.64?'YÜKSELEN SU':high<.32?'SU ÇEKİLİYOR':'DURGUN GELGİT';$('tide-state').textContent=state;$('tide-label').textContent=high>.64?'HIGH TIDE':high<.32?'LOW TIDE':'CALM TIDE';
 if(water){water.position.y=-.62+high*.22;water.material.color.set(high>.64?'#367887':'#285e69');}
 const dusk=(Math.abs(tideHour-18)/12);const sky=new THREE.Color('#82a9a4').lerp(new THREE.Color('#344b60'),Math.min(1,Math.max(0,(tideHour<6?(6-tideHour)/6:tideHour>18?(tideHour-18)/5:0))));
 if(scene){scene.background=sky;scene.fog.color.copy(sky);}const slider=$('tide-slider');if(slider&&Number(slider.value)!==tideHour)slider.value=tideHour;
}
function init(){scene=new THREE.Scene();scene.background=new THREE.Color('#82a9a4');scene.fog=new THREE.FogExp2('#82a9a4',.012);camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,220);camera.position.set(0,8,21);renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;root.appendChild(renderer.domElement);clock=new THREE.Clock();const hemi=new THREE.HemisphereLight('#d8e6d2','#3b5548',2.1);scene.add(hemi);const sun=new THREE.DirectionalLight('#ffe0b4',2.7);sun.position.set(-12,22,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-25;sun.shadow.camera.right=25;sun.shadow.camera.top=25;sun.shadow.camera.bottom=-25;scene.add(sun);const fill=new THREE.DirectionalLight('#8db8c1',.8);fill.position.set(15,10,-15);scene.add(fill);const world=makeIsland();characterData.forEach(addCharacter);makePlayer();world.tower.userData.light.intensity=0;applyTide(18);window.addEventListener('resize',resize);bindControls();setTimeout(()=>$('loading').classList.add('done'),450);animate();}
function resize(){if(!camera)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
function bindControls(){window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.key.toLowerCase()==='e'&&started&&!paused)interact();if(e.key==='Escape'){closeDialogue();closeJournal();}});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);renderer.domElement.addEventListener('pointerdown',e=>{if(!started||paused)return;dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(!dragging||paused)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.004;pitch=THREE.MathUtils.clamp(pitch+dy*.003,-.05,.9);});renderer.domElement.addEventListener('pointerup',()=>dragging=false);renderer.domElement.addEventListener('pointercancel',()=>dragging=false);$('start-button').onclick=()=>{started=true;paused=false;$('start-screen').classList.add('dismiss');showToast('Find the neighbours. The island is listening.');};$('close-dialogue').onclick=closeDialogue;$('close-journal').onclick=closeJournal;$('journal-button').onclick=openJournal;$('continue-explore').onclick=()=>{$('ending').classList.add('hidden');paused=false;};$('sound-toggle').onclick=toggleSound;$('tide-slider').addEventListener('input',e=>applyTide(e.target.value));}
function move(dt){
 if(!started||paused)return;
 const forwardInput=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);
 const strafeInput=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
 if(!forwardInput&&!strafeInput)return;
 // The camera sits behind the player. W follows the camera's viewing direction;
 // S reverses it. D is screen-right and A is screen-left at every camera angle.
 const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();
 const screenRight=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
 const velocity=forward.multiplyScalar(forwardInput).add(screenRight.multiplyScalar(strafeInput));
 if(velocity.lengthSq()>0){velocity.normalize().multiplyScalar(5.2*dt);player.position.add(velocity);player.position.x=THREE.MathUtils.clamp(player.position.x,-14.5,14.5);player.position.z=THREE.MathUtils.clamp(player.position.z,-13.5,13.5);player.position.y=terrainHeight(player.position.x,player.position.z);player.rotation.y=Math.atan2(velocity.x,velocity.z);}
}
function updateCamera(dt){if(!player)return;const offset=new THREE.Vector3(-Math.sin(yaw)*12*Math.cos(pitch),6.2+pitch*3,Math.cos(yaw)*12*Math.cos(pitch));const target=player.position.clone().add(new THREE.Vector3(0,1,0));const desired=target.clone().add(offset);camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target);}
function updateProximity(t){let found=null,best=2.65;for(const c of characterData){const d=Math.hypot(player.position.x-c.x,player.position.z-c.z);if(d<best){best=d;found=c;}}nearest=found;$('interaction-hint').classList.toggle('visible',!!found&&started&&!paused);if(found){$('toast-text').textContent=found.name+' is nearby';$('character-toast').classList.add('show');}else{$('character-toast').classList.remove('show');}}
function interact(){if(!nearest)return;const c=nearest;paused=true;visited.add(c.id);$('dialogue-avatar').src='assets/characters/'+c.id+'.png';$('dialogue-name').textContent=c.name;$('dialogue-role').textContent=c.role;$('dialogue-text').textContent=c.line;const choices=$('dialogue-choices');choices.innerHTML='';c.choices.forEach((choice,i)=>{const b=document.createElement('button');b.className='choice-button';b.innerHTML='<span>'+choice[0]+'</span><span>↗</span>';b.onclick=()=>{ $('dialogue-text').textContent=choice[1];choices.innerHTML='';if(c.fragment&&!fragments.has(c.id)){fragments.add(c.id);$('fragment-count').textContent=fragments.size+' / 3';$('fragment-progress').style.width=(fragments.size/3*100)+'%';const note=document.createElement('div');note.className='fragment-note';note.textContent='✳  '+c.fragment+' added to your journal';choices.appendChild(note);}const done=document.createElement('button');done.className='choice-button';done.innerHTML='<span>Continue exploring</span><span>↗</span>';done.onclick=()=>{closeDialogue();updateJournal();checkEnding();};choices.appendChild(done);updateJournal();};choices.appendChild(b);});$('dialogue').classList.remove('hidden');}
function closeDialogue(){ $('dialogue').classList.add('hidden');if(started)paused=false;updateJournal(); }
function openJournal(){paused=true;updateJournal();$('journal').classList.remove('hidden');}
function closeJournal(){ $('journal').classList.add('hidden');if(started)paused=false; }
function updateJournal(){const list=$('journal-entries');if(!list)return;list.innerHTML='';characterData.forEach(c=>{const row=document.createElement('div');row.className='journal-entry';const img=document.createElement('img');img.src='assets/characters/'+c.id+'.png';const text=document.createElement('div');const name=document.createElement('b');name.textContent=c.name;const sub=document.createElement('small');sub.textContent=visited.has(c.id)?(fragments.has(c.id)?c.fragment:'You shared a moment on '+c.area.toLowerCase()+'.'):'A voice waiting to be found';text.append(name,sub);const status=document.createElement('span');status.className='entry-status';status.textContent=visited.has(c.id)?'MET':'UNKNOWN';row.append(img,text,status);list.appendChild(row);});$('journal-status').textContent=visited.size+' / 6 ENCOUNTERS';}
function checkEnding(){if(fragments.size>=3){$('ending').classList.remove('hidden');paused=true;const tower=scene.children.find(o=>o.position&&o.position.x===10&&o.position.z===-7);if(tower&&tower.userData.light)tower.userData.light.intensity=4;}}
function showToast(message){$('toast-text').textContent=message;$('character-toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('character-toast').classList.remove('show'),3600);}
function toggleSound(){soundOn=!soundOn;$('sound-toggle').innerHTML=soundOn?'♫ <span>SOUND ON</span>':'♫ <span>SOUND OFF</span>';if(soundOn){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type='sine';osc.frequency.value=110;gain.gain.value=.012;osc.connect(gain);gain.connect(audioCtx.destination);osc.start();$('sound-toggle').dataset.active='1';}catch(e){}}else if(audioCtx){audioCtx.suspend();}}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;updateCamera(dt);move(dt);updateCamera(dt);if(player){for(const c of characterData){c.mesh.rotation.y=Math.atan2(player.position.x-c.x,player.position.z-c.z);c.mesh.position.y=c.baseY+Math.sin(t*1.7+c.x)*.035;c.marker.position.y=c.baseY+.045;c.shadow.position.y=c.baseY+.025;c.marker.material.opacity=.62+.18*Math.sin(t*2+c.z);}if(started&&!paused)updateProximity(t);const px=player.position.x,pz=player.position.z;let area='THE OLD PIER',sub='A quiet beginning';if(px<-5&&pz<-2){area='THE OLD GROVE';sub='Where old stories take root';}else if(px>5&&pz>3){area='THE TIDELINE';sub='Listen between the waves';}else if(px>6&&pz<-3){area='LIGHTHOUSE POINT';sub='The signal waits here';}else if(pz>6&&px<2){area='THE LITTLE SQUARE';sub='A place for meeting';}else if(px>14){area='THE TRADER’S ISLET';sub='A small market across the bridge';}else if(pz<-7){area='THE NORTH PATH';sub='A view across the cove';}else if(Math.abs(px)<3&&Math.abs(pz)<3){area='THE BANDSTAND';sub='The heart of the island';}$('area-name').textContent=area;$('area-subtitle').textContent=sub;const mapX=88+(player.position.x/25)*55,mapY=72+(player.position.z/16)*42;$('map-player').setAttribute('transform',`translate(${mapX-88} ${mapY-72})`);}if(water){water.position.y=-.48+Math.sin(t*.4)*.025;}renderer.render(scene,camera);}
// Recipes are bundled locally so the project also works when opened directly
// from Finder (file://), where browsers block fetch() requests for JSON files.
// On GitHub Pages the same bundled data is used, keeping the project self-contained.
function boot(){
 try {
  init();
 } catch (err) {
  console.error('Whispering Island initialization failed:', err);
  const loading = $('loading');
  loading.innerHTML = '<span>THE ISLAND COULD NOT START — OPEN THE BROWSER CONSOLE FOR DETAILS</span>';
 }
}
if (window.SUPPLIED_RECIPES) {
 Object.assign(suppliedRecipes, window.SUPPLIED_RECIPES);
 boot();
} else {
 Promise.all(['01-bandstand.json','02-owl-forest.json','05-beach.json','pazarlik-adacigi.json'].map(async file=>{
  const response=await fetch(ASSET_BASE+(file==='pazarlik-adacigi.json'?'islands/':'places/')+file);
  if(!response.ok)throw new Error('Missing asset recipe: '+file);
  suppliedRecipes[file]=await response.json();
 })).then(boot).catch(err=>{console.error(err);$('loading').textContent='ASSET RECIPES COULD NOT LOAD — CHECK THE ASSETS FOLDER';});
 }
})();
