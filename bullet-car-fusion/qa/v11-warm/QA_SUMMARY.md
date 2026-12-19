# V11 scoped acceptance: warm and varied audio + inherited V10 art

Exact tested integrated HTML:
`7b6443c0fb364e6de314ef98dd0f4b2daf68ddf73c58ceba0a2319931c8db9a0`,
3,206,230 bytes, Git blob `3d147df4c3606047e4a500b139cc4580f5eff219`.
Sound-only comparison exact SHA-256
`d081e73c33b9b517caad4ffcb082058dc9c22727291af0939e67a57d12bca4e8`, separately retained.

## Measured playback

All three exact builds cold-opened in offline Chromium and recorded actual 44.1 kHz WebAudio playback after the final compressor. The audio runs render a real initial WebGL frame, then suppress draw submissions for the sequential sound measurement only to avoid GPU contention; timers, event logic, native input and actual WebAudio synthesis were not substituted. Rendering itself was tested independently without this audio-QA acceleration on the same V11 bytes.

| Indicator | V09 | Warm only on V09 | V11 warm + V10 art |
|---|---:|---:|---:|
| Idle scene spectral centroid | 128.45 Hz | 56.35 Hz | 54.44 Hz |
| Idle energy above 2 kHz | 0.816% | 0.006% | 0.005% |
| Worst recorded peak | -6.59 dBFS | -7.21 dBFS | -6.77 dBFS |
| Clipped samples | 0 | 0 | 0 |
| Three actual door opens, filter cutoff | 400 / 400 / 400 Hz | 358.20 / 351.31 / 354.10 Hz | 358.20 / 351.31 / 354.10 Hz |

Native button/key actions tested on exact integrated bytes: doors repeatedly; all five weapons consumed real ammunition with their own distinct profile; original clinger fixture caused an actual jam; firing while jammed did not spend a round or earn a shot; holding R cleared it; native menu paused audio; mute produced exactly zero sampled output and unmute restored sound. No additional or artificial gameplay sounds were turned on for these tests. The authored score is retained, not a replacement soundtrack. No isolated PCM claims for each individual category of monster/audio, every weather, the reload completion cue, or subjective playback on a phone.

## Exact integrated runtime, normal WebGL2 draw

* 676×440 desktop, cold local offline. Ordinary stops allow E, moving and paused do not. Walking >3.45 m from the truck blocks instant return, then real return through the same door; original ammo reserve unchanged.
* Existing cache fixture only established crate availability. Actual walk and interaction rejected remote E, showed the selected existing nearby crate marker, opened one crate via E and removed the opened crate's focus. Adjacent native control and marker frames were captured with alpha 0 and 0.348 on the same crate (projected movement <1.3 px); no whole-frame pixel metric is used because camera and atmosphere remain live.
* No HTTP or JS errors across all recorded tests. Source integration is byte-reproducible and both art/audio patch orders commute. Neither the rest of the campaign nor physical iPhone are certified by this pass.
