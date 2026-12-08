// Берег не двигается: сравнивает границу суши в разное время. Запуск: node test-bereg.cjs (нужен playwright)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs');const R=__dirname;
http.createServer((q,s)=>{if(q.url==='/t'){s.setHeader('content-type','text/html');return s.end('<canvas id=c width=420 height=760></canvas>')}try{const d=fs.readFileSync(R+q.url);s.setHeader('content-type','text/javascript');s.end(d)}catch{s.statusCode=404;s.end()}}).listen(8125);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto('http://localhost:8125/t');
console.log(await p.evaluate(async()=>{const {create,MOTION,groundHeight}=await import('/dvizhok.mjs');const {WORLDS}=await import('/sceny.mjs');const out=[];
for(const name of ['ocean','tulips','meadow','sakura','shore']){const s=WORLDS[name]();const g=s.groups.filter(g=>g.motion===MOTION.ground||g.motion==='ground');const land=g.slice(0,1);s.groups=land;
const c=document.createElement('canvas');c.width=420;c.height=760;const e=create(c);e.load(s);const empty=WORLDS[name]();empty.groups=[];const c2=document.createElement('canvas');c2.width=420;c2.height=760;const e2=create(c2);e2.load(empty);
const px=(e,v)=>{e.draw(v,1);const a=new Uint8Array(420*760*4);e.gl.readPixels(0,0,420,760,e.gl.RGBA,e.gl.UNSIGNED_BYTE,a);return a};
const mask=(t,x)=>{const v={time:t,eye:[x,14,30],target:[x+10,9,32],hero:[0,0,.1,0],focus:null};const a=px(e,v),b=px(e2,v),m=[];for(let i=0;i<a.length;i+=4)m.push(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>6?1:0);return m};
const diff=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);const A=mask(5,21.999);const still=Math.max(diff(A,mask(9.3,21.999)),diff(A,mask(31.7,21.999)));if(still>20)throw Error(name+": берег двигается, точек "+still);out.push([name,'groups',g.length,'land px',A.reduce((x,y)=>x+y,0),'time diff',diff(A,mask(9.3,21.999)),diff(A,mask(31.7,21.999)),'grid step diff',diff(A,mask(5,22.001))].join(' '));}
return out.join('\n')}));await b.close();process.exit()})()
