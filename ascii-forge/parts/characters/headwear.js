// ASCII Forge — removable headwear meshes; caller owns Real ASCII conversion.
// Local origin: head crown, +Y up, +Z face. Dimensions are in world metres.
export const HEADWEAR_VARIANTS=Object.freeze(['traveller-hat','pilgrim-hood','sentinel-helmet']);
export function createHeadwear(THREE,options={}){
  let state=(Number(options.seed)>>>0)||0x44ad17;
  const rand=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296;};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const variant=HEADWEAR_VARIANTS.includes(options.variant)?options.variant:HEADWEAR_VARIANTS[Math.floor(rand()*HEADWEAR_VARIANTS.length)];
  const scale=Number.isFinite(options.size)?clamp(options.size,.75,1.45):1;
  const fit=Number.isFinite(options.fit)?clamp(options.fit,.85,1.2):.98+rand()*.04;
  const group=new THREE.Group();group.name='character-headwear:'+variant;
  const owned=[],geometries=[];
  const mat=(color,roughness,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});owned.push(m);return m;};
  const leather=options.material||mat(0x635043,.93),cloth=options.material||mat(0x474958,.98);
  const steel=options.material||mat(0x69727b,.52,.65),trim=mat(0x9b8057,.67,.45);
  const dark=mat(0x353039,.95);
  // Closed thick shell: both faces, rims and the two sides of a cutaway.
  // Each section [y,rx,rz,zOffset,faceGap] defines an elliptical contour.
  function shell(name,sections,material,{thickness=.006,cut=false,fold=0,n=48}={}){
    const positions=[],indices=[],stride=n+1,layer=stride*sections.length;
    for(let inner=0;inner<2;inner++){
      for(let j=0;j<sections.length;j++){
        const [y,rx,rz,z=0,gap=0]=sections[j];
        for(let k=0;k<=n;k++){
          const a=gap+(Math.PI*2-2*gap)*k/n;
          const wave=fold*Math.sin(a*7+j*.48)*Math.sin(Math.PI*j/(sections.length-1));
          const x=(Math.max(.001,rx-inner*thickness)+wave)*Math.sin(a);
          const zz=(Math.max(.001,rz-inner*thickness)+wave)*Math.cos(a)+z;
          positions.push(x*fit,y,zz*fit);
        }
      }
    }
    function quad(a,b,c,d,reverse=false){
      if(reverse)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
    }
    for(let l=0;l<2;l++)for(let j=0;j<sections.length-1;j++)for(let k=0;k<n;k++){
      const a=l*layer+j*stride+k;quad(a,a+1,a+stride,a+stride+1,l===1);
    }
    for(let k=0;k<n;k++){
      const top=(sections.length-1)*stride+k;
      quad(k,k+layer,k+1,k+layer+1);
      quad(top,top+1,top+layer,top+layer+1);
    }
    if(cut)for(let j=0;j<sections.length-1;j++){
      const a=j*stride,b=a+n;
      quad(a,a+stride,a+layer,a+stride+layer);
      quad(b,b+layer,b+stride,b+stride+layer);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setIndex(indices);g.computeVertexNormals();geometries.push(g);
    const m=new THREE.Mesh(g,material);m.name=name;m.castShadow=m.receiveShadow=true;group.add(m);return m;
  }
  // Closed angular strip used for brim and rolled fabric seams.
  function band(name,profile,material,warp=0){
    const n=64,pos=[],idx=[],rows=profile.length;
    for(let j=0;j<rows;j++)for(let k=0;k<n;k++){
      const a=k*Math.PI*2/n,[y,rx,rz]=profile[j];
      pos.push(rx*fit*Math.sin(a),y+warp*Math.cos(a*2+.45),rz*fit*Math.cos(a));
    }
    for(let j=0;j<rows;j++)for(let k=0;k<n;k++){
      const a=j*n+k,b=j*n+(k+1)%n,c=((j+1)%rows)*n+k,d=((j+1)%rows)*n+(k+1)%n;
      idx.push(a,c,b,b,c,d);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();geometries.push(g);
    const m=new THREE.Mesh(g,material);m.name=name;m.castShadow=m.receiveShadow=true;group.add(m);return m;
  }
  if(variant==='traveller-hat'){
    const h=.115+rand()*.035;
    shell('creased leather crown',[[-.047,.107,.125],[.005,.105,.119],[h*.55,.092,.106],[h*.86,.077,.092],[h,.012,.015]],leather,{fold:.003});
    band('curved stitched brim',[[-.048,.101,.119],[-.06,.181,.194],[-.072,.184,.197],[-.064,.101,.119]],leather,.018);
    band('wrapped hatband',[[-.035,.108,.126],[-.013,.107,.125],[-.013,.111,.129],[-.035,.112,.130]],dark);
    band('brim edge piping',[[-.06,.181,.194],[-.058,.183,.196],[-.071,.186,.199],[-.074,.183,.196]],trim,.018);
  }else if(variant==='pilgrim-hood'){
    shell('folded open hood',[[-.245,.151,.135,-.027,1.0],[-.198,.139,.129,-.01,1.04],[-.141,.115,.126,-.016,1.01],[-.077,.112,.131,-.017,.81],[-.02,.108,.117,-.017,.48],[.045,.079,.08,-.032,.16],[.085,.004,.005,-.059,0]],cloth,{cut:true,fold:.007,thickness:.009});
    shell('lower folded collar',[[-.254,.157,.14,-.022,.99],[-.237,.156,.137,-.024,.99],[-.224,.145,.132,-.025,1.02]],dark,{cut:true,thickness:.005});
  }else{
    shell('forged helmet shell',[[-.174,.101,.104,-.004,1.08],[-.108,.112,.127,-.004,.90],[-.048,.115,.133,0,.55],[-.012,.106,.126,0,0],[.037,.09,.105,0,0],[.081,.058,.074,-.004,0],[.105,.004,.005,-.009,0]],steel,{cut:true,thickness:.009});
    band('reinforced brow rim',[[-.027,.113,.132],[-.008,.107,.127],[-.008,.111,.131],[-.027,.118,.137]],trim);
    // Crown crest follows the closed metal surface, not a floating ornament.
    shell('raised sagittal crest',[[.036,.016,.103,-.004,0],[.08,.015,.077,-.004,0],[.117,.01,.039,-.007,0],[.132,.003,.005,-.009,0]],steel,{thickness:.002});
  }
  group.scale.setScalar(scale);
  const sockets=Object.freeze({
    crown:{position:[0,0,0],normal:[0,-1,0],type:'character.headwear'}
  });
  group.userData.headwear={variant,staticCandidate:true,sockets};
  let disposed=false;
  return {object:group,sockets,variant,dispose(){if(disposed)return;disposed=true;for(const g of geometries)g.dispose();for(const m of owned)m.dispose();}};
}
