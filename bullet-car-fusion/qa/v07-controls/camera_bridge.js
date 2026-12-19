// Fusion overhead renderer: keeps the original simulation, one scene and one active camera.
let fusionOverhead=true,fusionView=null;
const fusionPointer=new THREE.Vector2(),fusionRay=new THREE.Raycaster(),
 fusionPoint=new THREE.Vector3(),fusionOrigin=new THREE.Vector3(),
 fusionUp=new THREE.Vector3(0,1,0),fusionShotForward=new THREE.Vector3(0,0,-1),
 fusionGround=new THREE.Plane(fusionUp,-1.25),fusionSphere=new THREE.Sphere(),
 fusionProj=new THREE.Matrix4(),fusionFrustum=new THREE.Frustum(),
 fusionTorchPos=new THREE.Vector3(),fusionTorchTarget=new THREE.Vector3();
let fusionTrackedMode='';
const fusionViewButton=document.createElement('button');fusionViewButton.id='fusionViewButton';fusionViewButton.type='button';
function fusionViewLabel(){fusionViewButton.textContent=fusionOverhead?'Камера: сверху':'Камера: из кабины';}
function fusionToggleView(){fusionOverhead=!fusionOverhead;fusionTrackedMode='';fusionViewLabel();}
fusionViewButton.addEventListener('click',fusionToggleView);document.querySelector('#menu .row').append(fusionViewButton);fusionViewLabel();
addEventListener('keydown',e=>{
 if(!started||paused||over||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='KeyV')fusionToggleView();
 if(e.code==='KeyT'&&gameMode==='swap'&&!e.target?.closest?.('input,select,textarea'))switchRole();
 if(e.code==='KeyG'&&mode==='gunner')launchFlare();
});
function fusionOverheadActive(){return fusionOverhead&&started&&(mode==='drive'||mode==='gunner');}
function fusionOnFoot(){return !!sortie&&mode==='drive'&&!sortie.bot;}
function fusionScreenCamera(){return fusionOverheadActive()&&fusionView?fusionView.view:camera;}
function fusionCreateView(){
 const root=new THREE.Group();scene.add(root);root.visible=false;
 const metal=M(TX.rust,0x657a79),roof=M(TX.rust,0x8f9990),black=new THREE.MeshPhongMaterial({color:0x15191a,shininess:12}),
 glass=new THREE.MeshPhongMaterial({color:0x263f42,shininess:85,specular:0x94b6ae}),
 rim=new THREE.MeshPhongMaterial({color:0x687270,shininess:40}),lamp=new THREE.MeshBasicMaterial({color:0xffe0a0}),tail=new THREE.MeshBasicMaterial({color:0xaa2914});
 const part=(g,m,x,y,z,p=root)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;};
 const b=(w,h,d,m,x,y,z,p=root)=>part(new THREE.BoxGeometry(w,h,d),m,x,y,z,p);
 b(2.28,.38,4.75,black,0,.65,.05);
 b(2.16,.44,4.3,metal,0,.97,.05);
 b(2.08,.52,1.5,metal,0,1.31,-1.36);
 b(1.98,.08,1.42,roof,0,1.61,-1.37);
 b(1.88,.74,1.48,glass,0,1.67,.08);
 b(2.02,.14,1.52,roof,0,2.10,.08);
 b(2.1,.54,.10,metal,0,1.51,.87);
 let door;
 for(const side of [-1,1]){
  const panel=b(.13,.8,1.52,metal,side*.98,1.66,.08);if(side<0)door=panel;
  b(.10,.83,.12,metal,side*.91,1.67,-.63);
  b(.12,.60,1.48,metal,side*1.05,1.34,1.55);
  b(.16,.10,1.50,roof,side*1.05,1.68,1.55);
  b(.28,.25,.12,lamp,side*.76,1.27,-2.16);
  b(.22,.20,.10,tail,side*.76,1.25,2.26);
  b(.28,.10,.20,black,side*1.17,1.75,-.58);
 }
 b(2.12,.14,.17,black,0,.81,-2.28);b(2.12,.14,.17,black,0,.81,2.35);
 b(2.1,.47,.13,metal,0,1.31,2.22);
 b(1.85,.13,1.39,black,0,1.19,1.55);
 b(1.65,.23,.55,metal,0,1.33,1.55);
 const wheels=[];
 for(const x of [-1.08,1.08])for(const z of [-1.40,1.58]){
  const pivot=new THREE.Group();root.add(pivot);pivot.position.set(x,.58,z);
  const tire=part(new THREE.CylinderGeometry(.53,.53,.41,16),black,0,0,0,pivot);tire.rotation.z=Math.PI/2;
  const hub=part(new THREE.CylinderGeometry(.29,.29,.43,12),rim,0,0,0,pivot);hub.rotation.z=Math.PI/2;
  wheels.push(pivot);
 }
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,10,64,64,63);g.addColorStop(0,'rgba(0,0,0,.7)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const shadow=part(new THREE.PlaneGeometry(3.6,6.2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}),0,.035,0);shadow.rotation.x=-Math.PI/2;shadow.renderOrder=1;
 const fill=new THREE.DirectionalLight(0xb4c9d3,.8);fill.position.set(-7,13,-4);scene.add(fill);fill.visible=false;
 const view=new THREE.PerspectiveCamera(53,1,.1,500);view.name='fusion-overhead-camera';
 return {root,view,fill,wheels,door,cx:carX,cy:20,cz:-7};
}
function fusionAimAtScreen(e){
 if(!fusionOverheadActive()||mode!=='gunner'||paused||over||e.target!==canvas)return false;
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return false;
 if(fusionTrackedMode!=='gunner')fusionTrackedMode='gunner';
 fusionPointer.set(Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1)),Math.max(-1,Math.min(1,1-(e.clientY-r.top)/r.height*2)));
 return true;
}
for(const ev of ['pointerdown','pointermove'])addEventListener(ev,e=>{
 if(e.pointerType!=='mouse'&&fusionAimAtScreen(e)&&ev==='pointermove')e.stopPropagation();
},true);
function fusionTargetInFrame(o,r=2.6){
 o.getWorldPosition(fusionSphere.center);fusionSphere.center.y+=r*.3;fusionSphere.radius=r;
 return fusionFrustum.intersectsSphere(fusionSphere);
}
function fusionUpdateFraming(dt){
 if(!fusionOverheadActive()){fusionTrackedMode='';return;}
 const F=fusionView||(fusionView=fusionCreateView()),V=F.view, narrow=camera.aspect<.8;
 if(fusionTrackedMode!==mode){fusionTrackedMode=mode;fusionPointer.set(0,0);}
 let cx=carX,cz=-7,cy=narrow?24:20;
 if(sortie){
  const w=sortie.walker, focus=mode==='drive'?.71:.65;
  cx=lerp(carX,w.x,focus);cz=lerp(0,w.z,focus)-3;
  cy=Math.max(narrow?22:16,Math.hypot(w.x-carX,w.z)*.65+(narrow?13:12));
 }else if(lootStop){
  cx=lerp(carX,lootStop.crateX,.5);cz=lerp(-3,lootStop.crateZ,.5);cy=narrow?22:17;
 }else if(clinger?.t>=4||horned?.z>-24||monsters.some(m=>m.state==='attack'||m.state==='leap'||m.state==='roof')){
  cz=-2.1;cy=narrow?23:17;
 }
 F.cx=damp(F.cx,cx,7,dt);F.cz=damp(F.cz,cz,7,dt);F.cy=damp(F.cy,cy,7,dt);
 const fov=narrow?60:53;if(V.aspect!==camera.aspect||V.fov!==fov){V.aspect=camera.aspect;V.fov=fov;V.updateProjectionMatrix();}
 V.position.set(F.cx,roadHeight(F.cz)+F.cy,F.cz+Math.min(15,F.cy*.74));
 V.lookAt(F.cx,roadHeight(F.cz),F.cz);V.updateMatrixWorld(true);
 fusionFrustum.setFromProjectionMatrix(fusionProj.multiplyMatrices(V.projectionMatrix,V.matrixWorldInverse));
 F.root.position.set(carX,roadHeight(0),0);F.root.rotation.y=-steering*.09;F.root.updateMatrixWorld(true);
 for(const w of F.wheels)w.rotation.x=-time*speed*.7;
 if(clinger&&clinger.t>=5.45){
  const r=clinger.rig.root,k=clamp((clinger.t-5.45)/.75,0,1);
  r.position.x=lerp(r.position.x,clinger.side*1.27,k);
  r.position.y=lerp(r.position.y,roadHeight(0)-rig.position.y+1.55,k);
  r.position.z=lerp(r.position.z,-1.38,k);r.updateWorldMatrix(true,true);
 }
 if(mode==='gunner'){
  fusionShotOrigin(fusionOrigin);
  if(fusionAimDirection(fusionOrigin,fusionPoint)){
   const a=Math.atan2(-fusionPoint.x,-fusionPoint.z);
   yawT=gunYaw+Math.atan2(Math.sin(a-gunYaw),Math.cos(a-gunYaw));
   pitchT=clamp(Math.asin(fusionPoint.y),-.92,.65);
  }
 }
}
function fusionShotOrigin(out){return out.set(carX+.12,roadHeight(0)+2.25,1.33);}
function fusionAimDirection(origin,out,targets){
 if(!fusionOverheadActive()||!fusionView)return false;
 fusionRay.setFromCamera(fusionPointer,fusionView.view);
 let near=null,max=Infinity;
 if(targets)for(const t of targets){
  if(!fusionTargetInFrame(t.rig.root,5))continue;
  t.rig.root.updateWorldMatrix(true,true);
  const h=fusionRay.intersectObject(t.rig.root,true)[0];if(h&&h.distance<max){near=h;max=h.distance;}
 }
 if(near)out.copy(near.point).addScaledVector(fusionRay.ray.direction,.045);
 else{
  if(!fusionRay.ray.intersectPlane(fusionGround,out))return false;
  fusionGround.constant=-(roadHeight(out.z)+1.25);
  const hit=fusionRay.ray.intersectPlane(fusionGround,out);fusionGround.constant=-1.25;
  if(!hit)return false;
 }
 out.sub(origin);if(out.lengthSq()<.01)out.set(0,0,-1);else out.normalize();
 return true;
}
function fusionRenderScene(){
 if(!fusionOverheadActive()||!fusionView){renderer.render(scene,camera);return;}
 const F=fusionView,saved=[],fog=scene.fog,density=fog&&fog.density;
 const vis=(o,v)=>{if(o){saved.push([o,o.visible]);o.visible=v;}};
 const outside=!!sortie||!!lootStop;
 vis(interior,false);vis(equipment,false);vis(muzzleFire,false);vis(torch,false);
 for(const p of oldTruckParts)vis(p,false);
 for(const p of Object.values(props))vis(p,false);
 vis(truckOut,!!sortie);vis(F.root,!sortie);
 if(sortie){vis(looter.root,true);vis(guard.root,mode==='drive'&&!sortie.bot);}
 if(lootStop)vis(supplyBox,true);
 // Render the existing animated rigs in the upper camera's frustum, independent of seat.
 for(const m of monsters)vis(m.rig.root,fusionTargetInFrame(m.rig.root,m.type==='giant'?6:2.2));
 if(horned)vis(horned.rig.root,fusionTargetInFrame(horned.rig.root,5));
 if(grandmother)vis(grandmother.rig.root,fusionTargetInFrame(grandmother.rig.root));
 if(clinger)vis(clinger.rig.root,fusionTargetInFrame(clinger.rig.root));
 if(situation?.kind==='blockade')vis(logMesh,fusionTargetInFrame(logMesh,5));
 if(situation?.kind==='mud')vis(mudMesh,fusionTargetInFrame(mudMesh,5));
 for(const h of hazards)vis(h.mesh,fusionTargetInFrame(h.mesh,4));
 vis(F.fill,true);
 const beam=mode==='gunner'&&torchOn;
 if(beam){
  fusionTorchPos.copy(torchBeam.position);fusionTorchTarget.copy(torchTarget.position);
  fusionShotOrigin(fusionOrigin);
  if(fusionAimDirection(fusionOrigin,fusionPoint)){
   torchBeam.position.copy(camera.worldToLocal(fusionOrigin.clone()));
   torchTarget.position.copy(camera.worldToLocal(fusionOrigin.addScaledVector(fusionPoint,VISUAL.flashlightRange)));
  }
 }
 if(fog&&typeof density==='number')fog.density=Math.min(density,outside?.023:.020);
 try{renderer.render(scene,F.view);}finally{
  if(beam){torchBeam.position.copy(fusionTorchPos);torchTarget.position.copy(fusionTorchTarget);}
  if(fog&&typeof density==='number')fog.density=density;
  for(let i=saved.length-1;i>=0;i--)saved[i][0].visible=saved[i][1];
 }
}
