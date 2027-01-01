import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAction, createPond, lightAt, scenarioIds, seasonIds, stepPond } from '../src/pond.ts';
import { PondPlayback } from '../src/playback.ts';

test('fixed steps replay all pond scenarios and keep state within physical display bounds',()=>{
  function replay(scenario,season){
    const pond=createPond(scenario,season);
    for(let i=0;i<288;i++){
      if(i===40)applyAction(pond,'runoff');
      if(i===90)applyAction(pond,'aerate');
      if(i===170)applyAction(pond,'plant');
      stepPond(pond,1/6);
      for(const field of ['algae','nutrients','plants','detritus','sediment','fish','grazers']){
        assert.ok(pond[field]>=0&&pond[field]<=1,field);
      }
      assert.ok(pond.oxygen>=0&&pond.oxygen<=15);
      assert.ok(Number.isFinite(pond.temperature));
    }
    return pond;
  }
  for(const scenario of scenarioIds)for(const season of seasonIds){
    assert.deepEqual(replay(scenario,season),replay(scenario,season));
  }
});

test('night light falls to zero and interventions change their intended variables',()=>{
  for(const season of seasonIds){
    assert.equal(lightAt(2,season),0);
    assert.ok(lightAt(12,season)>.5);
  }
  const pond=createPond('restoration','summer');
  const control=structuredClone(pond);
  applyAction(pond,'aerate');
  stepPond(pond,.5);
  stepPond(control,.5);
  assert.ok(pond.oxygen>control.oxygen);
  const target=pond.plantTarget;
  applyAction(pond,'plant');
  assert.ok(pond.plantTarget>target);
});

test('bounded daily integration agrees with repeated grid steps and stays finite', () => {
  const batched = createPond('restoration','winter');
  batched.weather = 'rain';
  applyAction(batched, 'aerate');
  const separate = structuredClone(batched);
  stepPond(batched, 24);
  for (let i=0; i<480; i++) stepPond(separate, .05);
  assert.deepEqual(batched, separate);
  assert.ok(batched.temperature > 0 && batched.activity >= 0 && batched.activity <= 1);
  for (const number of Object.values(batched).filter(x=>typeof x==='number')) assert.ok(Number.isFinite(number));
});

test('aeration has a precise expiry within a simulation step', () => {
  const split = createPond('restoration');
  split.aeration = .0125;
  const automatic = structuredClone(split);
  stepPond(automatic, .05);
  stepPond(split, .0125);
  stepPond(split, .037500000000000006);
  assert.deepEqual(automatic, split);
  assert.equal(automatic.aeration, 0);
});

test('oxygen reads starting activity in a simultaneous Euler step', () => {
  const high = createPond('restoration');
  const low = structuredClone(high);
  high.activity = 1;
  low.activity = 0;
  const fish = low.fish;
  stepPond(high,.05);
  stepPond(low,.05);
  assert.ok(Math.abs(high.oxygen - low.oxygen + .085 * fish * .05) < 1e-12);
});

test('invalid batches fail without mutating state and zero is a no-op', () => {
  const pond = createPond('morning');
  const original = structuredClone(pond);
  for (const size of [-1, NaN, Infinity, 25]) assert.throws(()=>stepPond(pond,size), RangeError);
  stepPond(pond, 0);
  assert.deepEqual(pond, original);
});

test('visible playback retains a stall without unbounded work', () => {
  const clock = new PondPlayback();
  let ticks = 0;
  const step = hours => { assert.equal(hours,.05); ticks++; };
  clock.advance(0,24,step);
  clock.advance(2500,24,step);
  assert.equal(ticks,64);
  for (let i=0;i<5;i++) clock.advance(2500,24,step);
  assert.equal(ticks,312);
});

test('playback uses the authored visible speed and excludes paused wall time', () => {
  for (const hz of [30,60,90,120,144]) {
    const clock = new PondPlayback();
    let ticks = 0;
    const step = () => { ticks++; };
    clock.advance(0,1,step);
    for(let i=1;i<=hz;i++) clock.advance(i*1000/hz,1,step);
    assert.equal(ticks,5);
    clock.suspend();
    clock.advance(10000,1,step);
    assert.equal(ticks,5);
    clock.advance(11000,8,step);
    assert.equal(ticks,46);
    clock.reset();
    clock.advance(12000,24,step);
    assert.equal(ticks,46);
  }
});

test('resume anchors the first delayed callback, and reset discards owed steps', () => {
  const playback = new PondPlayback();
  let ticks = 0;
  const step = () => { ticks++; };
  playback.resume(1000);
  playback.advance(3500,24,step);
  assert.equal(ticks,64);
  playback.reset();
  playback.resume(3500);
  playback.advance(3500,24,step);
  assert.equal(ticks,64);
  playback.advance(4500,1,step);
  assert.equal(ticks,69);
});
