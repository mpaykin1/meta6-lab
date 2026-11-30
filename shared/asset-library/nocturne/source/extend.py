import json,math,io,base64
from pathlib import Path
import numpy as np,trimesh
from PIL import Image,ImageDraw
from numba import njit
P=Path(__file__).resolve().parent;A=P/'assets';C=np.array([225,215,184]);rng=np.random.default_rng(91)
old=(P/'build.py').read_text();exec(old[old.index('def col('):old.index('models=[]')]);exec(old[old.index('@njit(cache=True)'):old.index('def export(m):')].replace('@njit(cache=True)','@njit(cache=False)'));
# Author sculpted cross sections with noncircular anatomy and fabric folds. Every source and sprite section derives from these profiles.
def ring_profile(m,profiles,v=.65,fold=0,seg=48,part='b',samples=48):
 p=np.array(profiles,float); yy=np.linspace(p[0,0],p[-1,0],samples+1); ang=np.linspace(0,math.tau,seg,endpoint=False)
 def ring(y):
  x,z,rx,rz=[np.interp(y,p[:,0],p[:,i]) for i in range(1,5)];u=(y-p[0,0])/max(.001,p[-1,0]-p[0,0]);f=1+fold*(.6*np.sin(ang*11+u*4)+.28*np.cos(ang*17-u*3));return [(x+rx*math.cos(a)*q,y,z+rz*math.sin(a)*q) for a,q in zip(ang,f)]
 for i in range(samples):
  a,b=ring(yy[i]),ring(yy[i+1]); mid=ring((yy[i]+yy[i+1])/2)
  for j in range(seg):k=(j+1)%seg;m.q(a[j],a[k],b[k],b[j],v*(.68+.28*max(0,math.cos(ang[j]-1.0))+.10*math.sin(ang[j]*11+i*.11)),part)
  if part=='b':m.layers.append((yy[i],yy[i+1],[(x,z) for x,y,z in mid]))
 for y,flip in [(yy[0],True),(yy[-1],False)]:
  a=ring(y);c=tuple(np.mean(a,axis=0));
  for j in range(seg):k=(j+1)%seg;m.tri(c,a[k] if flip else a[j],a[j] if flip else a[k],v*.8,part)
def limb(m,a,b,widths,v=.7,seg=20,crease=.035):
 a=np.array(a,float);b=np.array(b,float);d=(b-a)/np.linalg.norm(b-a);u=np.cross(d,[0,0,1]);u=np.cross(d,[1,0,0]) if np.linalg.norm(u)<.05 else u;u/=np.linalg.norm(u);w=np.cross(d,u);angs=np.linspace(0,math.tau,seg,endpoint=False);rs=[]
 for i,(f,rx,rz) in enumerate(widths):rs.append([tuple(a+(b-a)*f+(u*math.cos(t)*rx+w*math.sin(t)*rz)*(1+crease*math.cos(5*t+i*.4))) for t in angs])
 for i,(r,s) in enumerate(zip(rs,rs[1:])):
  for j in range(seg):k=(j+1)%seg;m.q(r[j],r[k],s[k],s[j],v*(.66+.32*max(0,math.cos(angs[j]-.8))+.06*math.sin(5*angs[j]+i)))
 for r in [rs[0],rs[-1]]:
  c=np.mean(r,0)
  for j in range(seg):m.tri(c,r[j],r[(j+1)%seg],v*.75)

def sculpt_head(m,y,x=0,z=0,k=1,v=.70,statue=False):
 p=[(0,0,0,.07,.075),(.045,0,.01,.087,.086),(.095,0,.0,.104,.099),(.16,0,-.005,.106,.103),(.22,0,-.014,.095,.096),(.255,0,-.020,.060,.065),(.265,0,-.02,.012,.02)]
 ring_profile(m,[(y+a*k,x+b*k,z+c*k,d*k,e*k) for a,b,c,d,e in p],v,0.02,32,'d',18)
 # Brow, nose wedge, cheeks, lower lip and layered hair, all real mesh details.
 def pt(a,b,c):return (x+a*k,y+b*k,z+c*k)
 for sign in (-1,1):
  m.beam(pt(sign*.025,.163,.092),pt(sign*.073,.165,.079),.012*k,v*.68);m.beam(pt(sign*.032,.147,.096),pt(sign*.067,.147,.087),.006*k,v*.29)
  limb(m,pt(sign*.097,.10,0),pt(sign*.10,.16,0),[(0,.018*k,.014*k),(.5,.020*k,.015*k),(1,.009*k,.009*k)],v*.78,12)
 m.tri(pt(-.022,.155,.098),pt(.022,.155,.098),pt(0,.099,.132),v*.94);m.tri(pt(-.022,.155,.098),pt(0,.099,.132),pt(-.021,.093,.096),v*.76);m.tri(pt(.022,.155,.098),pt(.021,.093,.096),pt(0,.099,.132),v*.68);m.beam(pt(-.030,.070,.086),pt(.030,.070,.086),.007*k,v*.49)
 for j in range(12):
  a=math.tau*j/12;limb(m,pt(.09*math.cos(a),.22,.08*math.sin(a)-.014),pt(.07*math.cos(a),.255,.06*math.sin(a)-.018),[(0,.022*k,.017*k),(.5,.023*k,.015*k),(1,.012*k,.012*k)],v*(.72 if statue else .38),10)

def export_static(m,N=64,S=128,scale=76,base=.25):
 d=A/m.id;d.mkdir(exist_ok=True);ts=m.b+m.d;verts=np.array([t[i] for t in ts for i in range(3)]);mn=verts.min(0);mx=verts.max(0);ys=mn[1]+(np.arange(N)+.5)*(mx[1]-mn[1])/N;sheet=Image.new('RGBA',(S*8,S*math.ceil(N/8)));non=0;slab=M(m.id);step=(mx[1]-mn[1])/N
 for i,y in enumerate(ys):
  im=Image.new('RGBA',(S,S));dr=ImageDraw.Draw(im)
  for lo,hi,poly in m.layers:
   if lo<=y<hi:
    dr.polygon([((x-mn[0])/max(mx[0]-mn[0],.0001)*(S-1),(z-mn[2])/max(mx[2]-mn[2],.0001)*(S-1)) for x,z in poly],fill=tuple(col(base).astype(int))+(255,));slab.prism(poly,mn[1]+i*step,mn[1]+(i+1)*step,base)
  non+=bool(im.getbbox());sheet.paste(im,(i%8*S,i//8*S))
 m.slice_mesh=slab.b;sheet.save(d/'stack.png',optimize=True);(d/'stack.json').write_text(json.dumps(dict(slice_count=N,nonempty=non,bounds=[mn.tolist(),mx.tolist()],grid=[S,S],centers=ys.tolist(),axes='Y-up, XZ slices',atlas='stack.png')));m.glb(ts,d/'full.glb');m.glb(m.d,d/'detail.glb');im,o,l=render(m,scale=scale);im.save(d/'preview.png');return dict(img=uri(im),w=im.width,h=im.height,origin=o,scale=scale,lights=l,slices=N,nonempty=non,bounds=[mn.tolist(),mx.tolist()],triangles=len(ts))
R=json.loads((P/'new.json').read_text());
# CITY-01: classical draped figure, asymmetric stance, crown rays, tablet and raised torch. Designed as a new reconstruction, not exact scanned statue.
m=M('CITY-01');ring_profile(m,[(0,-.02,0,.53,.34),(.15,-.02,0,.54,.35),(.55,.03,0,.48,.30),(1.0,.08,-.02,.39,.25),(1.5,.10,-.02,.33,.24),(1.98,.04,-.015,.37,.24),(2.28,0,0,.45,.21),(2.52,-.05,0,.42,.20),(2.66,-.03,0,.29,.17),(2.72,0,0,.14,.13)],.57,.13,64,'b',96)
# Deep robe folds run along hem and across torso, with independently sculpted edges.
for j in range(19):
 a=math.tau*j/19;pts=[]
 for y,rx,rz,cx in [(0.06,.53,.34,-.02),(.45,.49,.31,.02),(1.0,.40,.26,.08),(1.55,.34,.25,.09),(2.0,.37,.25,.04),(2.45,.42,.21,-.04)]:
  z=rz*math.sin(a+.24*y);x=cx+rx*math.cos(a+.24*y);pts.append((x,y,z))
 for a,b in zip(pts,pts[1:]):m.beam(a,b,.020,.69)
# Wrapped fabric across left shoulder and waist, curved edges rather than body motion.
for j in range(6):
 p=[(-.38+.035*j,2.45-.06*j,.13),(-.20,2.17-.065*j,.23),(.12,1.91-.055*j,.26),(.36,1.78-.04*j,.09)]
 for a,b in zip(p,p[1:]):m.beam(a,b,.024,.76)
limb(m,(0,2.64,0),(0,2.82,0),[(0,.14,.13),(.5,.12,.11),(1,.11,.10)],.64);sculpt_head(m,2.76,k=1.45,v=.69,statue=True)
# Crown: circlet, raised rays in frontal arc, sculpted face visible below.
m.lathe([(3.06,.16),(3.10,.18),(3.15,.18),(3.17,.15)],48,.72)
for j in range(7):
 a=math.pi*j/6;root=(.17*math.cos(a),3.105+.12*math.sin(a),.025);tip=(.47*math.cos(a),3.10+.46*math.sin(a),-.04);side=np.array([-.036*math.sin(a),.036*math.cos(a),0]);r=np.array(root);m.tri(r+side,r-side,tip,.79);m.tri(r+side,tip,r-side+[0,0,-.025],.53)
# Right arm raised, flexed left arm cradles a tablet. Different radius profiles follow human anatomy.
arm=[(0,.17,.14),(.22,.16,.14),(.65,.125,.12),(1,.10,.10)];fore=[(0,.108,.10),(.35,.105,.10),(.82,.075,.07),(1,.066,.055)]
limb(m,(-.32,2.5,0),(-.58,3.03,.015),arm,.64);limb(m,(-.58,3.03,.015),(-.67,3.56,.04),fore,.70);limb(m,(-.67,3.54,.04),(-.68,3.72,.04),[(0,.07,.06),(.35,.09,.055),(1,.06,.04)],.67)
limb(m,(.33,2.48,0),(.53,2.05,.06),arm,.60);limb(m,(.53,2.05,.06),(.35,2.22,.32),fore,.65);m.box(.43,1.94,.33,.48,.65,.075,.58);m.box(.43,1.98,.374,.43,.56,.022,.69)
for j in range(4):m.beam((.30+j*.045,2.20,.392),(.32+j*.045,2.31,.40),.018,.70)
# Torch grip, ornamental cup, ribs and flame-shaped solid sculpture.
m.lathe([(3.57,.039),(3.84,.048),(3.90,.07),(3.96,.125),(4.02,.155),(4.07,.155),(4.09,.10)],48,.78,cx=-.68,cz=.04)
ring_profile(m,[(4.07,-.68,.04,.112,.10),(4.18,-.65,.04,.13,.085),(4.29,-.71,.04,.09,.07),(4.41,-.65,.04,.045,.032),(4.50,-.67,.04,.003,.003)],.92,.12,32,'d',24)
R[m.id]=export_static(m,128,192,100,.51)
# Real masonry pedestal and tiered waterfront platform.
m=M('CITY-02');
for y,w,d,h,c in [(0,2.36,2.05,.19,.17),(.19,2.17,1.88,.19,.23),(.38,1.99,1.69,.25,.26),(.63,1.68,1.47,1.90,.27),(2.53,1.83,1.58,.12,.45),(2.65,1.96,1.70,.12,.37),(2.77,1.72,1.47,.16,.33)]:m.box(0,y,0,w,h,d,c,'b');m.box(0,y+h-.035,0,w+.032,.035,d+.032,.55)
for side in (-1,1):
 z=side*.746
 for j in range(11):m.box(0,.66+j*.168,z,1.67,.012,.019,.38)
 for j in range(11):
  for x in np.arange(-.75+(j%2)*.08,.80,.17):m.box(x,.67+j*.168,z,.009,.155,.022,.37)
 for x in (-.73,.73):m.box(x,.65,z,.078,1.87,.058,.49)
 for x in (-.39,.39):m.box(x,1.28,z,.25,.58,.035,.085);m.box(x,1.85,z+side*.02,.30,.05,.06,.51)
 # arched central opening
 m.box(0,.63,z,.30,.72,.04,.075)
 for a,b in zip(np.linspace(0,math.pi,21),np.linspace(0,math.pi,21)[1:]):pass
 pts=[(.18*math.cos(a),1.34+.18*math.sin(a),z+side*.025) for a in np.linspace(0,math.pi,25)]
 for a,b in zip(pts,pts[1:]):m.beam(a,b,.025,.58)
R[m.id]=export_static(m,96,128,76,.26)
m=M('CITY-18');
for y,w,d,h in [(0,5.4,2.3,.16),(.16,5.2,2.1,.18),(.34,5.05,1.94,.20)]:m.box(0,y,0,w,h,d,.19,'b');m.box(0,y+h-.04,0,w+.05,.04,d+.05,.48)
for x in np.arange(-2.55,2.6,.32):m.box(x,.025,1.157,.011,.31,.019,.39);m.box(x,.54,.94,.055,.34,.055,.49)
for y in [.67,.84]:m.beam((-2.52,y,.94),(2.52,y,.94),.022,.49)
for x in [-2.42,0,2.42]:m.lathe([(.54,.075),(.58,.075),(.70,.042),(.77,.042),(.79,.068),(.83,.05)],24,.57,cx=x,cz=.86)
R[m.id]=export_static(m,64,128,76,.21)
# CITY-12 facade sign, actual lettering generated from the specified original sign words as relief meshes.
letters={'D':['110','101','101','101','110'],'E':['111','100','110','100','111'],'L':['100','100','100','100','111'],'I':['111','010','010','010','111'],'B':['110','101','110','101','110'],'A':['010','101','111','101','101'],'R':['110','101','110','101','101'],'H':['101','101','111','101','101'],'O':['010','101','101','101','010'],'T':['111','010','010','010','010']}
for name,word in [('CITY-12','DELI'),('CITY-12b','HOTEL'),('CITY-12c','BAR')]:
 m=M(name);w=len(word)*.24+.10;m.box(0,0,0,w,.35,.065,.09,'b');m.box(0,0,.035,w,.018,.022,.43);m.box(0,.33,.035,w,.018,.022,.43)
 for i,ch in enumerate(word):
  for y,line in enumerate(letters[ch]):
   for x,c in enumerate(line):
    if c=='1':m.box((i-(len(word)-1)/2)*.24+(x-1)*.055,.065+(4-y)*.047,.047,.053,.046,.025,.86)
 R[name]=export_static(m,32,96,120,.11)
# Debris uses fractured masonry geometry, wedge surfaces and joints; not particle substitutes.
m=M('FX-06');poly=[(-.19,-.11),(-.08,-.18),(.18,-.12),(.23,.07),(.03,.16),(-.16,.12)];m.prism(poly,0,.23,.34,'b');m.prism([(-.15,-.10),(.17,-.08),(.16,.09),(-.10,.09)],.23,.29,.42);m.beam((-.13,.14,.128),(.05,.04,.162),.013,.08);m.beam((.05,.04,.162),(.11,.20,.12),.011,.09);R[m.id]=export_static(m,24,96,120,.34)
# Articulated flying bird: fixed sculpted body and beak, feathered wings with separate shoulder/elbow/wrist motion.
def bird(phase,mode='flap'):
 m=M('NPC-03');ring_profile(m,[(-.11,0,0,.04,.08),(-.07,0,0,.085,.18),(0,0,0,.105,.23),(.075,0,.025,.084,.16),(.13,0,.11,.034,.060)],.52,.04,36,'b',24)
 limb(m,(0,.045,.10),(0,.135,.25),[(0,.07,.075),(.45,.065,.065),(1,.043,.043)],.62,20);limb(m,(0,.135,.25),(0,.125,.36),[(0,.043,.038),(.38,.027,.025),(1,.001,.002)],.83,14)
 for s in (-1,1):m.beam((s*.049,.15,.242),(s*.052,.148,.266),.011,.09)
 a=math.tau*phase;flap=.65*math.sin(a) if mode=='flap' else .10*math.sin(a);bend=.30+.24*math.cos(a) if mode=='flap' else .10
 for sign in (-1,1):
  shoulder=np.array([sign*.075,.03,0]);elbow=shoulder+np.array([sign*.31*math.cos(flap),.31*math.sin(flap),-.055]);wrist=elbow+np.array([sign*.26*math.cos(flap-bend),.26*math.sin(flap-bend),-.08]);tip=wrist+np.array([sign*.28*math.cos(flap-bend-.10),.28*math.sin(flap-bend-.10),-.11]);
  for start,end,sw,ew in [(shoulder,elbow,.15,.14),(elbow,wrist,.14,.10),(wrist,tip,.10,.005)]:
   # wing coverts lofted between skeletal points, individually layered feathers behind trailing edge
   a0=start+np.array([0,.015,.08]);a1=start+np.array([0,-.018,-sw]);b0=end+np.array([0,.012,.035]);b1=end+np.array([0,-.015,-ew]);m.q(a0,b0,b1,a1,.59);m.q(a1,b1,b0-[0,.026,0],a0-[0,.026,0],.46)
   for j in range(6):
    f=(j+.25)/6;p=start+(end-start)*f;d=np.array([sign*.035,-.015,-(.14+.10*f)]);q=p+d;ww=.028*(1-.30*f);m.q(p+[-ww,0,0],p+[ww,0,0],q+[ww*.35,0,0],q- [ww*.35,0,0],.70-.14*(j%2));m.beam(p,q,.006,.32)
 for j in range(7):
  x=(j-3)*.017;m.tri((x,-.01,-.14),(x+.03,-.02,-.14),(x*2.2,-.025,-.32- .02*(3-abs(j-3))),.65)
 return m
# Human body uses anatomy-specific clothing cross-sections. Limbs are independently posed, not affine sprite deformation.
def human(phase,mode='idle'):
 m=M('NPC-01');a=math.tau*phase;breath=.012*math.sin(a);lift=mode in ('lift','fall');hip= .84;shoulder=1.43+breath
 ring_profile(m,[(.78,0,0,.145,.11),(.91,0,0,.195,.13),(1.06,0,0,.167,.115),(1.20,0,0,.195,.125),(1.36+breath,0,0,.225,.135),(shoulder,0,0,.185,.11)],.64,.04,48,'b',40)
 # Shirt placket and lapels, belt, seams; head sculpted from the same scale.
 for x in (-.10,.10):m.beam((x,1.42,.09),(0,1.24,.138),.022,.83)
 m.beam((0,1.24,.138),(0,.92,.138),.012,.36);m.beam((-.18,.91,.13),(.18,.91,.13),.022,.30);m.box(0,.90,.142,.055,.042,.018,.83)
 limb(m,(0,1.42+breath,0),(0,1.53+breath,0),[(0,.067,.061),(1,.061,.056)],.67,20);sculpt_head(m,1.50+breath,k=1.05,v=.77)
 upper=[(0,.084,.078),(.22,.088,.078),(.65,.069,.066),(1,.056,.055)];lower=[(0,.061,.058),(.38,.062,.058),(.78,.046,.044),(1,.040,.037)]
 for s in (-1,1):
  ph=a+s*.9;sh=np.array([s*.202,1.36+breath,0]);
  if mode=='fall': el=sh+np.array([s*(.18+.04*math.sin(ph)),-.13,.03*math.cos(ph)]);wr=el+np.array([s*.17,-.18+.04*math.sin(ph),.045])
  elif lift: el=sh+np.array([s*(.14+.08*math.sin(ph)),-.23+.09*math.cos(ph),.055*math.sin(ph)]);wr=el+np.array([s*(.11+.09*math.cos(ph)),.20+.055*math.sin(ph),.10])
  else:el=sh+np.array([s*.055,-.29,.04*math.sin(ph)]);wr=el+np.array([-s*.025,-.25,.04+.025*math.cos(ph)])
  # enforce fixed bone lengths, then add hand with four separated fingers.
  el=sh+(el-sh)/np.linalg.norm(el-sh)*.29;wr=el+(wr-el)/np.linalg.norm(wr-el)*.255;limb(m,sh,el,upper,.57);limb(m,el,wr,lower,.58);direction=(wr-el)/np.linalg.norm(wr-el);p=wr+direction*.105;limb(m,wr,p,[(0,.04,.036),(.55,.044,.027),(1,.031,.023)],.78,16)
  for k in range(4):o=np.array([(k-1.5)*.018,0,0]);limb(m,p+o-direction*.025,p+o+direction*(.032-.003*abs(k-1.5)),[(0,.010,.009),(1,.005,.005)],.74,8)
  h=np.array([s*.102,hip,0]);knee=h+np.array([s*(.035 if lift else .009),-.385,.10+.08*math.sin(ph) if lift else .03]);knee=h+(knee-h)/np.linalg.norm(knee-h)*.39;ank=knee+np.array([s*.025,-.375,-.06+.12*math.cos(ph) if lift else -.03]);ank=knee+(ank-knee)/np.linalg.norm(ank-knee)*.40
  limb(m,h,knee,[(0,.107,.105),(.28,.105,.10),(.70,.077,.074),(1,.065,.064)],.39);limb(m,knee,ank,[(0,.069,.064),(.4,.073,.069),(.84,.050,.050),(1,.049,.048)],.42);limb(m,ank+np.array([0,-.02,-.035]),ank+np.array([0,-.055,.135]),[(0,.055,.065),(.6,.066,.052),(1,.045,.027)],.38,18)
 return m

def anim_asset(aid,fn,modes,fps,n,scale,base,ang,elev):
 d=A/aid;d.mkdir(exist_ok=True);first=fn(0,modes[0]);r=export_static(first,48,128,scale,base);r.pop('img');r.pop('origin');r.pop('lights');r['clips']={};
 # Stable pivot and canvas across every independently generated pose.
 bodybounds=np.array([t[i] for t in first.b for i in range(3)]);mn=bodybounds.min(0);mx=bodybounds.max(0);mn[1]-=.025;mx[1]+=.025;N=48;S=64;step=(mx[1]-mn[1])/N;ys=mn[1]+(np.arange(N)+.5)*step
 allframes={};allorig={};maxleft=maxright=maxtop=maxbottom=0
 for mode in modes:
  ims=[];os=[];pose_dir=d/'poses'/mode;pose_dir.mkdir(parents=True,exist_ok=True)
  for i in range(n):
   m=fn(i/n,mode);slab=M(aid);sheet=Image.new('RGBA',(S*8,S*6))
   for j,y in enumerate(ys):
    im2=Image.new('RGBA',(S,S));dr=ImageDraw.Draw(im2)
    for lo,hi,poly in m.layers:
     if lo<=y<hi:
      dr.polygon([((x-mn[0])/(mx[0]-mn[0])*(S-1),(z-mn[2])/(mx[2]-mn[2])*(S-1)) for x,z in poly],fill=tuple(col(base).astype(int))+(255,));slab.prism(poly,mn[1]+j*step,mn[1]+(j+1)*step,base)
    sheet.paste(im2,(j%8*S,j//8*S))
   sheet.save(pose_dir/f'{i:02d}_stack.png',compress_level=4);m.slice_mesh=slab.b;im,o,_=render(m,angle=ang,elev=elev,scale=scale);ims.append(im);os.append(o);maxleft=max(maxleft,o[0]);maxright=max(maxright,im.width-o[0]);maxtop=max(maxtop,o[1]);maxbottom=max(maxbottom,im.height-o[1]);m.glb(m.d,pose_dir/f'{i:02d}.glb')
  allframes[mode]=ims;allorig[mode]=os
 left,top=math.ceil(maxleft)+2,math.ceil(maxtop)+2;w=left+math.ceil(maxright)+2;h=top+math.ceil(maxbottom)+2
 for mode,ims in allframes.items():
  pages=[]
  for k in range(0,n,8):
   sh=Image.new('RGBA',(w*4,h*2));
   for j,im in enumerate(ims[k:k+8]):o=allorig[mode][k+j];sh.paste(im,(j%4*w+round(left-o[0]),j//4*h+round(top-o[1])))
   pages.append(uri(sh))
  r['clips'][mode]=dict(pages=pages,n=n,fps=fps,w=w,h=h,origin=[left,top],scale=scale)
 (d/'clips.json').write_text(json.dumps({'clips':{k:{'n':n,'fps':fps,'pose_detail_glb':f'poses/{k}/','pose_stack':f'poses/{k}/'} for k in modes},'common_body_grid':{'bounds':[mn.tolist(),mx.tolist()],'centers':ys.tolist(),'grid':[S,S],'slice_count':N}},indent=2));return r
R['NPC-03']=anim_asset('NPC-03',bird,['flap','glide'],16,16,100,.45,.35,.08)
R['NPC-01']=anim_asset('NPC-01',human,['idle','lift','fall'],16,16,92,.60,.23,.07)
(P/'new.json').write_text(json.dumps(R,separators=(',',':')));print('added',[(k,v['triangles']) for k,v in R.items() if k in ['CITY-01','CITY-02','CITY-18','CITY-12','CITY-12b','CITY-12c','FX-06','NPC-01','NPC-03']],flush=True)
