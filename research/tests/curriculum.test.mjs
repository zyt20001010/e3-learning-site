import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import katex from 'katex';

const content=new URL('../content/',import.meta.url);
const read=async file=>JSON.parse(await readFile(new URL(file+'.json',content),'utf8'));
const [map,origins,seminars,optimization,oldGuides,book]=await Promise.all(
  ['curriculum-map','concept-origins','course-seminars','optimization-seminar','lesson-reading-guides','knowledge'].map(read));
const ids=new Set(book.items.map(n=>n.id));
const courseIds=new Set(map.courses.map(c=>c.id));
function source(r) {
  for(const key of ['title','authors','year','url']) assert(r[key],key+' missing in '+JSON.stringify(r));
  assert(['http:','https:'].includes(new URL(r.url).protocol));
}
test('the long-term map connects all syllabi to readings, prerequisites, tasks and an authored seminar',()=>{
  assert.equal(map.modules.length,12);
  assert.equal(courseIds.size,14);
  assert.equal(Object.keys(seminars).length+1,courseIds.size);
  assert.equal(map.levels.map(l=>l.id).join(','),'L0,L1,L2,L3,L4,L5');
  assert.equal(map.allocation.reduce((total,r)=>total+r.percent,0),100);
  assert.equal(map.intakeQuestions.length,5);
  assert.equal(map.intake.length,9);
  for(const c of map.courses) {
    assert(c.modules.length&&c.units.length&&c.assessment&&c.links.length);
    assert(c.modules.every(id=>map.modules.some(m=>m.id===id)));
    assert(c.prerequisites.every(id=>courseIds.has(id)));
    if(c.id===optimization.courseId) continue;
    const s=seminars[c.id.replace('E3 ','')];
    for(const key of ['prereq','why','slide','lecture','formula','derive','predict','code','quiz','answer','insight']) assert(s[key],c.id+': '+key);
    assert(s.pointIds.every(id=>ids.has(id)),c.id);
    assert(s.readings.length>=2);
    s.readings.forEach(source);
    katex.renderToString(s.formula,{throwOnError:true,strict:'error'});
  }
  for(const item of map.intake) {
    assert(item.id && item.pointIds.every(id=>ids.has(id)) && item.decision && item.trigger);
    assert(item.source.href.startsWith('https://') && item.teaching.answer);
  }
  assert.equal(optimization.sections.length,10);
  for(const s of optimization.sections) {
    for(const eq of s.equations||[]) katex.renderToString(eq.tex,{throwOnError:true,strict:'error'});
    for(const r of s.papers||[]) source(r);
  }
});
test('every indexed point has a file and each authored point has a reading with explicit provenance',()=>{
  assert.deepEqual(new Set(Object.keys(origins.items)),ids);
  for(const n of book.items) {
    const item=origins.items[n.id];
    assert(item.readings.length || (!n.status.quick && item.pendingReason),n.name+' lacks a reading or documented source gap');
    for(const r of item.readings) {
      source(origins.sources[r.source]);
      assert(r.focus && r.role && ['primary','exposition','background','application'].includes(r.kind),n.name);
    }
  }
  const points=new Set(map.audit.groups.flatMap(g=>g.items).filter(i=>i.href.startsWith('#concept/')).map(i=>i.id));
  assert.deepEqual(points,ids);
});
test('each original lesson gains a precise reading, a prediction to check, and a research task',async()=>{
  const files=(await readdir(new URL('lessons/',content))).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5));
  assert.deepEqual(Object.keys(oldGuides).sort(),files.sort());
  for(const [id,g] of Object.entries(oldGuides)) {
    assert(g.forecast.question && g.forecast.answer && g.project,id);
    assert(g.readings.length>=2,id);
    for(const r of g.readings) {
      source(r);
      assert(r.concept && r.role && r.focus,id);
    }
  }
});

test('every long step and short day owns a lesson, a reading, and a resolvable cross-reference when applicable',async()=>{
  const [lessons,tasks,html]=await Promise.all([read('long-route-lessons'),read('short-route-practice'),readFile(new URL('../../index.html',import.meta.url),'utf8')]);
  const steps=map.audit.groups.find(g=>g.title==='E3 主站学习步骤').items.map(s=>s.id);
  assert.deepEqual(new Set(Object.keys(lessons)),new Set(steps));
  assert.equal(new Set(Object.values(lessons).map(s=>s.example)).size,steps.length);
  const cards=new Map([...html.matchAll(/<!--e3-long-start--><section class="route-teaching" data-long-lesson="([^"]+)">([\s\S]*?)<!--e3-long-end-->/g)].map(m=>[m[1],m[2]]));
  assert.equal(cards.size,steps.length);
  for (const step of steps) {
    const lesson=lessons[step];
    for(const key of ['lecture','example','question','answer']) assert(lesson[key]?.trim(),step+' '+key);
    source(lesson.reading);assert(lesson.reading.role && lesson.reading.focus);
    assert(cards.get(step)?.includes('核对答案')&&cards.get(step).includes('对应原文'),step);
  }
  assert.deepEqual(Object.keys(tasks),Array.from({length:14},(_,i)=>String(i+1)));
  for (const [day,task] of Object.entries(tasks)) {
    for(const key of ['goal','task','prediction','answer','deliverable']) assert(task[key]?.trim(),day+' '+key);
    source(task.reading);assert(task.reading.focus && task.reading.role);
    assert(task.foundations.length && task.foundations.length<=3);
    for(const item of task.foundations) {
      assert(item.why && cards.get(item.step)?.includes('./research/#route/'+day+'?section='),item.step+' / '+day);
    }
  }
  for (const item of map.intake) {
    assert(tasks[item.placement.day] && cards.get(item.placement.step)?.includes('./research/#intake/'+item.id),item.id);
  }
});

test('shared structures resolve in both study routes, the reading library and the course inventory',async()=>{
  const [shared,lessons,days,html]=await Promise.all([read('shared-structures'),read('long-route-lessons'),read('route'),
    readFile(new URL('../../index.html',import.meta.url),'utf8')]);
  const steps=new Set(Object.keys(lessons)), knownDays=new Set(days.map(d=>String(d.day)));
  const mechanisms=new Set(book.mechanisms.map(m=>m.id)), lessonIds=new Set(Object.keys(oldGuides));
  const audited=map.audit.groups.find(g=>g.title==='跨领域数学结构');
  assert.deepEqual(audited.items.map(i=>i.href),shared.cases.map(c=>'#structures/'+c.id));
  const equations=[shared.overview.tex,shared.overview.quotient.tex];
  for (const c of shared.cases) {
    assert(c.courses.every(id=>courseIds.has(id)) && c.mechanisms.every(id=>mechanisms.has(id)));
    assert(c.lessons.every(id=>lessonIds.has(id)) && c.mapping.every(row=>row.length===c.columns.length));
    assert(Object.keys(c.short).length && Object.keys(c.long).length);
    for(const id of Object.keys(c.long)) {
      assert(steps.has(id));
      const card=html.split('data-long-lesson="'+id+'"')[1]?.split('<!--e3-long-end-->')[0];
      assert(card?.includes('./research/#structures/'+c.id),id);
    }
    assert(Object.keys(c.short).every(day=>knownDays.has(day)));
    c.readings.forEach(source);
    assert(c.quiz.prompt && c.quiz.answer);
    equations.push(...c.sections.filter(s=>s.tex).map(s=>s.tex));
  }
  for(const tex of equations) katex.renderToString(tex,{throwOnError:true,strict:'error'});
});
