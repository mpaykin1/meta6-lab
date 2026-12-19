// Artifact-only rejection check. Passing is NOT object ownership acceptance.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const files=process.argv.slice(2);assert.equal(files.length,3,'Pass present, hidden, recovery native PNGs');
const buffers=await Promise.all(files.map(file=>readFile(file)));
const images=buffers.map((bytes,i)=>{
  assert.ok(bytes.length>=24&&bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a','Invalid native PNG '+files[i]);
  const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);assert.ok(width>0&&height>0);
  return {file:files[i],bytes:bytes.length,width,height,sha256:createHash('sha256').update(bytes).digest('hex')};
});
const sameDimensions=images.every(p=>p.width===images[0].width&&p.height===images[0].height);
const exactRecovery=buffers[0].equals(buffers[2]),hiddenHadEffect=!buffers[0].equals(buffers[1]);
const valid=sameDimensions&&exactRecovery&&hiddenHadEffect;
console.log(JSON.stringify({valid,sameDimensions,exactRecovery,hiddenHadEffect,images,ownershipGate:'UNVERIFIED'}));
if(!valid)process.exitCode=1;
