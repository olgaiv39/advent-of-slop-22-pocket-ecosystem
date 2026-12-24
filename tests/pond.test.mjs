import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAction, createPond, lightAt, scenarioIds, seasonIds, stepPond } from '../src/pond.ts';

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
