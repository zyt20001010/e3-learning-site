// Application integration against a small DOM/storage test double, not a browser/layout test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {emptyProgress,emptyRecord,exportBackup,parseBackup,STORAGE_KEY} from '../js/progress.js';

test('direct point entry, reading depths, edits and navigation preserve existing course records',async()=>{
  const initial=emptyProgress();initial.depth='B';initial.records.jepa=emptyRecord();initial.records.jepa.note='旧课程笔记';initial.records.jepa.checks.B={read:true,compute:true,explain:true};
  const map=new Map([[STORAGE_KEY,exportBackup(initial)],['yanting-execution-e3-v1','original E3 sentinel']]);
  const listeners={},windowListeners={},elements=new Map();
  const fakeElement=()=>({innerHTML:'',textContent:'',hidden:false,value:'',dataset:{},style:{},classList:{toggle(){},add(){},contains(){return false;}},setAttribute(){},removeAttribute(){},querySelectorAll(){return [];},querySelector(){return null;},addEventListener(){},focus(){},scrollIntoView(){}});
  for(const key of ['#main','#sidebar-curriculum','.depth-switch','#storage-alert','#notice','#priority','#search','#note-status','#repeat-result','.skip'])elements.set(key,fakeElement());
  const depthButtons=['A','B','C'].map(depth=>({...fakeElement(),dataset:{depth}}));
  let hash='#concept/stop-gradient';
  const location={get hash(){return hash;},set hash(v){hash=v.startsWith('#')?v:'#'+v;},href:'http://example.invalid/research/'};
  const saved={};
  const globals={
    document:{querySelector(selector){if(selector==='#main h1'){const m=elements.get('#main').innerHTML.match(/<h1>(.*?)<\/h1>/s);return m?{textContent:m[1]}:null;}return elements.get(selector)||null;},querySelectorAll(selector){return selector==='[data-depth]'?depthButtons:[];},addEventListener(event,fn){(listeners[event]??=[]).push(fn);},getElementById(){return null;},title:''},
    window:{localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},addEventListener(event,fn){(windowListeners[event]??=[]).push(fn);},scrollTo(){}},
    location,
    history:{replaceState(a,b,url){location.hash=url;}},
    fetch:async path=>({
      ok:true,
      json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8')),
      text:()=>readFile(new URL('../'+path,import.meta.url),'utf8')
    }),
    setTimeout:()=>0,clearTimeout:()=>{}
  };
  for(const [key,value] of Object.entries(globals)){saved[key]=Object.getOwnPropertyDescriptor(globalThis,key);Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});}
  const fire=async(event,target)=>{for(const fn of listeners[event]||[])await fn({target,preventDefault(){}});};
  const click=dataset=>fire('click',{dataset,hasAttribute(){return false;},closest(){return this;}});
  const state=()=>parseBackup(map.get(STORAGE_KEY));
  const html=()=>elements.get('#main').innerHTML;
  const navigate=async path=>{location.hash=path;for(const fn of windowListeners.hashchange||[])await fn();};
  try{
    await import('../js/app.js?integration=atomic');
    assert(html().includes('<h1>停止梯度</h1>'),'direct entry renders without prerequisites');
    assert(html().includes('data-check-depth="A"'),'a new point opens at quick depth even if old courses used B');
    assert(!html().includes('source-extract'));assert.equal(state().depth,'B');
    await fire('change',{dataset:{check:'compute',node:'atom-stop-gradient',checkDepth:'A'},checked:true});
    await fire('input',{dataset:{note:'atom-stop-gradient'},value:'独立知识点笔记 <script>示例</script>'});
    await click({star:'atom-stop-gradient'});await click({review:'atom-stop-gradient'});
    assert(state().records['atom-stop-gradient'].checks.A.compute);assert(!state().records['atom-stop-gradient'].checks.B.compute);
    assert(state().records['atom-stop-gradient'].star);assert(state().records['atom-stop-gradient'].review);
    assert.deepEqual(state().records.jepa,initial.records.jepa);
    await click({depth:'B'});assert(location.hash.includes('depth=B'));assert(html().includes('source-extract'));
    await click({depth:'C'});assert(html().includes('data-check-depth="C" disabled'));
    await navigate('#lesson/jepa');assert(html().includes('旧课程笔记'));assert(html().includes('这些知识点可独立学习'));
    elements.get('#search').value='detach';
    await fire('submit',{id:'search-form'});assert(location.hash.includes('knowledge?q=detach'));assert(html().includes('href="#concept/stop-gradient"'));
    await fire('change',{id:'priority',value:'P0'});assert(location.hash.includes('priority=P0'));
    await navigate('#review');assert(html().includes('独立知识点笔记 &lt;script&gt;示例&lt;/script&gt;'));assert(html().includes('旧课程笔记'));
    for(const [path,text] of [['#mechanisms/aggregation','加权聚合'],['#problems/train-model','不清楚梯度和参数怎样更新'],['#papers/i-jepa','已核对范围的相关知识点'],['#compare','横向技术对比'],['#quality','独立知识点']]){
      await navigate(path);assert(html().includes(text),path);assert(!html().includes('内容暂时无法加载'),path);
    }
    await navigate('#home');assert(html().includes('遇到一个技术点'));assert(!html().includes('已写成的基础课程'));
    assert(html().includes('跟着算一遍 · Day 1'));
    await navigate('#route');
    assert(html().includes('14 天科研专题')&&html().includes('href="#route/14"'));
    for(let day=1;day<=14;day++){
      await navigate('#route/'+day);
      assert(html().includes('data-study-day="'+day+'"'),'Day '+day+' has a guide');
      assert(html().includes('核心算例')&&html().includes('放到研究中')&&html().includes('核对答案'),'Day '+day+' follows the common reading path');
      assert(html().includes('href="#route/'+day+'?view=plan"'),'Day '+day+' links to the original daily plan');
    }
    await fire('change',{id:'study-guide-select',value:'2'});
    assert.equal(location.hash,'#route/2');
    await navigate('#route/1');
    assert(html().includes('<h1>神经网络究竟是如何学习的</h1>'));
    assert(html().includes('data-day-one-lab="line"')&&html().includes('data-day-one-lab="rate"'));
    assert(html().includes('0.045')&&html().includes('3.92')&&html().includes('day-one-practice'));
    assert(html().includes('def central_difference'));
    assert(html().includes('<details class="study-guide-extra">'));
    await navigate('#route/1?section=day-one-shape');
    assert(html().includes('<details class="study-guide-extra" open>'),'existing links open the matching supplemental section');
    await navigate('#route/1?view=plan');assert(html().includes('维度与矩阵乘法'));
    await navigate('#route/2?view=plan');assert(html().includes('卷积核、通道与权重共享'));
    await navigate('#concept/backpropagation?depth=B');
    assert(html().includes('从损失倒推四个梯度')&&html().includes('在专题算例中展开'));
    await navigate('#concept/convolution-kernel');
    assert(html().includes('#route/2?section=day-2-sensor-convolution'));
    await navigate('#concept/term-102ca5126493');
    assert(html().includes('#route/1?section=day-one-update'));
    await navigate('#tree/E');
    assert(html().includes('相关专题算例'));
    await navigate('#curriculum'); assert(html().includes('十二项长期能力'));
    for(const id of ['101','102','201','202','203','204','301','302','303','304','401','402','501','601']){
      await navigate('#syllabus/'+id); assert(html().includes('href="#seminar/'+id+'"'));
      await navigate('#seminar/'+id); assert(html().includes('核对答案') && html().includes('data-tex='));
    }
    for(let day=1;day<=14;day++){
      await navigate('#route/'+day);
      assert(html().includes('本日研究练习') && html().includes('查看研究练习解答'));
      assert(html().includes('data-note="route-day-'+day+'"') && html().includes('../#guide-'));
    }
    await fire('input',{dataset:{note:'route-day-8'},value:'测量更新改变了条件均值'});
    await navigate('#review'); assert(html().includes('短线研究练习记录') && html().includes('测量更新改变了条件均值'));
    await navigate('#route/8?view=plan'); assert(html().includes('#route/8?section=day-8-research-task'));
    const shared=JSON.parse(await readFile(new URL('../content/shared-structures.json',import.meta.url),'utf8'));
    await navigate('#structures');assert(html().includes('最粗的精确划分'));
    for(const c of shared.cases){
      await navigate('#structures/'+c.id);
      assert(html().includes(c.quiz.answer) && html().includes(c.readings[0].url),c.id);
      for(const day of Object.keys(c.short)){
        await navigate('#route/'+day);
        const prompt=c.short[day].prompt.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
        assert(html().includes(prompt) && html().includes('href="#structures/'+c.id+'"'));
        if(c.short[day].core) assert(html().includes('data-case="'+c.id+'"'));
      }
    }
    await navigate('#structures/deployment-risk');
    assert(html().includes('id="repeat-depth"') && html().includes('0.440'));
    for(const [depth,outcome] of [['1','0.500'],['3','0.176'],['2','0.280']]){
      await fire('change',{id:'repeat-depth',dataset:{},value:depth});
      const output=elements.get('#repeat-result').innerHTML;
      assert(output.includes(outcome) && output.includes('75%') && output.includes('25%'));
    }
    await navigate('#knowledge?q=RecurSciBench');assert(html().includes('href="#structures/deployment-risk"'));
    await navigate('#library?q=uncertainty-calibrated');assert(html().includes('uncertainty-calibrated optimizers'));
    await navigate('#lesson/jepa');assert(html().includes('href="#structures/representation"'));
    await navigate('#knowledge?q=SIGReg');assert(html().includes('href="#structures/representation"'));
    await navigate('#mechanisms/decision');assert(html().includes('href="#structures/decision"'));
    await navigate('#library?q=LeJEPA');assert(html().includes('When Does LeJEPA Learn a World Model?'));
    await navigate('#structures/missing');assert(html().includes('未找到这个算例'));
    await navigate('#intake/mhc'); assert(html().includes('课堂算例') && html().includes('核对答案'));
    await navigate('#library?q=Hochreiter'); assert(html().includes('Flat Minima'));
    await navigate('#lesson/attention'); assert(html().includes('先预测，再核对'));
    await navigate('#audit?course=302'); assert(html().includes('逐项覆盖清单') && html().includes('第 1 /'));
    await navigate('#concept/residual-connection'); assert(html().includes('#seminar/301') && html().includes('知识档案'));
    await fire('change',{dataset:{competency:'atom-residual-connection'},value:'L2'});
    const assessed=state(); assert.equal(assessed.answers['level-atom-residual-connection'].selected,2);
    await navigate('#standards'); assert(html().includes('我的掌握记录') && html().includes('残差连接'));
    await navigate('#concept/residual-connection'); assert(html().includes('value="L2" selected'));
    await fire('change',{dataset:{competency:'atom-residual-connection'},value:''});
    await navigate('#standards'); assert(!html().includes('我的掌握记录'));
    await navigate('#knowledge?q=CS+312'); assert(html().includes('#intake/cs312'));
    assert.equal(map.get('yanting-execution-e3-v1'),'original E3 sentinel');
    assert.equal(state().depth,'B','atom depth selection leaves the legacy course preference intact');
  }finally{for(const [key,descriptor] of Object.entries(saved)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}
});
