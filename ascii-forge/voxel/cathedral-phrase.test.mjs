import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createParser} from '../parser.js';
import {architectureVariant} from './cathedral-variant.mjs';
import {build} from './parts.js';

test('actual UI vocabulary and architecture selector agree on every declared cathedral form', () => {
  const ui=readFileSync(new URL('./forge-ui.js',import.meta.url),'utf8');
  const start=' const lex=',end=' const menuBtn=';
  assert.equal(ui.split(start).length,2);assert.equal(ui.split(end).length,2);
  // Execute the actual lexical setup, not a parallel hand-maintained copy of
  // its noun forms. No DOM/game setters are executed by this source fragment.
  const setup=ui.slice(ui.indexOf(start),ui.indexOf(end));
  const lexicon=JSON.parse(readFileSync(new URL('../lexicon.json',import.meta.url),'utf8'));
  const before=JSON.stringify(lexicon);
  const parse=new Function('forgeLexicon','createParser',setup+';return parsePhrase;')(lexicon,createParser);
  for(const form of ['собор','собора','собору','собором','соборе','соборы','соборов','CATHEDRAL']){
    const phrase=form==='CATHEDRAL'?'built gothic '+form:'построили готический '+form;
    const parsed=parse(phrase);
    assert.equal(parsed.entity,'city');assert.equal(parsed.action,'build');
    assert.deepEqual(parsed.properties,['gothic']);assert.deepEqual(parsed.unknown,[]);
    assert.equal(parsed.fallback,false);assert.equal(architectureVariant(phrase),'cathedral');
  }
  assert.equal(JSON.stringify(lexicon),before,'UI vocabulary must not mutate shared F2 lexicon');
  for(const phrase of ['построили готический город','built gothic city']){
    assert.equal(parse(phrase).entity,'city');assert.equal(architectureVariant(phrase),undefined);
  }
});

test('three cathedral variants differ in occupied coordinates, excluding material recoloring',()=>{
  const zone={cx:48,cz:39,y0:20,w:26,d:28,h:43};
  for(const properties of [[],['small'],['giant']]){
    const coordinates=new Set();
    for(const seed of [11,12,13]){
      const result=build('city',properties,'build',seed,zone,{variant:'cathedral'});
      coordinates.add(result.cells.map(cell=>cell.slice(0,3).join(',')).sort().join(';'));
    }
    assert.equal(coordinates.size,3,`actual coordinate geometry repeats for ${properties}`);
  }
});
