// Top-down contact presentation. Ground projections belong only to airborne / grounded states as specified.
const fusionFootTip=new THREE.Vector3(),fusionFootStates=new WeakMap();
function fusionPlantOriginalRig(rig,dt,range=-.46){
 const source=rig.q?.legs||rig.legs;if(!source?.length)return;
 let low=Infinity,feet=0;
 for(const pair of source){
  const distal=pair[1];if(!distal?.parent||typeof distal.userData.len!=='number')continue;
  distal.updateWorldMatrix(true,false);distal.localToWorld(fusionFootTip.set(0,-distal.userData.len,0));feet++;
  low=Math.min(low,fusionFootTip.y-roadHeight(fusionFootTip.z));
 }
 if(!feet||!Number.isFinite(low))return;
 const goal=clamp(.013-low,range,.44),key=rig.root,prev=fusionFootStates.get(key)??goal;
 const adjusted=damp(prev,goal,25,dt);fusionFootStates.set(key,adjusted);key.position.y+=adjusted;
}
function fusionAlignCreatureSupport(dt){
 for(const m of monsters){
  if(m.type==='wraith'||m.state==='roof'||m.state==='attack'||m.state==='dying'||m.biting){fusionFootStates.delete(m.rig.root);continue;}
  if(m.type==='spider'){
   if(m.state==='lurk'){m.rig.root.position.y=roadHeight(m.z);fusionPlantOriginalRig(m.rig,dt,-.62);}
   else if(m.state==='leap'){m.rig.root.position.y+=roadHeight(m.z);fusionFootStates.delete(m.rig.root);}
  }else if(m.state==='chase'||m.state==='sortie'){fusionPlantOriginalRig(m.rig,dt);}
 }
 // These two original special states used absolute y=0 even on hillside. Board/attachment modes remain untouched.
 if(horned){horned.rig.root.position.y=roadHeight(horned.z);fusionPlantOriginalRig(horned.rig,dt);}
 if(grandmother?.state==='road'){grandmother.rig.root.position.y=roadHeight(grandmother.z);fusionPlantOriginalRig(grandmother.rig,dt);}
}
