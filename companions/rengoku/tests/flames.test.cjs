'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {World,flames,species}=require('../src/engine');
const fire=require('../src/flames');
const {createCanvas}=require('@napi-rs/canvas');
const names=Object.keys(flames),quiet={frequency:'off'};
const snapshot=w=>JSON.parse(JSON.stringify(w.snapshot()));

test('all eight opponents have a distinct four-hit effect sequence, continuous through contact',()=>{
  const sequences=new Set();
  for(const id of Object.keys(species)){
    const w=new World(quiet,960,530);
    w.summon(id);
    const hits=[];
    for(let i=0;i<1600 && w.battle;i++){
      const before=w.flame;
      w.step(1/60);
      if(!w.takeEvents().some(e=>e.type==='impact'))continue;
      assert.equal(before.id,w.flame.id);
      assert.ok(w.flame.progress>=.54 && w.flame.progress<.57);
      const other=new World(quiet,395,400);
      assert.ok(other.restore(snapshot(w)));
      assert.deepEqual(other.flame,w.flame);
      hits.push(w.flame.id);
    }
    assert.equal(w.battle,null);
    assert.equal(new Set(hits).size,4);
    sequences.add(hits.join('/'));
  }
  assert.equal(sequences.size,8);
});

test('the Dojo reel plays all five in order, hands off mid-effect and returns to patrol',()=>{
  let w=new World(quiet,970,550);
  assert.ok(w.perform('showcase'));
  const played=[];
  for(let i=0;i<620 && w.demo;i++){
    w.step(1/60);
    if(w.flame && played.at(-1)!==w.flame.id)played.push(w.flame.id);
    if(i===274){
      const copy=new World(quiet,320,540);
      assert.ok(copy.restore(snapshot(w)));
      assert.deepEqual(copy.flame,w.flame);
      w=copy;
    }
  }
  assert.deepEqual(played,names);
  assert.equal(w.demo,null);
  assert.equal(w.flame,null);
  assert.equal(w.hero.y,w.ground);
  assert.ok(w.summon('moth'));
  assert.equal(w.perform('showcase'),false);
});

test('each attack works alone and click rotation respects motion and flame limits',()=>{
  const w=new World(quiet,370,540);
  for(const id of names){
    w.hero.x=w.width-80;
    assert.ok(w.perform(id));
    for(let i=0;i<49;i++)w.step(1/60);
    assert.equal(w.hero.direction,-1);
    assert.equal(w.flame.id,id);
    w.apply({fx:'off'});assert.equal(w.flame,null);
    w.apply({fx:'subtle'});assert.equal(w.flame.id,id);
    w.setReduced(true);assert.equal(w.flame,null);
    w.setReduced(false);
  }
  for(const options of [{fx:'off'},{fx:'full',motion:'gentle'}]){
    w.apply(options);
    assert.equal(w.perform('showcase'),false);
    for(let k=0;k<17;k++){
      assert.ok(w.perform());
      assert.ok(!names.includes(w.demo.move));
    }
  }
});

test('five distinct fire silhouettes evolve with time and remain deterministic across redraws',()=>{
  const c=createCanvas(400,280).getContext('2d');
  function frame(id,progress,level){
    c.clearRect(0,0,400,280);
    for(const front of [false,true]){
      c.save();c.translate(190,240);
      fire.draw(c,{id,progress},level,front);
      c.restore();
    }
    const data=c.getImageData(0,0,400,280).data;
    let ink=0;
    for(let i=3;i<data.length;i+=4)if(data[i]>90)ink++;
    return ink;
  }
  const shapes=new Set();
  for(const id of names){
    const peak=frame(id,.54,'full');
    shapes.add(peak);
    assert.ok(peak>1500);
    assert.ok(frame(id,.54,'subtle')<peak);
    assert.equal(frame(id,.54,'off'),0);
    assert.equal(frame(id,1,'full'),0);
    assert.notEqual(frame(id,.32,'full'),peak);
    assert.equal(frame(id,.54,'full'),peak);
  }
  assert.equal(shapes.size,5);
});
