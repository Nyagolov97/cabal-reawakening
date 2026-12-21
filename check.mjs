
import * as THREE from 'three';
const $=id=>document.getElementById(id),root=$('game');
const classes={
 Warrior:{hp:125,mp:55,atk:13,def:5,skill:'Power Slash',color:0xb9c8d4},
 Blader:{hp:100,mp:65,atk:15,def:2,skill:'Twin Fang',color:0xb7d8d2},
 Wizard:{hp:85,mp:100,atk:18,def:0,skill:'Arcane Nova',color:0xb9a5ee},
 'Force Archer':{hp:90,mp:90,atk:16,def:1,skill:'Piercing Shot',color:0x9bd9ed},
 'Force Shielder':{hp:140,mp:60,atk:10,def:9,skill:'Aegis Burst',color:0xd9c38b},
 'Force Blader':{hp:105,mp:80,atk:16,def:3,skill:'Hex Strike',color:0xd59adf}
};
const ITEM_DB={
 'Rusty Sword':{slot:'weapon',atk:2,def:0,rarity:'Common',price:35},
 'Apprentice Armor':{slot:'armor',atk:0,def:2,rarity:'Common',price:40},
 'Traveler Amulet':{slot:'accessory',atk:1,def:1,rarity:'Common',price:45},
 'Iron Sword':{slot:'weapon',atk:8,def:0,rarity:'Uncommon',price:180},
 'Guard Armor':{slot:'armor',atk:0,def:6,rarity:'Uncommon',price:160},
 'Forest Fang':{slot:'weapon',atk:12,def:0,rarity:'Rare',price:260},
 'Beast Hide Armor':{slot:'armor',atk:0,def:10,rarity:'Rare',price:240},
 'Corrupted Talisman':{slot:'accessory',atk:5,def:4,rarity:'Rare',price:220},
 'Ancient Blade':{slot:'weapon',atk:19,def:0,rarity:'Epic',price:500}
};
const QUESTS=[
 {id:'first_hunt',name:'First Hunt',desc:'Победи 3 Corrupted Beasts.',target:3,kind:'Corrupted Beast',rewardLev:150,rewardXP:100},
 {id:'forest_cleanse',name:'Forest Cleanse',desc:'Победи 5 Forest Stalkers.',target:5,kind:'Forest Stalker',rewardLev:300,rewardXP:180},
 {id:'frontier_guardian',name:'Frontier Guardian',desc:'Победи 10 чудовища от всякакъв вид.',target:10,kind:'any',rewardLev:600,rewardXP:350}
];

let roster={};try{roster=JSON.parse(localStorage.getItem('cabal-roster-v10')||'{}')||{}}catch(e){}
let active='Warrior',S;function fresh(n){let c=classes[n];return {heroClass:n,gender:'male',level:1,xp:0,lev:100,hp:c.hp,mp:c.mp,potions:3,kills:0,battle:false,battleUntil:0,sp:0,questAccepted:false,questClaimed:false,questState:{},activeQuestId:null,inventory:['Rusty Sword','Apprentice Armor','Traveler Amulet'],equipment:{weapon:'Rusty Sword',armor:'Apprentice Armor',accessory:'Traveler Amulet'}}}
try{active=localStorage.getItem('cabal-active-v11')||'Warrior'}catch(e){}
S=roster[active]||fresh(active);
S={...fresh(active),...S};S.gender=S.gender||'male';
S.inventory=Array.isArray(S.inventory)?S.inventory:['Rusty Sword','Apprentice Armor'];
// Migrate legacy string entries to unique item instances, so duplicate copies are tracked separately.
S.inventory=S.inventory.map((it,i)=>typeof it==='string'?{id:'item-'+Date.now()+'-'+i+'-'+Math.random().toString(36).slice(2,7),name:it}:it);
S.equippedIds=S.equippedIds||{};
S.deathPenalty=!!S.deathPenalty;S.pendingDeath=!!S.pendingDeath;
S.hpPenalty=Math.max(0,Number(S.hpPenalty)||0);
if(S.deathPenalty&&!S.hpPenalty){
 S.hpPenalty=Math.ceil((classes[active]?.hp||100)*.2);
 S.hp=Math.max(1,(classes[active]?.hp||100)-S.hpPenalty);
}
for(const slot of ['weapon','armor','accessory']){
 const equippedName=S.equipment?.[slot];
 if(equippedName&&!S.equippedIds[slot]){
  const found=S.inventory.find(it=>it.name===equippedName);
  if(found)S.equippedIds[slot]=found.id;
 }
}
function itemName(it){return typeof it==='string'?it:it?.name||'Unknown Item'}
function makeItem(name){return {id:'item-'+Date.now()+'-'+Math.random().toString(36).slice(2,10),name}}
function itemSellPrice(name){return Math.max(1,Math.floor((ITEM_DB[name]?.price||20)*0.5))}

S.equipment={weapon:'Rusty Sword',armor:'Apprentice Armor',accessory:'Traveler Amulet',...(S.equipment||{})};
S.questAccepted=!!S.questAccepted;S.questClaimed=!!S.questClaimed;S.kills=S.kills||0;S.potions=S.potions??3;S.sp=Math.max(0,Math.min(100,S.sp??0));
S.questState=S.questState||{};
if(!S.questState.first_hunt){let n=Math.min(3,Math.max(0,S.questKills||0));S.questState.first_hunt={progress:n,accepted:!!S.questAccepted,claimed:!!S.questClaimed,completed:!!S.questClaimed||n>=3};}
for(const q of QUESTS)S.questState[q.id]=S.questState[q.id]||{progress:0,accepted:false,claimed:false,completed:false};
if(S.questState.first_hunt.completed)S.questState.first_hunt.progress=3;
S.activeQuestId=S.activeQuestId||(QUESTS.find(q=>S.questState[q.id].accepted&&!S.questState[q.id].claimed)?.id||null);
let scene,camera,renderer,player,enemy,ground,enemies=[],dyingEnemies=[],projectiles=[],clock=new THREE.Clock(),yaw=0,camDist=6,joy={x:0,y:0},drag=null,zone=S.zone||'city',enemyHP=80,lastAttack=0,lastEnemyHit=0,targetEnemy=null;
const keys={};let sprinting=false;addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'&&!e.repeat)attack(false);if(e.code==='KeyQ'&&!e.repeat)attack(true);if(e.code==='KeyB'&&!e.repeat)$('battle').click();if(e.code==='ShiftLeft'||e.code==='ShiftRight')sprinting=true});addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='ShiftLeft'||e.code==='ShiftRight')sprinting=false});
function toast(t){let e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>e.style.display='none',1900)}
function save(show=true){try{if(S.questState?.first_hunt){S.questAccepted=!!S.questState.first_hunt.accepted||!!S.questState.first_hunt.completed;S.questClaimed=!!S.questState.first_hunt.claimed;S.questKills=Math.min(3,S.questState.first_hunt.progress||0)}S.zone=zone;roster[active]=S;localStorage.setItem('cabal-roster-v10',JSON.stringify(roster));localStorage.setItem('cabal-active-v11',active);if(show)toast('Героят е запазен локално.')}catch(e){toast('Грешка при запазването. Провери паметта на браузъра.')}}
function gearStats(){let a=0,d=0;for(let item of Object.values(S.equipment||{})){let v=ITEM_DB[item];if(v){a+=v.atk;d+=v.def}}return {atk:a,def:d}}
function characterStats(){let c=classes[active],g=gearStats();return {hp:c.hp+(S.level-1)*10,mp:c.mp,atk:c.atk+(S.level-1)*2+g.atk,def:c.def+g.def}}
function maxHP(){return Math.max(1,characterStats().hp-(S.hpPenalty||0))}

function rarityClass(r){return 'rarity-'+String(r||'Common').toLowerCase()}
function itemLabel(n){let v=ITEM_DB[n]||{};return `<span class="${rarityClass(v.rarity)}">${n}</span> · ATK +${v.atk||0} · DEF +${v.def||0} · ${v.slot||'item'}`}
function dropLoot(){
 const pool=['Iron Sword','Guard Armor','Forest Fang','Beast Hide Armor','Corrupted Talisman','Ancient Blade'];
 const item=pool[Math.floor(Math.random()*pool.length)];
 S.inventory=S.inventory||[];S.inventory.push(makeItem(item));
 let v=ITEM_DB[item];toast('LOOT: '+item+' · '+v.rarity);
}
function updateHud(){
 let c=classes[active],baseMax=characterStats().hp,effectiveMax=maxHP(),penalty=Math.max(0,Math.ceil(baseMax-effectiveMax));
 $('hero').textContent=active.toUpperCase()+' · Lv.'+S.level;
 $('hp').textContent=Math.max(0,Math.ceil(S.hp))+'/'+effectiveMax+(penalty?' (-'+penalty+')':'');
 $('mp').textContent=Math.ceil(S.mp)+'/'+c.mp;$('sp').textContent=Math.floor(S.sp||0)+'/100';
 $('hpbar').style.width=Math.max(0,Math.min(100,S.hp/effectiveMax*100))+'%';
 $('mpbar').style.width=Math.max(0,S.mp/c.mp*100)+'%';$('spbar').style.width=Math.max(0,Math.min(100,S.sp||0))+'%';
 $('lev').textContent=S.lev;$('xp').textContent=S.xp+'/'+S.level*100;$('skill').textContent=c.skill.toUpperCase();
 $('potion').textContent='POTION ×'+(S.potions??3);$('battle').textContent=S.battle?'BATTLE ON':'BATTLE';
}
// v4.8: procedural micro-surface maps add material breakup until authored PBR assets are integrated.
function makeNoiseTexture(base=128,amplitude=18,size=256){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(size,size);
 for(let i=0;i<img.data.length;i+=4){const n=Math.max(0,Math.min(255,base+(Math.random()-.5)*amplitude));img.data[i]=img.data[i+1]=img.data[i+2]=n;img.data[i+3]=255;}
 ctx.putImageData(img,0,0);const t=new THREE.CanvasTexture(canvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.colorSpace=THREE.NoColorSpace;return t;
}
const skinRoughnessMap=makeNoiseTexture(188,24),metalRoughnessMap=makeNoiseTexture(88,46),clothRoughnessMap=makeNoiseTexture(205,20);
function mat(color,rough=.8,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,roughnessMap:rough>.5?clothRoughnessMap:metalRoughnessMap})}
function box(w,h,d,color,x,y,z){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);scene.add(m);return m}
function applyGearVisuals(){
 if(!player)return;
 // Remove previous equipment, including weapon groups attached to the wrist bone.
 player.traverse(o=>{if(o.userData&&o.userData.gearVisual&&o.parent){o.parent.remove(o);if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}}});
 const eq=S.equipment||{},armor=eq.armor||'Apprentice Armor',weapon=eq.weapon||'Rusty Sword',accessory=eq.accessory||'Traveler Amulet';
 const armorColors={'Apprentice Armor':0x91a9b5,'Guard Armor':0x607e9c,'Beast Hide Armor':0x66834c};
 const armorColor=armorColors[armor]||0x8c73aa;
 const armorMat=new THREE.MeshPhysicalMaterial({color:armorColor,metalness:.72,roughness:.29,roughnessMap:metalRoughnessMap,clearcoat:.38,clearcoatRoughness:.24});
 const chest=new THREE.Mesh(new THREE.CapsuleGeometry(.51,.94,5,12),armorMat);chest.position.y=1.16;chest.castShadow=true;chest.userData.gearVisual=true;player.add(chest);
 const shoulderMat=new THREE.MeshPhysicalMaterial({color:armorColor,metalness:.76,roughness:.25,roughnessMap:metalRoughnessMap,clearcoat:.4,clearcoatRoughness:.22});
 for(const side of [-1,1]){let pad=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),shoulderMat);pad.scale.set(1,.72,1);pad.position.set(side*.48,1.63,0);pad.userData.gearVisual=true;player.add(pad)}
 // Class-specific weapon families inspired by classic MMORPG roles. The equipped
 // weapon's material/rarity changes the finish, while each class keeps its own silhouette.
 const weaponColors={'Rusty Sword':0x9ca9b2,'Iron Sword':0xc2d2df,'Forest Fang':0x68d88b,'Ancient Blade':0xb58aff};
 const wc=weaponColors[weapon]||0xc2d2df;
 const metal=new THREE.MeshStandardMaterial({color:wc,metalness:.86,roughness:.2,emissive:weapon==='Forest Fang'?0x164c22:weapon==='Ancient Blade'?0x32134e:0x000000,emissiveIntensity:.55});
 const gold=new THREE.MeshStandardMaterial({color:0xb38a45,metalness:.82,roughness:.24});
 const grip=new THREE.MeshStandardMaterial({color:0x30251f,roughness:.8});
 const weaponRoot=new THREE.Group();weaponRoot.name='ClassWeapon_'+active;weaponRoot.userData.gearVisual=true;
 const part=(geo,material,x,y,z,rz=0)=>{const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.rotation.z=rz;m.castShadow=true;m.userData.gearVisual=true;weaponRoot.add(m);return m};
 const blade=(w,h,d)=>part(new THREE.BoxGeometry(w,h,d),metal,0,-h*.55,0);
 if(active==='Warrior'){
  part(new THREE.CylinderGeometry(.045,.05,.42,10),grip,0,-.08,0);
  part(new THREE.BoxGeometry(.42,.075,.11),gold,0,-.28,0);
  blade(weapon==='Ancient Blade'?.22:.15,weapon==='Ancient Blade'?1.35:1.08,.09);
  part(new THREE.ConeGeometry(.075,.18,4),metal,0,-1.28,0,Math.PI);
 }else if(active==='Blader'){
  // Dual blades are mounted separately, one per wrist below.
 }else if(active==='Wizard'){
  part(new THREE.CylinderGeometry(.035,.055,1.35,10),grip,0,-.48,0);
  part(new THREE.TorusGeometry(.18,.035,8,18),gold,0,-1.13,0);
  part(new THREE.IcosahedronGeometry(.16,1),new THREE.MeshStandardMaterial({color:0x65caff,emissive:0x1763a0,emissiveIntensity:1.1,metalness:.25,roughness:.2}),0,-1.13,0);
 }else if(active==='Force Archer'){
  const bow=new THREE.Mesh(new THREE.TorusGeometry(.48,.045,8,24,Math.PI),metal);bow.position.set(0,-.56,0);bow.rotation.z=Math.PI/2;bow.castShadow=true;bow.userData.gearVisual=true;weaponRoot.add(bow);
  part(new THREE.CylinderGeometry(.012,.012,1.02,6),gold,0,-.55,.015);
 }else if(active==='Force Shielder') {
  part(new THREE.CylinderGeometry(.04,.05,.38,9),grip,0,-.08,0);part(new THREE.BoxGeometry(.36,.07,.1),gold,0,-.27,0);blade(.14,1.02,.09);
 }else if(active==='Force Blader'){
  part(new THREE.CylinderGeometry(.04,.045,.38,9),grip,0,-.08,0);part(new THREE.BoxGeometry(.34,.07,.1),gold,0,-.27,0);blade(.13,1.13,.08);
  part(new THREE.OctahedronGeometry(.18),new THREE.MeshStandardMaterial({color:0xa66bdb,emissive:0x4d1b77,emissiveIntensity:.9,metalness:.3}),.28,-.72,.04);
 }
 const rightWrist=player.userData.bones?.RightWrist;
 const leftWrist=player.userData.bones?.LeftWrist;
 const mountWeapon=(root,hand,offset={x:0,y:-.02,z:.08},rot={x:.12,y:0,z:-.12})=>{
  const socket=hand==='left'?leftWrist:rightWrist;
  if(socket){socket.add(root);root.position.set(offset.x,offset.y,offset.z);root.rotation.set(rot.x,rot.y,rot.z)}
  else{player.add(root);root.position.set(hand==='left'?-0.66:0.66,1.34,0)}
 };
 if(active==='Blader'){
  const leftBlade=new THREE.Group(),rightBlade=new THREE.Group();
  const makeBlade=(root,tilt)=>{const h=new THREE.Mesh(new THREE.BoxGeometry(.075,1.08,.07),metal);h.position.y=-.63;h.rotation.z=tilt;h.castShadow=true;h.userData.gearVisual=true;root.add(h);const handle=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.34,8),grip);handle.position.y=-.05;handle.castShadow=true;handle.userData.gearVisual=true;root.add(handle);const cross=new THREE.Mesh(new THREE.BoxGeometry(.25,.06,.08),gold);cross.position.y=-.22;cross.castShadow=true;cross.userData.gearVisual=true;root.add(cross)};
  makeBlade(leftBlade,-.12);makeBlade(rightBlade,.12);
  mountWeapon(leftBlade,'left',{x:0,y:-.02,z:.08},{x:.12,y:0,z:.12});mountWeapon(rightBlade,'right');
 }else if(active==='Force Shielder'){
  mountWeapon(weaponRoot,'right');
  const shieldRoot=new THREE.Group();shieldRoot.userData.gearVisual=true;
  const shield=new THREE.Mesh(new THREE.CylinderGeometry(.42,.34,.12,6),new THREE.MeshStandardMaterial({color:0x607f9c,metalness:.68,roughness:.28}));shield.position.set(-.02,-.55,.04);shield.rotation.z=Math.PI/2;shield.castShadow=true;shield.userData.gearVisual=true;shieldRoot.add(shield);
  const emblem=new THREE.Mesh(new THREE.OctahedronGeometry(.12),gold);emblem.position.set(-.02,-.55,.12);emblem.userData.gearVisual=true;shieldRoot.add(emblem);
  mountWeapon(shieldRoot,'left',{x:0,y:-.02,z:.08},{x:.12,y:0,z:.12});
 }else if(active==='Force Archer'){
  mountWeapon(weaponRoot,'left',{x:0,y:-.02,z:.08},{x:.12,y:0,z:.12});
  const arrowRoot=new THREE.Group();arrowRoot.userData.gearVisual=true;
  const arrow=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.72,6),metal);arrow.position.set(0,-.48,.06);arrow.rotation.z=-.12;arrow.castShadow=true;arrow.userData.gearVisual=true;arrowRoot.add(arrow);
  mountWeapon(arrowRoot,'right');
 }else{mountWeapon(weaponRoot,'right');}
 const amulet=new THREE.Mesh(new THREE.OctahedronGeometry(.15),new THREE.MeshStandardMaterial({color:accessory==='Corrupted Talisman'?0xb15bdf:0x4fd8e8,metalness:.35,emissive:accessory==='Corrupted Talisman'?0x421052:0x12414c,emissiveIntensity:.8}));
 amulet.position.set(0,1.72,.47);amulet.userData.gearVisual=true;player.add(amulet);
}

function buildWorld(){
 if(renderer){renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}
 scene=new THREE.Scene();scene.background=new THREE.Color(0x172b42);scene.fog=new THREE.Fog(0x172b42,42,155);
 camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,220);
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.5:2));renderer.setSize(innerWidth,innerHeight);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setClearColor(0x9eabb6,1);root.replaceChildren(renderer.domElement);
 // v4.8 cinematic lighting and PBR micro-surface response: broad sky fill, warm key and cool bounce.
 scene.add(new THREE.HemisphereLight(0xc8dcf0,0x34302a,1.45));
 scene.add(new THREE.AmbientLight(0xffffff,.22));
 let sun=new THREE.DirectionalLight(0xffe2c2,3.0);sun.position.set(-24,32,18);sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-75;sun.shadow.camera.right=75;sun.shadow.camera.top=75;sun.shadow.camera.bottom=-75;sun.shadow.bias=-0.00018;sun.shadow.normalBias=.025;sun.shadow.radius=3;scene.add(sun);
 let rim=new THREE.DirectionalLight(0x91c9ed,1.05);rim.position.set(18,10,-32);scene.add(rim);
 let fill=new THREE.DirectionalLight(0xffc58d,.38);fill.position.set(8,6,24);scene.add(fill);
 // One continuous terrain surface: sanctuary in the south, frontier forest to the north.
 let floor=new THREE.Mesh(new THREE.PlaneGeometry(190,230,1,1),new THREE.MeshStandardMaterial({color:0x34433f,roughness:.96,metalness:.015}));
 floor.rotation.x=-Math.PI/2;floor.position.set(0,-.08,-25);floor.receiveShadow=true;scene.add(floor);
 // Stone sanctuary road leading directly into the wilderness.
 const roadMat=mat(0x59636a,.94,.06),edgeMat=mat(0x8a877c,.9,.08);
 let road=new THREE.Mesh(new THREE.PlaneGeometry(10,125),roadMat);road.rotation.x=-Math.PI/2;road.position.set(0,.015,-10);scene.add(road);
 for(const x of [-5.25,5.25]){let edge=new THREE.Mesh(new THREE.BoxGeometry(.22,.12,125),edgeMat);edge.position.set(x,.06,-10);scene.add(edge)}
 // Sanctuary buildings clustered around the southern plaza.
 const stone=[0x59636c,0x6b6259,0x4c5d6b,0x776b5b];
 for(let i=0;i<10;i++){
  const side=i%2?1:-1,row=Math.floor(i/2),x=side*(11+(row%2)*3),z=34-row*10;
  const w=7+(i%3),h=7+(i%4)*1.8,d=7+(i%2)*2;
  let b=box(w,h,d,stone[i%stone.length],x,h/2,z);b.castShadow=true;b.receiveShadow=true;
  let roof=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*.72,3.8,4),mat(0x293746,.7,.25));roof.position.set(x,h+1.6,z);roof.rotation.y=Math.PI/4;roof.castShadow=true;scene.add(roof);
  // Recessed-looking windows and warm interior glow.
  for(const sideX of [-1,1])for(let wy=2.5;wy<h-1;wy+=2.6){
   let win=new THREE.Mesh(new THREE.PlaneGeometry(.85,1.15),new THREE.MeshStandardMaterial({color:0x9cc7d5,emissive:0x24495b,emissiveIntensity:.42,roughness:.3}));
   win.position.set(x+sideX*(w/2+.012),wy,z+(i%2?d*.2:-d*.2));win.rotation.y=sideX*Math.PI/2;scene.add(win);
  }
  let door=new THREE.Mesh(new THREE.BoxGeometry(1.25,2.4,.12),mat(0x332b28,.75,.08));door.position.set(x,h>8?1.2:1.15,z+d/2+.08);scene.add(door);
 }
 // Plaza fountain and a luminous sanctuary crystal.
 let fountain=new THREE.Mesh(new THREE.CylinderGeometry(2.5,2.9,.75,32),mat(0x899da6,.3,.45));fountain.position.set(0,.38,16);fountain.castShadow=true;scene.add(fountain);
 let water=new THREE.Mesh(new THREE.CylinderGeometry(2.15,2.15,.12,32),new THREE.MeshStandardMaterial({color:0x236b82,metalness:.48,roughness:.18,emissive:0x0b2637,emissiveIntensity:.35}));water.position.set(0,.82,16);scene.add(water);
 let crystal=new THREE.Mesh(new THREE.OctahedronGeometry(1.35),new THREE.MeshStandardMaterial({color:0x65d9ff,emissive:0x126b94,emissiveIntensity:1.45,metalness:.45,roughness:.18}));crystal.position.set(0,2.5,16);scene.add(crystal);
 let crystalLight=new THREE.PointLight(0x4acbf4,1.2,18);crystalLight.position.set(0,3,16);scene.add(crystalLight);
 // Transition trail from the city gates into the forest.
 let trail=new THREE.Mesh(new THREE.PlaneGeometry(5,90),mat(0x514b3d,.98));trail.rotation.x=-Math.PI/2;trail.position.set(0,.025,-62);scene.add(trail);
 // Dense forest, with layered irregular crowns, branches, roots and rocks.
 let seed=93217;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<105;i++){
  let x=(rand()-.5)*100,z=-25-rand()*105;
  if(Math.abs(x)<5.2)continue;
  const h=3.8+rand()*2.8,r=.55+rand()*.45;
  let trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.34,h,9),mat(0x45382f,.95));trunk.position.set(x,h/2,z);trunk.castShadow=true;scene.add(trunk);
  for(let b=0;b<3;b++){let branch=new THREE.Mesh(new THREE.CylinderGeometry(.055,.11,1.5,6),mat(0x514035));branch.position.set(x+(b-1)*.38,h*.62,z);branch.rotation.z=(b-1)*.48;branch.rotation.x=.25;scene.add(branch)}
  for(let c=0;c<3;c++){let crown=new THREE.Mesh(new THREE.IcosahedronGeometry(r*(1.15+rand()*.45),1),mat([0x294638,0x365542,0x435b43][i%3],.98));crown.scale.set(1.1,.85,1);crown.position.set(x+(rand()-.5)*.8,h*.82+c*.55,z+(rand()-.5)*.7);crown.castShadow=true;scene.add(crown)}
  let rootMesh=new THREE.Mesh(new THREE.CylinderGeometry(.08,.22,1.15,6),mat(0x4b3b30));rootMesh.position.set(x+.38,.18,z);rootMesh.rotation.z=Math.PI/2;scene.add(rootMesh);
 }
 for(let i=0;i<48;i++){let x=(rand()-.5)*92,z=-28-rand()*94;if(Math.abs(x)<5)continue;let rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.35+rand()*.8,1),mat(0x56605c,.95));rock.position.set(x,.25,z);rock.scale.y=.55;rock.castShadow=true;scene.add(rock)}
 // v3.4: original hierarchical humanoid bone rig. Mesh parts are parented to bones;
 // the Skeleton is kept on the character for later GLTF/skinned-mesh migration.
 player=new THREE.Group();
 const female=S.gender==='female';
 const skin=new THREE.MeshPhysicalMaterial({color:female?0xd8b49a:0xc99d82,roughness:.66,roughnessMap:skinRoughnessMap,metalness:0,clearcoat:.12,clearcoatRoughness:.58}),bodyMat=new THREE.MeshStandardMaterial({color:classes[active].color,roughness:.58,roughnessMap:clothRoughnessMap,metalness:.18});
 const classArmorPalette={'Warrior':0x53677b,'Blader':0x3f6264,'Wizard':0x51436f,'Force Archer':0x416c78,'Force Shielder':0x596a7d,'Force Blader':0x67476f};
 const classTrimPalette={'Warrior':0xc4a66e,'Blader':0x70b7ad,'Wizard':0xa68be2,'Force Archer':0x77cbdc,'Force Shielder':0xc4d0d8,'Force Blader':0xc28ae0};
 const classArmor=classArmorPalette[active]||0x53677b, classTrim=classTrimPalette[active]||0xc4a66e;
 const rigRoot=new THREE.Bone();rigRoot.name='Root';rigRoot.position.y=0;player.add(rigRoot);
 const pelvis=new THREE.Bone();pelvis.name='Hips';pelvis.position.y=.82;rigRoot.add(pelvis);
 const spine=new THREE.Bone();spine.name='Spine';spine.position.y=.12;pelvis.add(spine);
 const chestBone=new THREE.Bone();chestBone.name='Chest';chestBone.position.y=.48;spine.add(chestBone);
 const neckBone=new THREE.Bone();neckBone.name='Neck';neckBone.position.y=.42;chestBone.add(neckBone);
 const headBone=new THREE.Bone();headBone.name='Head';headBone.position.y=.16;neckBone.add(headBone);
 function boneMesh(parent,geometry,material,pos,scale){const m=new THREE.Mesh(geometry,material);m.position.set(...pos);if(scale)m.scale.set(...scale);m.castShadow=true;parent.add(m);return m}
 // torso, neck and head follow the central bone chain
 // v3.5: torso is a real weighted SkinnedMesh, deforming across the hips/spine/chest joints.
 // Neck and head skin are included in the weighted limb/head SkinnedMesh below.
 const hairMat=new THREE.MeshPhysicalMaterial({color:female?0x382536:0x252b35,roughness:.42,roughnessMap:clothRoughnessMap,metalness:0,clearcoat:.28,clearcoatRoughness:.34});
 // Human-like skull and face: skin is the base surface; hair is a separate cap/locks.
 boneMesh(headBone,new THREE.SphereGeometry(female?.222:.228,24,18),skin,[0,.245,-.015],[.91,1.12,.94]);
 const hairCap=boneMesh(headBone,new THREE.SphereGeometry(.235,20,14),hairMat,[0,.285,-.045],[1.01,.72,1.02]);
 hairCap.rotation.x=-.12;
 if(female){boneMesh(headBone,new THREE.CapsuleGeometry(.055,.30,5,8),hairMat,[-.19,.03,-.04],[.9,1.12,1]);boneMesh(headBone,new THREE.CapsuleGeometry(.055,.30,5,8),hairMat,[.19,.03,-.04],[.9,1.12,1]);}
 else {boneMesh(headBone,new THREE.CapsuleGeometry(.045,.19,4,8),hairMat,[0,.43,.015],[1,.75,1]);}
 // v3.8: layered eyes with forward-facing irises/pupils. They are children of
 // Head, so they rotate with the skull and always look along the character's facing axis.
 const scleraMat=new THREE.MeshStandardMaterial({color:0xe8e4dc,roughness:.32});
 const irisMat=new THREE.MeshStandardMaterial({color:0x54717b,roughness:.28});
 const pupilMat=new THREE.MeshStandardMaterial({color:0x101820,roughness:.2});
 const eyeHighlightMat=new THREE.MeshBasicMaterial({color:0xffffff});
 for(const side of [-1,1]){
  boneMesh(headBone,new THREE.SphereGeometry(.032,12,10),scleraMat,[side*.078,.135,.188],[1,.72,.52]);
  boneMesh(headBone,new THREE.SphereGeometry(.017,10,8),irisMat,[side*.078,.135,.204],[1,1,.55]);
  boneMesh(headBone,new THREE.SphereGeometry(.009,8,8),pupilMat,[side*.078,.135,.212],[1,1,.5]);
  boneMesh(headBone,new THREE.SphereGeometry(.0035,6,6),eyeHighlightMat,[side*.071,.142,.215]);
  // Subtle brows follow the head and help the face read clearly at game distance.
  boneMesh(headBone,new THREE.CapsuleGeometry(.012,.075,3,6),hairMat,[side*.078,.188,.196],[1,.55,1]);
 }
 // v3.9: add facial landmarks and layered hair while keeping every detail on Head.
 const faceMat=mat(female?0xc99b80:0xc69a7e,.82);
 const lipMat=mat(female?0x8c4e51:0x80534a,.78);
 const earGeo=new THREE.SphereGeometry(.043,10,8);
 for(const side of [-1,1]){
  boneMesh(headBone,earGeo,faceMat,[side*.213,.105,.005],[.48,1.15,.72]);
  boneMesh(headBone,new THREE.SphereGeometry(.018,8,6),lipMat,[side*.214,.105,.025],[.5,1,.6]);
 }
 boneMesh(headBone,new THREE.SphereGeometry(.034,12,10),faceMat,[0,.085,.205],[.72,.95,1.35]);
 boneMesh(headBone,new THREE.CapsuleGeometry(.018,.095,4,8),lipMat,[0,.005,.191],[1,.42,.7]);
 boneMesh(headBone,new THREE.CapsuleGeometry(.009,.055,4,8),faceMat,[0,.065,.222],[1,1.35,.8]);
 // Subtle cheek planes, nose bridge and chin create a more readable human face.
 boneMesh(headBone,new THREE.CapsuleGeometry(.018,.075,4,8),faceMat,[0,.105,.218],[.9,1.25,1.15]);
 for(const side of [-1,1]){
  boneMesh(headBone,new THREE.SphereGeometry(.052,12,9),faceMat,[side*.125,.065,.155],[1.05,.72,.72]);
  boneMesh(headBone,new THREE.SphereGeometry(.025,10,8),lipMat,[side*.012,-.065,.195],[.7,.5,.55]);
 }
 if(!female){
  // Short beard/stubble accent for a more mature warrior silhouette.
  boneMesh(headBone,new THREE.SphereGeometry(.115,14,10),mat(0x343039,.95),[0,-.015,.075],[.9,.48,.85]);
 }else{
  // Layered side locks and a rear hair fall; all rotate with the skull.
  for(const side of [-1,1]) boneMesh(headBone,new THREE.CapsuleGeometry(.045,.22,5,8),hairMat,[side*.19,.005,-.005],[.9,1.15,1]);
  boneMesh(headBone,new THREE.CapsuleGeometry(.07,.28,5,8),hairMat,[0,-.10,-.17],[1,1.15,1]);
 }
 const bones=[rigRoot,pelvis,spine,chestBone,neckBone,headBone],arms=[],legs=[];
 for(const side of [-1,1]){
  const shoulder=new THREE.Bone();shoulder.name=side<0?'LeftShoulder':'RightShoulder';shoulder.position.set(side*(female?.36:.43),.34,0);chestBone.add(shoulder);
  const elbow=new THREE.Bone();elbow.name=side<0?'LeftElbow':'RightElbow';elbow.position.y=-.32;shoulder.add(elbow);
  const wrist=new THREE.Bone();wrist.name=side<0?'LeftWrist':'RightWrist';wrist.position.y=-.30;elbow.add(wrist);
  // Arm skin geometry is generated as a weighted SkinnedMesh after skeleton creation.
  // Layered steel shoulder guards are parented to the shoulder bones.
  const armorMat=mat(classArmor,.32,.78);
  const trimMat=mat(classTrim,.28,.72);
  boneMesh(shoulder,new THREE.SphereGeometry(.19,14,10),armorMat,[side*.015,-.015,0],[1.12,.62,1.18]);
  boneMesh(shoulder,new THREE.SphereGeometry(.195,12,8),trimMat,[side*.015,.015,.012],[1.13,.12,1.2]);
  arms.push({pivot:shoulder,side,elbow,wrist});bones.push(shoulder,elbow,wrist);
  // v4.4: human-readable hands with a palm, four fingers and an opposable thumb.
  // All pieces are children of the wrist bone, so they follow weapon grips and combat poses.
  const handMat=skin;
  boneMesh(wrist,new THREE.BoxGeometry(.145,.19,.105),handMat,[0,-.085,.012],[1,1,.9]);
  const fingerLengths=[.105,.125,.115,.09];
  for(let fi=0;fi<4;fi++){
    const fx=(fi-1.5)*.034, len=fingerLengths[fi];
    const finger=boneMesh(wrist,new THREE.CapsuleGeometry(.018,len*.43,4,7),handMat,[fx,-.205-len*.22,.02],[1,1,1]);
    finger.rotation.z=(fi-1.5)*-.055;
    boneMesh(wrist,new THREE.SphereGeometry(.018,8,6),handMat,[fx,-.205-len*.43,.02],[1,.92,1]);
  }
  const thumb=boneMesh(wrist,new THREE.CapsuleGeometry(.022,.105,4,7),handMat,[side*.092,-.13,.035],[1,1,1]);
  thumb.rotation.z=side<0?-.72:.72;
  // Small wrist cuff and forearm bracer add a more complete human/armour silhouette.
  boneMesh(wrist,new THREE.TorusGeometry(.071,.018,7,14),mat(0xb9a16e,.32,.7),[0,-.012,0]);
  boneMesh(elbow,new THREE.CapsuleGeometry(.112,.25,5,10),armorMat,[0,-.16,0],[1,.95,1]);
  const thigh=new THREE.Bone();thigh.name=side<0?'LeftThigh':'RightThigh';thigh.position.set(side*.17,-.05,0);pelvis.add(thigh);
  const knee=new THREE.Bone();knee.name=side<0?'LeftKnee':'RightKnee';knee.position.y=-.34;thigh.add(knee);
  const ankle=new THREE.Bone();ankle.name=side<0?'LeftAnkle':'RightAnkle';ankle.position.y=-.32;knee.add(ankle);
  // Leg skin geometry is generated as a weighted SkinnedMesh after skeleton creation.
  legs.push({pivot:thigh,side,knee,ankle});bones.push(thigh,knee,ankle);
 }
 // v4.4: layered chest armour and waist belt are attached to their owning bones.
 // These details remain aligned during torso twist and hip movement.
 const chestArmorMat=mat(classArmor,.28,.82), chestTrimMat=mat(classTrim,.3,.72);
 const chestPlate=boneMesh(chestBone,new THREE.SphereGeometry(.31,20,14),chestArmorMat,[0,-.005,.045],[1.12,1.12,.55]);
 chestPlate.name='Warrior_Chest_Plate';
 for(const side of [-1,1]){
   const trim=boneMesh(chestBone,new THREE.CapsuleGeometry(.025,.38,4,8),chestTrimMat,[side*.245,-.015,.19],[1,.9,1]);
   trim.rotation.z=side*.16;
 }
 boneMesh(pelvis,new THREE.TorusGeometry(.245,.035,8,20),chestTrimMat,[0,-.015,.015],[1,.72,1]);
 // Layered waist plates and abdominal seams make the torso read as fitted armour rather than a plain capsule.
 for(const side of [-1,1]){
  const waist=boneMesh(pelvis,new THREE.SphereGeometry(.16,14,10),chestArmorMat,[side*.17,-.10,.045],[.82,.48,.42]);
  waist.rotation.z=side*.18;
  const abdominal=boneMesh(spine,new THREE.CapsuleGeometry(.018,.24,4,8),chestTrimMat,[side*.095,-.12,.17],[1,.85,.7]);
  abdominal.rotation.z=side*.12;
 }
 const skeleton=new THREE.Skeleton(bones);skeleton.calculateInverses();
 // Build a continuous torso surface and assign blended vertex weights to Hips, Spine and Chest.
 const torsoGeo=new THREE.CapsuleGeometry(female?.285:.32,female?.72:.82,12,24);
 torsoGeo.scale(female?.92:1,1,1);torsoGeo.translate(0,1.34,0);
 const pos=torsoGeo.getAttribute('position'),skinIndices=[],skinWeights=[];
 const hipsIdx=bones.indexOf(pelvis),spineIdx=bones.indexOf(spine),chestIdx=bones.indexOf(chestBone);
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i);let h=0,sp=0,ch=0;
  if(y<1.05){h=.78;sp=.22}
  else if(y<1.34){const t=(y-1.05)/.29;h=.78*(1-t);sp=.22+.58*t;ch=.20*t}
  else if(y<1.62){const t=(y-1.34)/.28;sp=.80*(1-t);ch=.20+.80*t}
  else{ch=1}
  const sum=h+sp+ch;skinIndices.push(hipsIdx,spineIdx,chestIdx,0);skinWeights.push(h/sum,sp/sum,ch/sum,0);
 }
 torsoGeo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndices,4));
 torsoGeo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skinWeights,4));
 const torso=new THREE.SkinnedMesh(torsoGeo,bodyMat);torso.name='Warrior_Weighted_Torso';torso.castShadow=true;torso.receiveShadow=true;player.add(torso);torso.bind(skeleton);
 // v3.6: add a second continuous skinned surface for the neck, head, arms and legs.
 // Each vertex is weighted to the bone that owns that anatomical segment; joints
 // remain hierarchical and the meshes deform through the same Skeleton as the torso.
 player.updateMatrixWorld(true);
 const limbParts=[];
 function addSkinPart(bone,geometry,offset=[0,0,0]){
   const g=geometry.clone();
   const local=new THREE.Matrix4().makeTranslation(offset[0],offset[1],offset[2]);
   g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(bone.matrixWorld,local));
   limbParts.push({bone,g});
 }
 addSkinPart(neckBone,new THREE.CylinderGeometry(.085,.11,.2,14),[0,.02,0]);
 addSkinPart(headBone,new THREE.SphereGeometry(female?.215:.225,24,18),[0,.12,0]);
 for(const a of arms){
   addSkinPart(a.pivot,new THREE.CapsuleGeometry(.105,.32,5,10),[0,-.17,0]);
   addSkinPart(a.elbow,new THREE.CapsuleGeometry(.085,.27,5,10),[0,-.14,0]);
   addSkinPart(a.wrist,new THREE.SphereGeometry(.09,10,8),[0,0,0]);
 }
 for(const l of legs){
   addSkinPart(l.pivot,new THREE.CapsuleGeometry(.13,.32,5,10),[0,-.17,0]);
   addSkinPart(l.knee,new THREE.CapsuleGeometry(.105,.28,5,10),[0,-.15,0]);
   addSkinPart(l.ankle,new THREE.BoxGeometry(.27,.2,.42),[0,-.05,.08]);
 }
 const allPos=[],allNorm=[],allIndex=[],allWeights=[],allFaces=[];let vertexOffset=0;
 for(const part of limbParts){
   const g=part.g,pa=g.getAttribute('position'),na=g.getAttribute('normal'),idx=g.index?g.index.array:null,boneIndex=bones.indexOf(part.bone);
   for(let i=0;i<pa.count;i++){
     allPos.push(pa.getX(i),pa.getY(i),pa.getZ(i));allNorm.push(na.getX(i),na.getY(i),na.getZ(i));
     allIndex.push(boneIndex,0,0,0);allWeights.push(1,0,0,0);
   }
   if(idx){for(let i=0;i<idx.length;i++)allFaces.push(idx[i]+vertexOffset)}else{for(let i=0;i<pa.count;i+=3)allFaces.push(i+vertexOffset,i+1+vertexOffset,i+2+vertexOffset)}
   vertexOffset+=pa.count;
 }
 const limbGeo=new THREE.BufferGeometry();
 limbGeo.setAttribute('position',new THREE.Float32BufferAttribute(allPos,3));
 limbGeo.setAttribute('normal',new THREE.Float32BufferAttribute(allNorm,3));
 limbGeo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(allIndex,4));
 limbGeo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(allWeights,4));limbGeo.setIndex(allFaces);
 const limbSkin=new THREE.SkinnedMesh(limbGeo,skin);limbSkin.name='Warrior_Weighted_Limbs_Head';limbSkin.castShadow=true;limbSkin.receiveShadow=true;player.add(limbSkin);limbSkin.bind(skeleton);
 player.userData.skeleton=skeleton;player.userData.skinnedMeshes=[torso,limbSkin];player.userData.bones=Object.fromEntries(bones.map(b=>[b.name,b]));
 player.userData.limbRig={arms,legs,body:spine};player.userData.combatAnim={type:'',until:0,hitUntil:0};
 scene.add(player);applyGearVisuals();
 player.position.set(0,0,5);
 zone='city';S.zone='city';
 enemies.forEach(m=>scene.remove(m));dyingEnemies.forEach(m=>scene.remove(m));projectiles.forEach(m=>scene.remove(m));projectiles=[];dyingEnemies=[];enemies=[];enemy=null;
 $('target').style.display='none';$('zone').textContent='THE LAST SANCTUARY';
}

function spawnOne(x,z,index=0){
 let mob=new THREE.Group();
 let body=new THREE.Mesh(new THREE.IcosahedronGeometry(.72,2),mat(index%2?0x526d49:0x394f4c,.72,.12));
 body.scale.set(1.05,.82,1.28);body.position.y=.95;body.castShadow=true;mob.add(body);
 let eyes=new THREE.Mesh(new THREE.BoxGeometry(.55,.12,.1),mat(0xff4938));
 eyes.position.set(0,1.32,.68);mob.add(eyes);
 let hp=90+(S.level-1)*8;
 mob.userData={hp,maxHp:hp,hitAt:0,kind:index%2?'Forest Stalker':'Corrupted Beast',phase:Math.random()*Math.PI*2,baseY:0,body,dead:false};
 mob.position.set(x,0,z);scene.add(mob);enemies.push(mob);return mob;
}
function spawnWave(count=5){
 enemies.forEach(m=>scene.remove(m));enemies=[];
 const spots=[[-5,-34],[0,-39],[5,-34],[-7,-45],[7,-45],[0,-51],[10,-58],[-10,-58]];
 for(let i=0;i<count;i++){let [x,z]=spots[i%spots.length];spawnOne(x,z,i)}
 selectNearestEnemy();
}
function selectNearestEnemy(){
 if(!enemies.length){enemy=null;$('target').style.display='none';return}
 enemy=enemies.reduce((a,b)=>a.position.distanceTo(player.position)<b.position.distanceTo(player.position)?a:b);
 enemyHP=enemy.userData.hp;targetEnemy=enemy;
 $('target').style.display='block';$('targetname').textContent=enemy.userData.kind;
 $('targetbar').style.width=Math.max(0,enemyHP/enemy.userData.maxHp*100)+'%';
}
function addXP(amount){
 S.xp=(S.xp||0)+amount;
 if(S.deathPenalty&&amount>0){
  const recovery=Math.max(1,Math.floor(amount/10));
  S.hpPenalty=Math.max(0,(S.hpPenalty||0)-recovery);
  S.hp=Math.min(maxHP(),Math.max(0,S.hp)+recovery);
  if(S.hpPenalty<=0){S.hpPenalty=0;S.deathPenalty=false;toast('Наказанието за HP е премахнато!')}
  else toast('Възстановени HP: '+recovery+' · Оставащо наказание: -'+Math.ceil(S.hpPenalty));
 }
 while(S.xp>=S.level*100){S.xp-=S.level*100;S.level++;S.hp=maxHP();S.mp=classes[active].mp;S.sp=100;toast('LEVEL UP! Ниво '+S.level+' · HP/MP/SP възстановени')}
}
function registerQuestKill(kind){if(!S.activeQuestId)return;let q=QUESTS.find(x=>x.id===S.activeQuestId);if(!q)return;let st=S.questState[q.id];if(!st||st.completed||st.claimed)return;if(q.kind==='any'||q.kind===kind){st.progress=Math.min(q.target,(st.progress||0)+1);if(st.progress>=q.target){st.completed=true;toast('Задачата е завършена: '+q.name)}}if(q.id==='first_hunt')S.questKills=st.progress}
function launchClassProjectile(target,skill=false){
 if(!player||!target)return;
 const ranged=['Wizard','Force Archer','Force Blader'].includes(active);
 if(!ranged)return;
 const colors={'Wizard':0x63caff,'Force Archer':0x8ce8ff,'Force Blader':0xb16cff};
 const color=colors[active]||0x75dfff;
 const material=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.35,metalness:.18,roughness:.22});
 const geo=active==='Force Archer'?new THREE.ConeGeometry(.075,.48,8):new THREE.SphereGeometry(skill?.17:.115,12,10);
 const shot=new THREE.Mesh(geo,material);shot.castShadow=true;
 const start=player.position.clone().add(new THREE.Vector3(0,1.35,.0));
 const end=target.position.clone().add(new THREE.Vector3(0,.95,0));
 shot.position.copy(start);shot.lookAt(end);shot.userData={start,end,elapsed:0,duration:Math.max(.16,start.distanceTo(end)/13),spin:active==='Force Blader'?8:0};
 scene.add(shot);projectiles.push(shot);
 const glow=new THREE.PointLight(color,1.1,3);shot.add(glow);
}
function attack(skill=false){
 if(zone!=='frontier'){toast('Отиди в Corrupted Frontier.');return}
 if(!enemies.length){spawnWave(5);toast('Нова група чудовища!');return}
 selectNearestEnemy();
 let d=player.position.distanceTo(enemy.position);
 const ranged=['Wizard','Force Archer','Force Blader'].includes(active);
 if(d>3.6){toast('Приближи се до '+enemy.userData.kind+' · '+d.toFixed(1)+' m');return}
 let now=performance.now();if(now-lastAttack<(skill?900:380))return;lastAttack=now;
 if(skill&&S.mp<15){toast('Недостатъчно MP');return}
 if(player&&player.userData.combatAnim){player.userData.combatAnim.type=skill?'skill':'attack';player.userData.combatAnim.until=now+(skill?720:460)}
 if(ranged)launchClassProjectile(enemy,skill);
 let dmg=(skill?48:26)+characterStats().atk+(S.battle?8:0);
 if(skill)S.mp-=15;
 enemy.userData.hp-=dmg;enemyHP=enemy.userData.hp;enemy.userData.hitUntil=now+240;enemy.userData.hitScale=1.22;S.sp=Math.min(100,(S.sp||0)+(skill?10:6));
 enemy.scale.setScalar(1.13);
 $('targetbar').style.width=Math.max(0,enemyHP/enemy.userData.maxHp*100)+'%';
 if(enemy.userData.hp<=0){
  let defeated=enemy,defeatedKind=defeated.userData.kind;defeated.userData.dead=true;defeated.userData.deathAt=performance.now();dyingEnemies.push(defeated);enemies=enemies.filter(m=>m!==defeated);
  S.kills=(S.kills||0)+1;S.sp=Math.min(100,(S.sp||0)+18);registerQuestKill(defeatedKind);
  dropLoot();S.lev+=25;addXP(35);toast('Победа! +25 LEV · +35 EXP');
  if(enemies.length){selectNearestEnemy()}else{enemy=null;$('target').style.display='none';toast('Групата е победена! Следва нова вълна.')}
  save(false);
 }else toast(skill?classes[active].skill+' · -'+dmg+' HP':'Удар · -'+dmg+' HP');
 updateHud();if(skill)save(false);
}
$('attack').onclick=()=>attack(false);$('skill').onclick=()=>attack(true);$('battle').onclick=()=>{
 if(S.battle){S.battle=false;S.battleUntil=0;updateHud();save(false);toast('Battle Mode OFF');return}
 if((S.sp||0)<100){toast('Нужни са 100 SP за Battle Mode · '+Math.floor(S.sp||0)+'/100');return}
 S.sp=0;S.battle=true;S.battleUntil=Date.now()+30000;updateHud();save(false);toast('BATTLE MODE ACTIVATED · 30 сек.')
};$('potion').onclick=()=>{if((S.potions??3)>0&&S.hp<classes[active].hp){S.potions--;S.hp=Math.min(classes[active].hp,S.hp+45);updateHud();save();toast('HP възстановено')}else toast('Няма нужда от отвара')};
$('world').onclick=()=>{
 if(zone==='city'){player.position.set(0,0,-34);zone='frontier';if(!enemies.length)spawnWave(5);toast('Пътуване до Corrupted Frontier')}
 else{player.position.set(0,0,5);zone='city';enemies.forEach(m=>scene.remove(m));dyingEnemies.forEach(m=>scene.remove(m));projectiles.forEach(m=>scene.remove(m));projectiles=[];dyingEnemies=[];enemies=[];enemy=null;$('target').style.display='none';toast('Връщане в The Last Sanctuary')}
 S.zone=zone;$('zone').textContent=zone==='city'?'THE LAST SANCTUARY':'CORRUPTED FRONTIER';save(false)
};
function openModal(title,body){$('modalTitle').textContent=title;$('modalBody').innerHTML=body;$('modal').style.display='block';$('modalClose').style.display=S.pendingDeath?'none':'';$('modal').dataset.locked=S.pendingDeath?'true':'false'}
function closeModal(){if(S.pendingDeath)return false;$('modal').style.display='none';return true}
$('modalClose').onclick=()=>{if(!S.pendingDeath)closeModal()};
// A death decision is mandatory: prevent Escape/backdrop or other close attempts.
document.addEventListener('keydown',e=>{if(S.pendingDeath&&(e.key==='Escape'||e.key==='Backspace')){e.preventDefault();e.stopPropagation()}},true);
$('modal').addEventListener('click',e=>{if(S.pendingDeath&&e.target===$('modal')){e.preventDefault();e.stopPropagation()}});
$('class').onclick=()=>{let body=`<div class="entry"><b>ВЪНШЕН ВИД</b><p>Избери мъжки или женски персонаж. Настройката се запазва за всеки клас.</p><button data-gender="male">${S.gender==='male'?'✓ ':''}МЪЖКИ</button><button data-gender="female">${S.gender==='female'?'✓ ':''}ЖЕНСКИ</button></div>`+Object.keys(classes).map(n=>`<div class="entry"><b>${n}</b> · ${roster[n]?'Запазен герой · Lv.'+roster[n].level:'Нов герой'}<br><button data-pickclass="${n}">${n===active?'ИЗБРАН':roster[n]?'ПРОДЪЛЖИ':'СЪЗДАЙ'}</button></div>`).join('');openModal('ИЗБОР НА ГЕРОЙ',body)};
function questStatus(q){let st=S.questState[q.id];if(st.claimed)return 'Наградата е получена';if(st.completed)return 'Завършена · чака награда';if(st.accepted)return 'Активна';return 'Налична'}
function renderQuestLog(){
 let cards=QUESTS.map(q=>{let st=S.questState[q.id],progress=Math.min(q.target,st.progress||0),pct=Math.round(progress/q.target*100);
 let action=st.claimed?'':st.completed?`<button data-claimquest="${q.id}">ПОЛУЧИ НАГРАДА</button>`:st.accepted?`<button disabled>АКТИВНА ЗАДАЧА</button><button data-abandonquest="${q.id}">ОТКАЖИ СЕ</button>`:S.activeQuestId?'<button disabled>ПЪРВО ЗАВЪРШИ АКТИВНАТА</button>':`<button data-acceptquest="${q.id}">ПРИЕМИ ЗАДАЧАТА</button>`;
 return `<div class="entry"><b>${q.name}</b><p>${q.desc}</p><p>Статус: ${questStatus(q)}</p><p>Прогрес: ${progress}/${q.target}</p><div class="bar" style="width:100%;height:8px"><div class="fill" style="width:${pct}%;background:#61b8d5"></div></div><p>Награда: ${q.rewardLev} LEV · ${q.rewardXP} EXP</p>${action}</div>`;
 }).join('');
 openModal('QUEST LOG · ИЗБЕРИ ЗАДАЧА',cards);
}
$('quest').onclick=renderQuestLog;
$('inventory').onclick=()=>{
 let eq=S.equipment||{};
 let slots=['weapon','armor','accessory'].map(slot=>`<div class="entry"><b>${slot.toUpperCase()}</b>: ${eq[slot]||'Empty'}</div>`).join('');
 let items=(S.inventory||[]).map(it=>{
  let n=itemName(it),slot=ITEM_DB[n]?.slot||'weapon',worn=S.equippedIds?.[slot]===it.id;
  let sell=itemSellPrice(n);
  return `<div class="entry">${itemLabel(n)}<br><small>Цена: ${ITEM_DB[n]?.price||20} LEV · Продажба: ${sell} LEV</small><br>${worn?'<span class="worn-tag">✓ ОБЛЕЧЕН ЕКЗЕМПЛЯР</span>':`<button data-equip="${it.id}">EQUIP</button>`} ${worn?'':`<button data-sell="${it.id}">ПРОДАЙ · ${sell} LEV</button>`}</div>`
 }).join('');
 openModal('EQUIPMENT & INVENTORY',`<h3>Equipped</h3>${slots}<h3>Backpack (${(S.inventory||[]).length})</h3>${items||'Няма предмети.'}`)
};
$('character').onclick=()=>{let c=characterStats(),g=gearStats();openModal('CHARACTER STATUS',`<div class="statgrid"><div class="stat">CLASS<br><b>${active}</b></div><div class="stat">LEVEL<br><b>${S.level}</b></div><div class="stat">HP<br><b>${Math.ceil(S.hp)} / ${c.hp}</b></div><div class="stat">MP<br><b>${Math.ceil(S.mp)} / ${c.mp}</b></div><div class="stat">ATTACK<br><b>${c.atk}</b> <small>(gear +${g.atk})</small></div><div class="stat">DEFENSE<br><b>${c.def}</b> <small>(gear +${g.def})</small></div><div class="stat">EXP<br><b>${S.xp}/${S.level*100}</b></div><div class="stat">LEV<br><b>${S.lev}</b></div></div><h3>Equipped</h3><p>Weapon: ${S.equipment?.weapon||'—'}</p><p>Armor: ${S.equipment?.armor||'—'}</p><p>Accessory: ${S.equipment?.accessory||'—'}</p>`)}
$('shop').onclick=()=>openModal('MERCHANT',`<div class="entry">Health Potion · 40 LEV <button id="buyPotion">КУПИ</button></div><div class="entry">Iron Sword · 180 LEV <button id="buySword">КУПИ</button></div><div class="entry">Guard Armor · 160 LEV <button id="buyArmor">КУПИ</button></div>`);
$('modalBody').addEventListener('click',e=>{
 if(e.target.dataset.gender){S.gender=e.target.dataset.gender;roster[active]=S;buildWorld();save(false);$('class').click();toast(S.gender==='female'?'Избран женски персонаж':'Избран мъжки персонаж')}
 if(e.target.dataset.deathchoice){
  const choice=e.target.dataset.deathchoice;
  S.pendingDeath=false;
  if(choice==='city'){
   S.deathPenalty=false;S.hpPenalty=0;S.hp=characterStats().hp;S.mp=classes[active].mp;
   zone='city';S.zone='city';player.position.set(0,0,5);buildWorld();updateHud();save(false);
   toast('Върна се в града с пълни HP и MP.');
  }else if(choice==='stay'){
   S.deathPenalty=true;S.hpPenalty=Math.max(1,Math.ceil(characterStats().hp*.2));S.hp=maxHP();
   updateHud();save(false);
   toast('Остана на място с отрицателни HP. Печели EXP, за да се възстановиш.');
  }
  closeModal();
 }
 if(e.target.dataset.pickclass){let n=e.target.dataset.pickclass;if(n!==active){roster[active]=S;let existed=!!roster[n];active=n;S=roster[n]?{...fresh(n),...roster[n]}:fresh(n);zone=S.zone||'city';buildWorld();updateHud();save(false);toast(existed?'Героят е зареден':'Нов герой: '+n)}closeModal()}
 if(e.target.dataset.acceptquest){let q=QUESTS.find(x=>x.id===e.target.dataset.acceptquest),st=S.questState[q.id];if(!S.activeQuestId&&!st.accepted&&!st.claimed){st.accepted=true;S.activeQuestId=q.id;if(q.id==='first_hunt'){S.questAccepted=true;S.questKills=st.progress}save(false);toast('Приета задача: '+q.name);renderQuestLog()}}
 if(e.target.dataset.claimquest){let q=QUESTS.find(x=>x.id===e.target.dataset.claimquest),st=q&&S.questState[q.id];if(q&&st&&st.completed&&!st.claimed){st.claimed=true;st.accepted=false;if(S.activeQuestId===q.id)S.activeQuestId=null;S.lev+=q.rewardLev;addXP(q.rewardXP);if(q.id==='first_hunt')S.questClaimed=true;updateHud();save(false);toast('Награда: '+q.rewardLev+' LEV · '+q.rewardXP+' EXP');renderQuestLog()}}
 if(e.target.dataset.abandonquest){
  let q=QUESTS.find(x=>x.id===e.target.dataset.abandonquest);
  if(q){openModal('ОТКАЗ ОТ ЗАДАЧА',`<p>Сигурен ли си, че искаш да се откажеш от <b>${q.name}</b>?</p><p>Текущият прогрес (${S.questState[q.id].progress||0}/${q.target}) ще бъде загубен.</p><button data-confirmabandon="${q.id}">ДА, ОТКАЖИ СЕ</button><button id="backToQuests">НАЗАД</button>`)}
 }
 if(e.target.id==='backToQuests')renderQuestLog();
 if(e.target.dataset.confirmabandon){
  let q=QUESTS.find(x=>x.id===e.target.dataset.confirmabandon),st=q&&S.questState[q.id];
  if(q&&st&&st.accepted&&!st.claimed){st.accepted=false;st.progress=0;st.completed=false;if(S.activeQuestId===q.id)S.activeQuestId=null;if(q.id==='first_hunt'){S.questAccepted=false;S.questKills=0}save(false);toast('Отказа се от задачата: '+q.name);renderQuestLog()}
 }
 if(e.target.dataset.sell){
  let idx=(S.inventory||[]).findIndex(x=>x.id===e.target.dataset.sell);
  if(idx>=0){
   let it=S.inventory[idx],n=itemName(it),isEquipped=Object.values(S.equippedIds||{}).includes(it.id);
   if(isEquipped){toast('Не можеш да продадеш облечения екземпляр.')}
   else{let value=itemSellPrice(n);S.inventory.splice(idx,1);updateHud();S.lev+=value;save(false);toast('Продадено: '+n+' · +'+value+' LEV');$('inventory').click()}
  }
 }
 if(e.target.id==='buyPotion'){if(S.lev>=40){S.lev-=40;S.potions=(S.potions||0)+1;updateHud();save()}else toast('Недостатъчно LEV')}
 if(e.target.dataset.equip){
  let it=(S.inventory||[]).find(x=>x.id===e.target.dataset.equip),n=it&&itemName(it),v=ITEM_DB[n]||{slot:n.toLowerCase().includes('armor')?'armor':'weapon'};
  if(it){S.equipment=S.equipment||{};S.equippedIds=S.equippedIds||{};S.equipment[v.slot]=n;S.equippedIds[v.slot]=it.id;applyGearVisuals();save(false);updateHud();$('inventory').click();toast('Екипирано: '+n)}
 }
 if(e.target.id==='buySword'||e.target.id==='buyArmor'){let price=e.target.id==='buySword'?180:160;if(S.lev>=price){let item=e.target.id==='buySword'?'Iron Sword':'Guard Armor';S.lev-=price;S.inventory=S.inventory||[];let bought=makeItem(item);S.inventory.push(bought);S.equipment=S.equipment||{};S.equippedIds=S.equippedIds||{};let slot=e.target.id==='buySword'?'weapon':'armor';S.equipment[slot]=item;S.equippedIds[slot]=bought.id;applyGearVisuals();updateHud();save(false);toast('Купен и екипиран: '+item)}else toast('Недостатъчно LEV')}
});
$('save').onclick=save;
const stick=$('stick'),nub=$('nub');let stickId=null;
function stickMove(e){let r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.hypot(dx,dy)||1,m=40;if(l>m){dx=dx/l*m;dy=dy/l*m}joy={x:dx/m,y:-dy/m};nub.style.transform=`translate(${dx}px,${dy}px)`}
stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e)});stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)stickMove(e)});function stopStick(e){if(e.pointerId===stickId){stickId=null;joy={x:0,y:0};nub.style.transform='translate(0,0)'}}stick.addEventListener('pointerup',stopStick);stick.addEventListener('pointercancel',stopStick);
rendererDomSetup();
function rendererDomSetup(){
 let el=root,activePointers=new Map(),lastPinch=null;
 const clampZoom=()=>{camDist=Math.max(3.5,Math.min(14,camDist))};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 el.addEventListener('pointerdown',e=>{
  if(e.target.tagName!=='CANVAS'||e.clientX<=130)return;
  activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  try{el.setPointerCapture(e.pointerId)}catch(_){}
  if(activePointers.size===1){drag={x:e.clientX,y:e.clientY};lastPinch=null}
  else if(activePointers.size===2){
   const pts=[...activePointers.values()];lastPinch=distance(pts[0],pts[1]);drag=null;
  }
 });
 el.addEventListener('pointermove',e=>{
  if(!activePointers.has(e.pointerId))return;
  activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(activePointers.size>=2){
   const pts=[...activePointers.values()].slice(0,2),d=distance(pts[0],pts[1]);
   if(lastPinch!==null&&lastPinch>0){camDist*=lastPinch/d;clampZoom()}
   lastPinch=d;drag=null;
  }else if(drag){
   yaw-=(e.clientX-drag.x)*.006;
   // Vertical one-finger drag remains a convenient zoom gesture.
   camDist+=(e.clientY-drag.y)*.012;clampZoom();
   drag={x:e.clientX,y:e.clientY};
  }
 });
 const release=e=>{
  activePointers.delete(e.pointerId);
  if(activePointers.size===1){const pt=[...activePointers.values()][0];drag={x:pt.x,y:pt.y};lastPinch=null}
  else if(activePointers.size===0){drag=null;lastPinch=null}
 };
 el.addEventListener('pointerup',release);
 el.addEventListener('pointercancel',release);
 el.addEventListener('wheel',e=>{e.preventDefault();camDist+=e.deltaY*.008;clampZoom()},{passive:false});
}

let hudTick=0,saveTick=0;
function loop(){requestAnimationFrame(loop);let dt=Math.min(clock.getDelta(),.04);
 if(player){
  // Passive MP regeneration: 1.5 MP per second. Level-up still restores the full MP bar.
  if(S.mp<classes[active].mp){S.mp=Math.min(classes[active].mp,S.mp+1.5*dt);hudTick+=dt;if(hudTick>=.25){hudTick=0;updateHud()}}
  saveTick+=dt;if(saveTick>=10){saveTick=0;save(false)}
  if(S.battle&&S.battleUntil&&Date.now()>=S.battleUntil){S.battle=false;S.battleUntil=0;updateHud();save(false);toast('Battle Mode ended')}
let mx=joy.x,my=joy.y;let movingNow=false;let animTime=clock.elapsedTime;
 if(keys.KeyA||keys.ArrowLeft)mx-=1;if(keys.KeyD||keys.ArrowRight)mx+=1;
 if(keys.KeyW||keys.ArrowUp)my+=1;if(keys.KeyS||keys.ArrowDown)my-=1;
 const moveLen=Math.hypot(mx,my);if(moveLen>1){mx/=moveLen;my/=moveLen}
 if(moveLen>.01){
  movingNow=true;
  let speed=(S.battle?5.2:3.6)*(sprinting||keys.ShiftLeft||keys.ShiftRight?1.55:1);
  let forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(-forward.z,0,forward.x);
  player.position.addScaledVector(right,mx*speed*dt);player.position.addScaledVector(forward,my*speed*dt);
  const moveDir=new THREE.Vector3().addScaledVector(right,mx).addScaledVector(forward,my);
  // Face the actual movement vector. The previous expression inverted the Z-facing direction,
  // making the character walk forward while looking backward.
  player.rotation.y=Math.atan2(moveDir.x,moveDir.z);
  // Head and eyes inherit the same world-facing rotation from the character root.
 }
 const rig=player.userData.limbRig;
 if(rig){const gait=movingNow?Math.sin(animTime*(sprinting||keys.ShiftLeft||keys.ShiftRight?13:9))*.62:Math.sin(animTime*2.2)*.035;
  rig.legs.forEach(({pivot,side})=>{pivot.rotation.x=gait*side});
  rig.arms.forEach(({pivot,side})=>{pivot.rotation.x=-gait*side*.72;pivot.rotation.z=side*.10+(movingNow?0:Math.sin(animTime*1.8)*.015)});
  const combat=player.userData.combatAnim,now=performance.now();
  if(combat&&combat.until>now){const progress=1-(combat.until-now)/(combat.type==='skill'?720:460);const swing=Math.sin(Math.min(1,progress)*Math.PI);if(combat.type==='skill'){rig.arms.forEach(({pivot,side,elbow,wrist})=>{pivot.rotation.x-=swing*1.65;pivot.rotation.z+=side*swing*.38;elbow.rotation.x-=swing*.55;wrist.rotation.x+=swing*.22});rig.body.rotation.y=Math.sin(progress*Math.PI)*.22}else{const arm=rig.arms[1];if(arm){arm.pivot.rotation.x-=swing*2.15;arm.pivot.rotation.z+=swing*.28;arm.elbow.rotation.x-=swing*.72;arm.wrist.rotation.x+=swing*.30;}}}
  else {if(rig.body)rig.body.rotation.y*=.82;rig.arms.forEach(({elbow,wrist})=>{elbow.rotation.x*=.72;wrist.rotation.x*=.72;});}
 }
 player.position.x=Math.max(-82,Math.min(82,player.position.x));player.position.z=Math.max(-128,Math.min(48,player.position.z));
 const nextZone=player.position.z < -24?'frontier':'city';
 if(nextZone!==zone){
  zone=nextZone;S.zone=zone;$('zone').textContent=zone==='city'?'THE LAST SANCTUARY':'CORRUPTED FRONTIER';
  if(zone==='frontier'){spawnWave(5);toast('Навлезе в Corrupted Frontier')}
  else{enemies.forEach(m=>scene.remove(m));dyingEnemies.forEach(m=>scene.remove(m));projectiles.forEach(m=>scene.remove(m));projectiles=[];dyingEnemies=[];enemies=[];enemy=null;$('target').style.display='none';toast('Пристигна в The Last Sanctuary')}
  save(false);
 }
 // Brief enemy hit reaction and readable death fall; defeated enemies cannot attack.
 const frameNow=performance.now();
 for(let i=projectiles.length-1;i>=0;i--){const p=projectiles[i],u=p.userData;u.elapsed+=dt;const t=Math.min(1,u.elapsed/u.duration);p.position.lerpVectors(u.start,u.end,t);p.rotation.z+=dt*u.spin;if(t>=1){scene.remove(p);p.geometry.dispose();p.material.dispose();projectiles.splice(i,1)}}
 for(let i=dyingEnemies.length-1;i>=0;i--){const mob=dyingEnemies[i],t=Math.min(1,(frameNow-mob.userData.deathAt)/620);mob.rotation.x=-t*1.25;mob.position.y=-t*.55;mob.scale.setScalar(Math.max(.02,1-t));if(t>=1){scene.remove(mob);dyingEnemies.splice(i,1)}}
 for(const mob of enemies){if(mob.userData.hitUntil>frameNow){const pulse=1+Math.sin((mob.userData.hitUntil-frameNow)/240*Math.PI)*.2;mob.scale.setScalar(pulse)}else mob.scale.setScalar(1)}
 let offset=new THREE.Vector3(Math.sin(yaw)*camDist,3.2,Math.cos(yaw)*camDist);let desired=player.position.clone().add(offset);camera.position.lerp(desired,.09);camera.lookAt(player.position.x,1.25,player.position.z);
 if(zone==='frontier'&&enemies.length){
 for(const mob of enemies){mob.position.z=Math.min(-27,mob.position.z);mob.userData.phase+=dt*3.2;mob.position.y=Math.sin(mob.userData.phase)*.055;mob.rotation.y=Math.sin(mob.userData.phase*.45)*.08;let d=mob.position.distanceTo(player.position);
  if(d>1.8){let v=player.position.clone().sub(mob.position).normalize();mob.position.addScaledVector(v,dt*.48);mob.position.z=Math.min(-27,mob.position.z)}
  else if(!S.pendingDeath&&performance.now()-mob.userData.hitAt>1900){
  mob.userData.hitAt=performance.now();
  const damage=Math.max(2,8-characterStats().def);
  S.hp-=damage;
  if(S.hp<=0){
   S.pendingDeath=true;save(false);
   openModal('ПОБЕДЕН СИ',`<p>Героят ти падна в битка. Избери как да продължиш:</p>
   <div class="entry"><b>ВРЪЩАНЕ В ГРАДА</b><p>Ще се върнеш в The Last Sanctuary с пълни HP и MP.</p><button data-deathchoice="city">ВЪРНИ МЕ В ГРАДА</button></div>
   <div class="entry"><b>ОСТАНИ НА МЯСТО</b><p>Ще останеш на място с пълна кръв спрямо намаления максимум: например 80/80 (-20), ако нормалният максимум е 100. Всеки 10 EXP възстановява 1 точка от максималните и текущите HP. Чудовищата продължават да те атакуват; при 0 HP отново ще избираш как да продължиш.</p><button data-deathchoice="stay">ОСТАНИ И ПРОДЪЛЖИ</button></div>`);
  }
  updateHud();save(false)
 }
 }
 selectNearestEnemy();
}else if(zone==='frontier'&&!enemies.length&&performance.now()-lastEnemyHit>3500){lastEnemyHit=performance.now();spawnWave(5);toast('Нова група чудовища се появи!')}
 renderer.render(scene,camera)}}
addEventListener('resize',()=>{if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
buildWorld();updateHud();$('loading').style.display='none';loop();
