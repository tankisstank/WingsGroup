import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { validate } from './extract.mjs';

const gazetteer = await readFile(new URL('./pilot-cities.tsv',import.meta.url));
const quote = 'Travel from Seoul to Busan by train if weather permits.';
const input = {title:'Fixture',itinerary:'Ngày 1\nBusan\n' + quote};
const point = name => ({name,quote:name,countryCode:'',countryQuote:''});
const leg = {from:point('Seoul'),to:point('Busan'),quote,mode:'train',transportQuote:'by train',conditions:['if weather permits']};
const manifest = changes => ({uncertainty:[],legs:[{...leg,...changes}]});

test('retains sourced places, order, day heading and weather caveat',() => {
  const verified = validate(input,manifest({conditions:['Ngày 1','if weather permits']}),gazetteer);
  assert.equal(verified.legs[0].condition,'if weather permits');
  assert.equal(verified.legs[0].day,'Ngày 1');
  assert.equal(verified.legs[0].to.name,'Busan');
});

test('rejects invented transport, omitted conditions, ambiguous names and reordered endpoints',() => {
  for (const changes of [{mode:'flight'},{conditions:[]},{from:point('Busan'),to:point('Seoul')}]) {
    assert.equal(validate(input,manifest(changes),gazetteer).state,'needs_input');
  }
  const duplicate = Buffer.concat([gazetteer,Buffer.from('999000000\tBusan\tBusan\t\t35.1\t129.2\tP\tPPL\tKR\n')]);
  assert.equal(validate(input,manifest({}),duplicate).state,'needs_input');
});
