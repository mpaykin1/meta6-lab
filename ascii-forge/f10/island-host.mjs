import {createHash} from 'node:crypto';

export const acceptedIsland = Object.freeze({
  bytes:1311398,
  sha256:'0fbe7dafab4df74eae51e0317a9e0afdf6826704b3a0a02b94a6d50d04bc8d5e',
  repositoryRef:'a13d3a71611b294fbb043567decc996ba065dca0',
  path:'real-ascii-converter/ascii.html',threeRevision:'160'
});

// Build a separate integration copy. No gameplay call, extra renderer, scene,
// camera, composer pass or RAF is inserted. Bindings belong to this exact bundle.
export function attachIslandForgeHost(bytes) {
  if(!Buffer.isBuffer(bytes)||bytes.length!==acceptedIsland.bytes||
      createHash('sha256').update(bytes).digest('hex')!==acceptedIsland.sha256) {
    throw Error('F10 requires the unchanged accepted ASCII Island 0.7.7');
  }
  const html=bytes.toString('utf8'),anchor='window.__isle={G:S,player:D,';
  if(html.split(anchor).length!==2)throw Error('Accepted Island host binding drift');
  return Buffer.from(html.replace(anchor,
    'window.__isle={forgeHost:Object.freeze({THREE:fh,renderer:Sa,composer:Kr,scene:At,camera:ot,terrainHeight:In,terrainSize:Object.freeze([Xe,bt]),waterLevel:Ut}),G:S,player:D,'));
}

export function attachIslandForgeControls(bytes){
  const html=attachIslandForgeHost(bytes).toString('utf8');
  const end='</body>',entry='<script type="module" src="/ascii-forge/f10/camera-controls-entry.mjs"></script>';
  if(html.split(end).length!==2)throw Error('Accepted Island body drift');
  return Buffer.from(html.replace(end,entry+end));
}
