// Mayhem V31 | articulated people rendered from authored horizontal contours, in the existing actor pipeline.
const PeopleVolume31=(()=>{
 const TA=Math.PI*2, N=8, CS=Array.from({length:N},(_,i)=>[Math.cos(i*TA/N),Math.sin(i*TA/N)]),D=72,U=D/48, cache=new Map(), CAP=192;
 let sources=[],sTime=-99,sWorld=null,sNight=false;
 function lighting(p,still){
  if(still||typeof G==='undefined')return 0;
  const night=!!(G.night||G.nightF>.42||(typeof night13==='function'&&night13()));
  if(!night)return 0;
  if(sWorld!==G.cars || G.time<sTime || sNight!==night || G.time-sTime>.12){sWorld=G.cars;sNight=night;sTime=G.time;sources=[];
   for(const c of G.cars||[]){if(!c||c.dead||!c.driver)continue;const a=Number.isFinite(c.angle)?c.angle:c.ang||0;sources.push([c.x,c.y,Math.cos(a),Math.sin(a)]);}
  }
  let best=.05,dx=0,dy=0;
  for(const l of sources){const x=p.x-l[0],y=p.y-l[1],s=x*l[2]+y*l[3],v=Math.abs(x*l[3]-y*l[2]);if(s<10||s>155||v>10+s*.34)continue;const w=(1-s/180)*(1-v/(13+s*.4));if(w>best){best=w;dx=-x;dy=-y;}}
  if(best===.05)return 1;
  return 2+((Math.round(Math.atan2(dy,dx)*8/TA)+8)%8);
 }
 function describe(p,t,atlas=false){const f=ssActorPhase(p,t,12),a=Number.isFinite(p.ang)?p.ang:0,d=(Math.round(a*16/TA)%16+16)%16,l=lighting(p,atlas),key=[p.type,p.skin,p.hair,p.shirt,p.pants,p.weapon,p.hitT>0?1:0,p.moving?1:0,f,d,l].join(';');return {f,d,l,key,ang:d*TA/16};}
 function bake(p,k){
  const canvas=document.createElement('canvas');canvas.width=D;canvas.height=D;const g=canvas.getContext('2d'), im=g.createImageData(D,D), pix=im.data,zbuf=new Float32Array(D*D);zbuf.fill(-1000);
  const ca=Math.cos(k.ang),sa=Math.sin(k.ang), lamp=k.l>=2, night=!!k.l, la=lamp?(k.l-2)*TA/8:-2.2,lx=Math.cos(la)*.75,ly=Math.sin(la)*.75,lz=lamp?.45:.66;
  const mul=(c,f)=>c.map(x=>x*f),shoe=[45,43,46],sole=[27,27,31],hair=p.hair,skin=p.skin,shirt=p.hitT>0?[255,248,239]:p.shirt,pants=p.pants, lady=p.type==='girl'||p.type==='love', cop=p.type==='cop',hero=p.type==='hero'||p.type==='player',kid=p.type==='kid', armed=p.weapon&&p.weapon!=='fist';
  const scale=kid?.85:1, cameraDrop=.71,cameraSide=.14;
  function vertex(x,y,h){const xx=(ca*x-sa*y)*scale,yy=(sa*x+ca*y)*scale,z=h*scale;return [(xx-cameraSide*z)*U+D/2,(yy-cameraDrop*z)*U+D/2,z,xx,yy];}
  // A depth value per pixel, rather than painted body-part order. A raised wrist can pass in front of or behind the coat.
  function tri(a,b,c,color,mat){
   let abx=b[0]-a[0],aby=b[1]-a[1],acx=c[0]-a[0],acy=c[1]-a[1],det=abx*acy-aby*acx;if(Math.abs(det)<.00002)return;
   let X=b[3]-a[3],Y=b[4]-a[4],Z=b[2]-a[2],x=c[3]-a[3],y=c[4]-a[4],z=c[2]-a[2],nx=Y*z-Z*y,ny=Z*x-X*z,nz=X*y-Y*x,il=1/(Math.hypot(nx,ny,nz)||1);nx*=il;ny*=il;nz*=il;
   if(nz+cameraSide*nx+cameraDrop*ny<=0)return;
   const dh=Math.max(0,nx*lx+ny*ly+nz*lz), high=Math.max(0, nx*(lx+.11)*.74+ny*(ly+.53)*.74+nz*(lz+.80)*.74);
   const sheen=mat===2?Math.pow(Math.min(1,high),10)*28:mat===1?Math.pow(Math.min(1,high),5)*5:mat===3?Math.pow(Math.min(1,high),8)*11:0;
   const sh=(night?.55:.71)+dh*(lamp?.72:night?.41:.46), R=Math.min(255,color[0]*sh+sheen+(lamp?dh*13:0)),Gg=Math.min(255,color[1]*sh+sheen+(night?2:0)),B=Math.min(255,color[2]*sh+sheen+(night?6:1));
   let x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(D-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(D-1,Math.ceil(Math.max(a[1],b[1],c[1]))),inv=1/det,zb=b[2]-a[2],zc=c[2]-a[2];
   for(let j=y0;j<=y1;j++){const V=j+.5-a[1];for(let i=x0;i<=x1;i++){const Vx=i+.5-a[0],u=(Vx*acy-V*acx)*inv,v=(abx*V-aby*Vx)*inv;if(u<-.00001||v<-.00001||u+v>1.00001)continue;const ix=j*D+i,val=a[2]+u*zb+v*zc;if(val<zbuf[ix])continue;zbuf[ix]=val;const q=ix*4;pix[q]=R;pix[q+1]=Gg;pix[q+2]=B;pix[q+3]=255;}}
  }
  // Every row is [height,forward,lateral,depthRadius,widthRadius]; neighbouring bands need NOT share a centre or shape.
  function loft(rows,col,mat=0,box=.95){let prev=null;
   for(const row of rows){const next=CS.map(([x,y])=>vertex(row[1]+Math.sign(x)*Math.abs(x)**box*row[3],row[2]+Math.sign(y)*Math.abs(y)**box*row[4],row[0]));if(prev){for(let i=0;i<N;i++){const j=(i+1)%N;tri(prev[i],prev[j],next[j],col,mat);tri(prev[i],next[j],next[i],col,mat);}}prev=next;}
   const last=rows[rows.length-1],v=vertex(last[1],last[2],last[0]);for(let i=0;i<N;i++)tri(prev[i],prev[(i+1)%N],v,col,mat);
  }
  // The two sleeve axes follow the actual shoulder, elbow and wrist, including shallow angles.
  function joint(a,b,r0,r1,color){let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],len=Math.hypot(x,y,z)||1;x/=len;y/=len;z/=len;const l=Math.hypot(x,y),u=l>1e-4?[-y/l,x/l,0]:[1,0,0],v=[y*u[2]-z*u[1],z*u[0]-x*u[2],x*u[1]-y*u[0]];
   let prev;for(const [t,r] of [[-.075,r0*.62],[.09,r0],[.83,r1*1.08],[1.07,r1*.64]]){const c=a.map((q,i)=>q+(b[i]-q)*t),next=CS.map(([cs,sn])=>vertex(c[0]+r*(u[0]*cs+v[0]*sn),c[1]+r*(u[1]*cs+v[1]*sn),c[2]+r*(u[2]*cs+v[2]*sn)));
    if(prev)for(let i=0;i<N;i++){const j=(i+1)%N;tri(prev[i],prev[j],next[j],color,0);tri(prev[i],next[j],next[i],color,0);}prev=next;
   }
  }
  const fx=k.f*TA/12,walk=p.moving?Math.sin(fx):0,cad=p.moving?Math.cos(fx):0,bob=p.moving?.40*Math.abs(cad):(k.f/2-1)*.24;
  function shade(x,y,rx,ry,theta,max,fade){const C=Math.cos(theta),S=Math.sin(theta),bx=Math.max(rx,ry)*U,X=D/2+x*U,Y=D/2+y*U;
   for(let j=Math.max(0,Math.floor(Y-bx));j<=Math.min(D-1,Math.ceil(Y+bx));j++)for(let i=Math.max(0,Math.floor(X-bx));i<=Math.min(D-1,Math.ceil(X+bx));i++){const u=(i+.5-X)/U,v=(j+.5-Y)/U,r=((C*u+S*v)/rx)**2+((-S*u+C*v)/ry)**2;if(r>=1)continue;const q=4*(j*D+i);pix[q]=15;pix[q+1]=19;pix[q+2]=27;pix[q+3]=Math.max(pix[q+3],max*Math.pow(1-r,fade));}
  }
  // A penumbra is world-anchored; the two short contact shadows track independent planted soles.
  shade(-lx*4*scale,-ly*4*scale,8.0*scale,4.8*scale,la,78,1.15);
  for(const side of [-1,1]){let x=walk*side*5.7,y=side*3.05,lift=Math.max(0,cad*side)*1.85;const foot=vertex(x+.45,y,0);shade((foot[0]-D/2)/U,(foot[1]-D/2)/U,(3.65+lift*.2)*scale,1.95*scale,k.ang,186-lift*44,1.18);}
  for(const side of [-1,1]){const x=walk*side*5.7,y=side*3.05,lift=Math.max(0,cad*side)*1.85,knee=x*.47+1.1,z=lift,hip=-.65;
   loft([[z+.10,x+.72,y,3.1,1.5],[z+.50,x+.80,y,3.12,1.58],[z+.62,x+.8,y,2.98,1.47]],sole,0,.65);
   loft([[z+.60,x+.78,y,2.93,1.44],[z+1.13,x+.79,y,2.86,1.48],[z+1.78,x+.05,y,1.71,1.24],[z+2.32,x-.25,y,1.17,.99]],shoe,2,.80);
   loft([[z+1.54,x-.2,y,1.30,1.22],[z+2.44,x-.25,y,1.5,1.36],[4.5+lift*.38,knee,side*3.19,1.63,1.52],[6.10+bob,hip+.24,side*2.62,1.85,1.70],[7.67+bob,hip,side*2.39,1.80,1.64]],pants);
  }
  const W= lady?.91:kid?.91:1;
  loft([[5.80+bob,-.64,0,2.25,3.25*W],[7.14+bob,-.77,0,3.02,4.24*W],[8.20+bob,-.71,0,2.77,3.89*W]],pants,0,.73);
  loft([[6.93+bob,-.86,0,2.73,4.25*W],[7.27+bob,-.83,0,3.08,4.60*W],[8.51+bob,-.52,0,2.89,4.15*W],[10.17+bob,-.24,0,3.25,5.18*W],[11.43+bob,-.42,0,2.75,5.89*W],[12.24+bob,-.60,0,2.03,4.35*W],[12.57+bob,-.22,0,1.59,2.31]],shirt,0,.74);
  if(hero||cop||p.type==='owner'){for(const s of [-1,1])loft([[10.52+bob,2.43,s*1.3,.27,.28],[11.61+bob,2.06,s*1.66,.66,.64],[12.22+bob,.85,s*1.71,.82,.67]],mul(shirt,s<0?1.21:.76),0,.85);}
  for(const s of [-1,1]){
   const swing=-walk*s*(armed?.18:1),sx=-.03,sy=s*5.10*W,ex=armed?3.6:1.6+2.1*swing,ey=s*(armed?5.58:6.12)*W,hx=armed?7.10:1.4+4.8*swing,hy=s*(armed?2.55:6.36)*W,hz=(armed?9.04:5.80)+bob;
   const sh=[sx,sy,11.0+bob],el=[ex,ey,8.48+bob],wr=[hx,hy,hz+.12];joint(sh,el,1.85,1.5,shirt);joint(el,wr,1.46,1.09,mul(shirt,.93));
   loft([[hz-.83,hx+.30,hy, .83,.72],[hz-.43,hx+.38,hy,1.27,1.13],[hz+.10,hx+.26,hy,1.37,1.15],[hz+.70,hx,hy,.88,.88]],skin,1);
  }
  // Retain the native held silhouette. Visual-only: no hitboxes, timing or game values are touched.
  if(armed){const long=['rocket','flamer','shotgun'].includes(p.weapon),tip=long?17.2:12.8;
   loft([[8.58+bob,(5+tip)/2,0,(tip-5)/2,long?.95:.72],[9.35+bob,(5+tip)/2,0,(tip-5)/2,long?1.21:.84],[9.69+bob,(5.4+tip)/2,0,(tip-5.4)/2,long?1.02:.63]],[45,47,52],2,.24);}
  loft([[11.72+bob,.58,0,1.74,1.73],[13.55+bob,.94,0,1.85,1.78]],mul(skin,.85),1);
  // Chin, jaw, cheeks and forehead are independently authored; avoid concentric circles on shoulders.
  loft([[12.93+bob,2.12,0,1.32,1.50],[13.32+bob,1.98,0,2.05,2.09],[14.29+bob,1.62,0,2.84,2.54],[15.54+bob,1.32,0,3.18,2.91],[16.72+bob,1.05,0,3.14,2.80],[17.29+bob,.86,0,2.53,2.40]],skin,1,.84);
  loft([[14.19+bob,4.12,0,.45,.47],[14.91+bob,4.63,0,.74,.59],[15.57+bob,4.24,0,.43,.36]],skin,1);
  for(const s of [-1,1])loft([[14.39+bob,.64,s*2.76,.41,.30],[15.07+bob,.82,s*2.87,.66,.53],[15.86+bob,.53,s*2.71,.47,.37]],mul(skin,.92),1);
  if(lady)loft([[10.4+bob,-2.95,0,.90,1.62],[12.02+bob,-3.1,0,1.35,2.49],[14.18+bob,-2.82,0,1.8,2.72],[16.91+bob,-1.94,0,2.08,2.71]],hair,3);
  const h=cop?[27,38,65]:p.type==='hench'?[30,31,34]:hair;
  loft([[15.60+bob,-.93,0,2.43,2.73],[16.12+bob,-.47,0,3.30,3.03],[16.84+bob,.30,0,3.45,3.25],[17.80+bob,.28,0,3.11,2.96],[18.55+bob,-.05,0,1.81,1.98],[18.75+bob,-.24,0,.97,1.04]],h,3,.88);
  if(cop){loft([[16.36+bob,2.5,0,2.55,2.9],[16.76+bob,2.54,0,2.54,2.91],[17.05+bob,2.34,0,1.7,2.11]],[26,31,50],2,.77);loft([[17.16+bob,3.39,0,.39,.61],[17.83+bob,3.03,0,.40,.65]],[190,152,69],2);}
  g.putImageData(im,0,0);return canvas;
 }
 function image(p,k){let c=cache.get(k.key);if(c)return c;c=bake(p,k);if(cache.size>=CAP)cache.delete(cache.keys().next().value);cache.set(k.key,c);return c;}
 function draw(g,p,t,atlas){const k=describe(p,t,atlas),im=image(p,k);g.save();g.rotate(-k.ang);g.drawImage(im,-24,-24,48,48);g.restore();}
 return {describe,image,draw};
})();