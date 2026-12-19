// A normal roadside stop uses the existing door/walker state machine, without loot.
const FUSION_STOP_EPS=.35;
let fusionRoadStoryAction=null,fusionCrateFocus=null;
function fusionCanExit(){
 return started&&!paused&&!over&&mode==='drive'&&!sortie&&!lootStop&&Math.abs(speed)<=FUSION_STOP_EPS;
}
function fusionExitFromTruck(){
 if(!fusionCanExit())return false;
 const point=lootPointNear();if(point)return startSortie(point,false);
 if(fusionRoadStoryAction&&fusionRoadStoryAction())return true;
 return startSortie({kind:'freeRoam',side:1},false);
}
function fusionDrawCrateFocus(){
 if(fusionCrateFocus)fusionCrateFocus.visible=false;
 if(!fusionOverheadActive()||paused||over||!fusionView)return;
 // Authored loot only. One depth-tested marker at the nearest live crate, not a screen-space arrow.
 if(!sortie||sortie.point.kind==='freeRoam')return;
 const w=sortie.walker;
 let object=null,nearest=12;
 for(const c of sortie.crates){
  if(c.opened)continue;
  const d=Math.hypot(c.x-w.x,c.z-w.z);if(d>=nearest||!fusionTargetInFrame(c.g,1.5))continue;
  nearest=d;object=c;
 }
 if(!object)return;
 if(!fusionCrateFocus){
  const m=new THREE.MeshBasicMaterial({color:0xffcb74,transparent:true,opacity:.58,depthTest:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  fusionCrateFocus=new THREE.Mesh(new THREE.RingGeometry(.77,.83,32),m);
  fusionCrateFocus.name='fusion-live-crate-focus';fusionCrateFocus.rotation.x=-Math.PI/2;fusionCrateFocus.renderOrder=3;
  fusionCrateFocus.userData.tbtNoBatch=true;scene.add(fusionCrateFocus);
 }
 fusionCrateFocus.position.set(object.x,roadHeight(object.z)+.06,object.z);
 fusionCrateFocus.material.opacity=(.44+.13*Math.sin(time*3.6))*clamp((13-nearest)/5,.37,1);
 fusionCrateFocus.visible=true;
}
