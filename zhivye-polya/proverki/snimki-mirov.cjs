const {chromium,webkit,devices}=require('playwright');
const http=require('http'),fs=require('fs');const R=require('path').join(__dirname,'../../rules/primery-koda/zhivye-massy');
http.createServer((q,s)=>{const f=q.url.split('?')[0]==='/'?'/index.html':q.url;try{const d=fs.readFileSync(R+f);s.setHeader('content-type',f.endsWith('mjs')?'text/javascript':'text/html');s.end(d)}catch{s.statusCode=404;s.end()}}).listen(8124);
(async()=>{const w=process.argv[3]==='w';const b=await (w?webkit:chromium).launch(w?{}:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const n of process.argv[2].split(',')){const c=await b.newContext({viewport:{width:420,height:760},deviceScaleFactor:1});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL'))er.push(m.text().slice(0,300))});
await p.goto('http://localhost:8124/#'+n);await p.waitForTimeout(+process.argv[4]||6000);await p.screenshot({path:'z_'+n.replace(/-/g,'')+'.png',timeout:90000});console.log(n,er.slice(0,2),await p.textContent('#error'));await c.close()}await b.close();process.exit()})()
