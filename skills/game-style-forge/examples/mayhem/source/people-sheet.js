// Reuse the existing 48px walk slots in the original country atlas. No second texture or draw call.
const PeopleSheet31=(()=>{
 let texture=null, slots=[],cache=new Map(),stage=null,stamp=0;
 function begin(R){if(texture!==R.atlas){texture=R.atlas;slots=[];cache.clear();
   for(const tp of ['hero','girl','hench','civ','kid','owner'])for(let i=0;i<16;i++){const key=i<12?tp+i:tp+'I'+(i-11);if(ATLAS.map[key])slots.push({key,used:-1,k:null});}
   if(!stage){stage=document.createElement('canvas');stage.width=stage.height=48;}
  }stamp++;}
 function get(R,p,tp){const k=PeopleVolume31.describe(p,G.time),old=cache.get(k.key);
  if(old){old.used=stamp;return [old.key,p.ang-k.ang];}
  let cell=null;for(const s of slots){if(s.used===stamp)continue;if(!cell||s.used<cell.used)cell=s;if(s.used===-1)break;}
  // Pressure bound: never overwrite a sprite already referenced by the current GPU batch.
  if(!cell)return [tp+'I0',p.ang];
  const s=ATLAS.map[cell.key],g=stage.getContext('2d');g.clearRect(0,0,48,48);g.drawImage(PeopleVolume31.image(p,k),0,0,48,48);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,R.atlas);gl.texSubImage2D(gl.TEXTURE_2D,0,s[6],s[7],gl.RGBA,gl.UNSIGNED_BYTE,stage);gl.activeTexture(gl.TEXTURE0);
  if(cell.k!==null)cache.delete(cell.k);cell.k=k.key;cell.used=stamp;cache.set(k.key,cell);return [cell.key,p.ang-k.ang];
 }return {begin,get};
})();