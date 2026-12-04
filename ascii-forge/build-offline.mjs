// ASCII Forge F1: reproducible offline assembly; original vendor files are not modified.
import { readFileSync, writeFileSync } from 'node:fs';
import { Script } from 'node:vm';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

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
 const match=/<script type="module">([\s\S]*?)<\/script>/.exec(html);
 if(!match)throw Error("Missing forge scene");
 const modules=[];
 const scene=match[1]
   .replace(/^import .* from '(?:\.\.\/games\/twilight-isles\/lib\/three\.module\.js|\.\/vendor\/three-ascii\.mjs)';$/gm,"")
   .replace(/^import \{([\w, ]+)\} from '(\.\/[\w.\/-]+)';$/gm, (_, names, path) => {
     const body=strip(read(path));
     modules.push(`const {${names}}=(()=>{\n${body}\nreturn {${names}};\n})();`);
     return "";
   })
   .replace(/const response = await fetch\(new URL\('.\/lexicon\.json', import\.meta\.url\)\);[\s\S]*?const lexicon = await response\.json\(\);/, () =>
     `const lexicon = ${JSON.stringify(JSON.parse(read("lexicon.json")))};`);
 const threeBody=three.replace(tail,"");
 for(const s of [threeBody,surfaceBody,asciiBody,...modules,scene]){
   if(/^\s*(?:import|export)\s/m.test(s)||/\bimport\s*\(/.test(s)||/<\/script/i.test(s))throw Error("Unbundled module or unsafe script close");
 }
 const script="'use strict';\nconst THREE=(()=>{\n"+threeBody+"\nreturn {"+names.join(",")+"};\n})();\nconst {createAsciiConverter}=(()=>{\nconst {materials,inventory}=(()=>{\n"+surfaceBody+"\nreturn {materials,inventory};\n})();\n"+asciiBody+"\nreturn {createAsciiConverter};\n})();\n"+modules.join("\n")+"\n"+scene;
 return {script,html:html.slice(0,match.index)+'<script type="module">\n'+script+'\n</script>'+html.slice(match.index+match[0].length)};
}
const paths=["../games/twilight-isles/lib/three.module.js","vendor/surface.mjs","vendor/three-ascii.mjs","index.html"];
const inputs=paths.map(read);
const out=assemble(...inputs);
new Script(out.script,{filename:'standalone-inline.js'});
writeFileSync(new URL('standalone.html',import.meta.url),out.html,'utf8');
console.log('standalone.html: '+Buffer.byteLength(out.html)+' bytes');
