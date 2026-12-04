// ASCII Forge F1: reproducible offline assembly; original vendor files are not modified.
import { readFileSync, writeFileSync } from 'node:fs';
import { Script } from 'node:vm';
function assemble(three,surface,converter,html){
 const tail=/^export\s*\{([^}]+)\};\s*$/m;
 const exports=three.match(tail);
 if(!exports||three.slice(exports.index+exports[0].length).trim())throw Error("Unexpected Three.js export format");
 const names=exports[1].split(",").map(s=>s.trim()).filter(Boolean).map(s=>{
   const m=/^([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(s);
   if(!m)throw Error("Unsupported export: "+s);
   return (m[2]||m[1])+":"+m[1];
 });
 const strip=s=>s.replace(/^export (?=(?:const|let|function|class)\s)/gm,"");
 const surfaceBody=strip(surface);
 const importLine=/^import \{ materials \} from '\.\/surface\.mjs';\s*$/m;
 const reexportLine=/^export \{ inventory \} from '\.\/surface\.mjs';\s*$/m;
 if(!importLine.test(converter)||!reexportLine.test(converter))throw Error("Unexpected ASCII dependencies");
 const asciiBody=strip(converter.replace(importLine,"").replace(reexportLine,""));
 const scenePattern=/^import \* as THREE from '\.\/vendor\/three\.module\.js';\r?\nimport \{createAsciiConverter\} from '\.\/vendor\/three-ascii\.mjs';\r?\n/m;
 const match=/<script type="module">([\s\S]*?)<\/script>/.exec(html);
 if(!match||!scenePattern.test(match[1]))throw Error("Unexpected scene imports");
 const scene=match[1].replace(scenePattern,"");
 const threeBody=three.replace(tail,"");
 for(const s of [threeBody,surfaceBody,asciiBody,scene]){
   if(/^\s*(?:import|export)\s/m.test(s)||/\bimport\s*\(/.test(s)||/<\/script/i.test(s))throw Error("Unbundled module or unsafe script close");
 }
 const script="'use strict';\nconst THREE=(()=>{\n"+threeBody+"\nreturn {"+names.join(",")+"};\n})();\nconst {createAsciiConverter}=(()=>{\nconst {materials,inventory}=(()=>{\n"+surfaceBody+"\nreturn {materials,inventory};\n})();\n"+asciiBody+"\nreturn {createAsciiConverter};\n})();\n"+scene;
 return {script,html:html.slice(0,match.index)+'<script type="module">\n'+script+'\n</script>'+html.slice(match.index+match[0].length)};
}
const paths=["vendor/three.module.js","vendor/surface.mjs","vendor/three-ascii.mjs","index.html"];
const inputs=paths.map(p=>readFileSync(new URL(p,import.meta.url),'utf8'));
const out=assemble(...inputs);
new Script(out.script,{filename:'standalone-inline.js'});
writeFileSync(new URL('standalone.html',import.meta.url),out.html,'utf8');
console.log('standalone.html: '+Buffer.byteLength(out.html)+' bytes');
