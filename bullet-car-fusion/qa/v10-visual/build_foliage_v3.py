"""Independent visual trial: actual active camera foliage culling, small rounded leaves in both top-down LODs."""
from pathlib import Path
import argparse,base64,hashlib,re,zlib
BASE_SHA='fa65ea0a2f075b17878d367daeaaf02b68e500c63b4e42f8c303d3006f897df8'
PAT=rb'<script type="text/plain" id="code-ru">([A-Za-z0-9+/=\s]+)</script>'
def patch(src):
 def change(a,b):
  nonlocal src
  if src.count(a)!=1:raise RuntimeError('Unexpected source near '+repr(a[:110]))
  src=src.replace(a,b)
 change('const frus=new THREE.Frustum(),pm=new THREE.Matrix4(),sph=new THREE.Sphere(),camP=new THREE.Vector3();',
        'const frus=new THREE.Frustum(),pm=new THREE.Matrix4(),sph=new THREE.Sphere(),camP=new THREE.Vector3(),playerP=new THREE.Vector3();')
 change('camera.updateMatrixWorld();camera.getWorldPosition(camP);\n    pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frus.setFromProjectionMatrix(pm);',
        'const topDown=fusionOverheadActive(),drawCam=fusionScreenCamera();drawCam.updateMatrixWorld();drawCam.getWorldPosition(camP);camera.getWorldPosition(playerP);\n'
        '    pm.multiplyMatrices(drawCam.projectionMatrix,drawCam.matrixWorldInverse);frus.setFromProjectionMatrix(pm);\n'
        '    for(let i=0;i<meshes.length;i++){const u=meshes[i].material.uniforms;u.uLeafS.value=topDown?(i===0?.90:1.55):LODS[i].size;u.uLeafShape.value=topDown?i+1:0;}')
 change("Math.hypot(f.x+roadCenter(f.z)-camP.x,f.z-camP.z);if(dd<13",
        "Math.hypot(f.x+roadCenter(f.z)-playerP.x,f.z-playerP.z);if(dd<13")
 change('  const FS=`varying vec3 vC;varying vec2 vUv;varying vec4 vF;\nvoid main(){vec2 q=vUv;',
        '  const FS=`varying vec3 vC;varying vec2 vUv;varying vec4 vF;uniform float uLeafShape;\nvoid main(){vec2 q=vUv;\n'
        ' if(uLeafShape>.5){\n'
        '   float farKind=step(1.5,uLeafShape);\n'
        '   float v=clamp(mix(q.y,(q.y-.18)/.97,farKind),0.,1.);\n'
        '   float shape=sin(v*3.14159265);\n'
        '   float w=mix(.94*shape,.90*min(shape,(1.-v)*1.08),farKind);\n'
        '   if(abs(q.x)>w||v<=0.005||v>=.995)discard;\n'
        ' }')
 change('m.uniforms.uLeafS={value:L.size};','m.uniforms.uLeafS={value:L.size};m.uniforms.uLeafShape={value:0};')
 change("uniform sampler2D uPuff,uEnt;uniform float uPW,uEW,uLeafS,uDanger,uHeart,uFace,uBreath;uniform vec3 uLc;",
        "uniform sampler2D uPuff,uEnt;uniform float uPW,uEW,uLeafS,uDanger,uHeart,uFace,uBreath,uLeafPx,uLeafPxScale;uniform vec3 uLc;")
 change(" p+=q*sz;\n vUv=vec2(position.x/.65,position.y);",
        " if(uLeafPx>0.){float viewDepth=max(.26,-(viewMatrix*vec4(p,1.)).z);sz=min(sz,uLeafPx*viewDepth/max(1.,uLeafPxScale));}\n p+=q*sz;\n vUv=vec2(position.x/.65,position.y);")
 change("m.uniforms.uLeafShape={value:0};",
        "m.uniforms.uLeafShape={value:0};m.uniforms.uLeafPx={value:0};m.uniforms.uLeafPxScale={value:1};")
 change("  // ---------- 4. Тени-кляксы", "  const oldFoliageGeos=meshes.map(m=>m.geometry);let fineFoliageGeos=null;\n  // ---------- 4. Тени-кляксы")
 change("    for(let i=0;i<meshes.length;i++){const u=meshes[i].material.uniforms;u.uLeafS.value=topDown?(i===0?.90:1.55):LODS[i].size;u.uLeafShape.value=topDown?i+1:0;}",
        "    if(topDown&&!fineFoliageGeos)fineFoliageGeos=[template(COARSE?560:720,0,3),template(COARSE?106:132,1,9)];\n"
        "    for(let i=0;i<meshes.length;i++){const m=meshes[i],u=m.material.uniforms;const g=topDown?fineFoliageGeos[i]:oldFoliageGeos[i];if(m.geometry!==g)m.geometry=g;\n"
        "      u.uLeafS.value=topDown?(i===0?.94:1.62):LODS[i].size;u.uLeafShape.value=topDown?i+1:0;\n"
        "      u.uLeafPx.value=topDown?(i===0?8.8:7.3):0;u.uLeafPxScale.value=H*.5*drawCam.projectionMatrix.elements[5];}")
 change("   if(abs(q.x)>w||v<=0.005||v>=.995)discard;\n }",
        "   if(abs(q.x)>w||v<=.005||v>=.995)discard;\n"
        "   if(farKind>.5){\n"
        "    vec2 xy=vec2(q.x,v);vec2 a=(xy-vec2(-.23,.24))*vec2(3.5,3.55);vec2 b=(xy-vec2(.23,.29))*vec2(3.7,3.35);vec2 c=(xy-vec2(-.02,.61))*vec2(3.75,3.10);\n"
        "    float flecks=min(dot(a,a),min(dot(b,b),dot(c,c)));if(flecks>.98)discard;\n"
        "   }\n }")
 change("    let c0=0;const arrs=meshes.map(m=>m.geometry.attributes.aI.array);const n=[0,0];",
        "    let c0=0,budget=0;const maxLeaves=topDown?(COARSE?76000:116000):Infinity;\n"
        "    const arrs=meshes.map(m=>m.geometry.attributes.aI.array),per=meshes.map(m=>m.geometry.index.count/3);const n=[0,0];")
 change("      if(L===0&&c0>=caps[0])L=1;if(L===0)c0++;lod[e]=L;\n      const a=arrs[L];",
        "      if(L===0&&c0>=(topDown?(COARSE?7:10):caps[0]))L=1;\n"
        "      const puffCount=eP1[e]-eP0[e];if(budget+per[L]*puffCount>maxLeaves)L=1;\n"
        "      if(budget+per[L]*puffCount>maxLeaves)continue;budget+=per[L]*puffCount;if(L===0)c0++;lod[e]=L;\n"
        "      const a=arrs[L];")
 return src
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('input',type=Path);p.add_argument('out',type=Path);a=p.parse_args();b=a.input.read_bytes()
 if hashlib.sha256(b).hexdigest()!=BASE_SHA or a.input.resolve()==a.out.resolve():raise SystemExit('Denied: requires exact independent v08 input and distinct output.')
 m=re.search(PAT,b);s=patch(zlib.decompress(base64.b64decode(m[1]),-15).decode()).encode();z=zlib.compressobj(9,zlib.DEFLATED,-15)
 out=b[:m.start(1)]+base64.b64encode(z.compress(s)+z.flush())+b[m.end(1):];a.out.write_bytes(out);print(hashlib.sha256(out).hexdigest(),len(out))
