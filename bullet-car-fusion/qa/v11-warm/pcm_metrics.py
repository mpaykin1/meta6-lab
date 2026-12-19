"""Quantify actual WebAudio output tapped after the native final limiter (raw Float32, no normalize).
The analysis copies quantitative evidence only; no embedded recordings or PCM are redistributed."""
import argparse, collections, itertools, json, math
from pathlib import Path
import numpy as np

def db(x):
 return round(20*math.log10(max(float(x),1e-12)),2)

def median(xs): return float(np.median(np.asarray(xs)))
def rounded(x): return round(float(x),5)

def summarize(out,first):
 p=Path(out); rep=json.loads((p/'native-audio.json').read_text()); events={}
 for name,row in rep['events'].items():
  raw=np.fromfile(p/(name+'.f32'),dtype='<f4'); hz=row['rate']; assert len(raw)==row['samples']
  if not len(raw):continue
  actual=[a for a in row['sounds'] if a['seq']>row['actionSeq'] and a['at']>=row['keydownAt']-.035]
  from_time=max(row['keydownAt'],actual[0]['at']-.018) if actual and name not in ('engine-weather','muted','unmuted') else row['startedAt']
  to_time=from_time+.42
  i0=max(0,round((from_time-row['t0'])*hz));i1=min(raw.size,round((to_time-row['t0']+.035)*hz))
  segment=raw[i0:i1] if i1-i0>hz*.08 else raw
  kernel=np.hanning(4096)
  b=np.array([np.abs(np.fft.rfft(w*kernel))**2 for w in (segment[i:i+4096] for i in range(0,len(segment)-4095,2048))])
  f=np.fft.rfftfreq(4096,1/hz)
  spec=b.mean(axis=0) if len(b) else np.abs(np.fft.rfft(segment[:4096],n=4096))**2
  total=float(spec.sum())+1e-25
  measure_variation=(name.startswith('door') or name.startswith('weapon') or name in ['reload','clinger-jam','jam-no-shot'])
  voiced_rms=np.sqrt(np.mean(segment.astype('d')**2))
  band=lambda low,high:rounded(spec[(f>=low)&(f<high)].sum()/total)
  events[name]={'length_s':round(len(raw)/hz,4),'analysis_s':round(len(segment)/hz,4),'native_peak_dbfs':db(np.max(np.abs(raw))),
                'action_rms_dbfs':db(voiced_rms),'above_2khz_energy_fraction':band(2000,hz),'centroid_hz':round(float(np.sum(f*spec)/total),2),
                'clipped_samples':int((np.abs(raw)>=.999).sum()),
                'native_starts':len(actual),'native_tone_filters':[round(z['frequency'],2) for z in actual if z['kind']=='tone' and z['frequency']] if measure_variation else [],
                'native_sample_filters':[round(z['frequency'],2) for z in actual if z['kind']=='sample' and z['frequency']] if measure_variation else []}
 return {'sha256':rep['sha256'],'native_pass':rep['pass'],'offline':not rep['network'],'errors':rep['errors'],'events':events}

def comparison(reports):
 b,c,*_=reports.values(); old=b['events']; new=c['events']; choose=[n for n in old.keys()&new.keys() if n.startswith('weapon-') or n.startswith('door-') or n in ['engine-weather','clinger-jam','reload']]
 output={}
 for n in sorted(choose):
  output[n]={key:[old[n][key],new[n][key]] for key in ('native_peak_dbfs','action_rms_dbfs','above_2khz_energy_fraction','centroid_hz')}
 out={}
 for label,data in reports.items():
  door_patterns=[data['events'][n]['native_tone_filters'] for n in sorted(data['events']) if n.startswith('door-out-')]
  out[label]={'native_peak_dbfs':max(x['native_peak_dbfs'] for n,x in data['events'].items()),'clipped_samples':sum(x['clipped_samples'] for x in data['events'].values()),
              'door_cue_filters':[r[0] for r in door_patterns if r],'exact_muted_peak_dbfs':data['events'].get('muted',{}).get('native_peak_dbfs'),
              'native_weapon_first_noise_band':{n:(x['native_sample_filters'] or [None])[0] for n,x in data['events'].items() if n.startswith('weapon-')}}
 return {'comparison_baseline_to_candidate':output,'gates':out}

if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('out');p.add_argument('baseline');p.add_argument('candidate');p.add_argument('combined',nargs='?')
 a=p.parse_args()
 reports={'baseline':summarize(a.baseline,True),'candidate':summarize(a.candidate,False)}
 if a.combined:reports['combined']=summarize(a.combined,False)
 schema={'method':'Native WebAudio post-limiter mono average, ScriptProcessor 1024 frames, actual input and gameplay. Hanning 4096, 50% overlap in available event 0.42 seconds; real output retains weather, music and simulation differences. Group summaries compare exact scope, not identical PCM.',
         'files':reports,**comparison(reports)}
 Path(a.out).write_text(json.dumps(schema,indent=2)+'\n')
 for k,v in schema['gates'].items(): print(k,v)
