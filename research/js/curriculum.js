/** Curriculum, research readings and evidence-based study records share the existing hash router. */
export function createCurriculum({map, shared, longLessons, shortPractice, route, stepName, origins, seminars, optimization, guides, book, esc, p, link, external, hero, table, noteEditor, getState}) {
  const courses = new Map(map.courses.map(c => [c.id, c]));
  const points = new Map(book.items.map(n => [n.id, n]));
  const inventory = map.audit.groups.flatMap(group => group.items.map(item => ({...item, group:group.title})));
  const pointInventory = new Map(inventory.filter(x => x.href.startsWith('#concept/')).map(x => [x.id,x]));
  const courseNumber = id => String(id).replace(/^E3 /,'');
  const courseHref = id => '#syllabus/' + courseNumber(id);
  const courseLink = id => link(courseHref(id), courses.get(id)?.title || id);
  const parent = '<div class="breadcrumb">'+link('#curriculum','科研能力地图')+'</div>';
  const groupLinks = links => '<div class="dependency-links">'+links.join('')+'</div>';
  const resource = ({href,url,label}) => /^https?:/.test(href || url) ? external(href || url,label) : link(href || url,label);
  const block = (title,body) => '<section class="lesson-section"><h2>'+esc(title)+'</h2>'+body+'</section>';
  const items = rows => '<ul>'+rows.map(row => '<li>'+row+'</li>').join('')+'</ul>';
  const numbered = rows => '<ol>'+rows.map(row => '<li>'+esc(row)+'</li>').join('')+'</ol>';
  const equation = (tex,description) => '<div class="equation"><div data-tex="'+esc(tex)+'"></div>'+p(description)+'</div>';
  const answer = (question,solution) => p(question)+'<details><summary>核对答案</summary>'+p(solution)+'</details>';
  const paper = r => '<li>'+(r.concept?'<strong>'+esc(r.concept)+'</strong> · ':'')+esc(r.role || '原文阅读')+'<br>'
    +external(r.url,r.title)+'<div class="small muted">'+esc(r.authors)+' · '+esc(r.year)+'</div>'+p(r.focus || r.reading)+'</li>';
  const papers = rows => '<ul class="curriculum-readings">'+rows.map(paper).join('')+'</ul>';

  function levelControl(id) {
    const selected = getState().answers['level-'+id]?.selected;
    const level = map.levels[selected]?.id || '';
    return '<label class="competency-select">我的掌握程度 <select data-competency="'+esc(id)+'"><option value="">待自评</option>'
      +map.levels.map(l => '<option value="'+l.id+'"'+(l.id===level?' selected':'')+'>'+esc(l.id+' · '+l.title)+'</option>').join('')
      +'</select></label><p class="small muted">在学习笔记中记录支持这次判断的推导、实验、反例或作品。'+link('#standards','查看六级自评依据')+'</p>';
  }

  const dayTitle=day=>route.find(item=>item.day===day)?.title || '科研专题';
  const dayHref=day=>'#route/'+day+'?section=day-'+(day===1?'one':day)+'-research-task';
  function routePair(ref) {
    return p(ref.why)+groupLinks([link('../#guide-'+ref.step,'长线 '+ref.step+' · '+stepName(ref.step)),
      link(dayHref(ref.day),'短线 Day '+ref.day+' · '+dayTitle(ref.day))]);
  }
  const structureHref = id => '#structures/' + id;
  const structureLink = item => link(structureHref(item.id), item.title);
  const downloadScript = (file,label) => '<a href="examples/'+esc(file)+'" download>'+esc(label)+'</a>';
  const scriptLink = () => downloadScript('shared-structures.R','复算课堂推导 · 基础 R 脚本');

  function measurementResult(delta, target) {
    const display = value => String(Number(value.toFixed(2)));
    const means = '候选 A=(1,2)、B=(2,1) 的第一读数均值都是 3。第二读数均值分别为 '
      +display(3+2*delta)+' 和 '+display(3+delta)+'。';
    if (target==='sum') return means+'两个候选的目标值都为 3。直接使用第一读数估计总和时，标准差为 0.1。';
    if (delta===0) return means+'两个候选的第二分量分别为 2 和 1。全部读数同分布，无法借此区分这两个答案。';
    return means+'两通道的均值之差除以 δ，给出各自的第二分量。若各通道的独立误差标准差为 0.1，差分估计的标准差为 '
      +display(Math.SQRT2*0.1/delta)+'。';
  }

  function measurementLab() {
    return block('改动测量，检查能回答哪一个问题',
      '<div class="lab-controls"><label>要估计的量<select id="measurement-target"><option value="second">第二分量</option><option value="sum">两项之和</option></select></label>'
      +'<label>第二通道增加的灵敏度 δ<select id="measurement-delta">'
      +[0,0.02,0.2,1].map(value=>'<option>'+value+'</option>').join('')+'</select></label></div>'
      +'<p id="measurement-result" aria-live="polite">'+esc(measurementResult(0,'second'))+'</p>');
  }

  function repeatResult(depth) {
    const experiment=shared.cases.find(item=>item.id==='deployment-risk').repeatExperiment;
    // The three choices use the corresponding rows of Pascal's triangle.
    const coefficients=[[1],[1,1],[1,2,1],[1,3,3,1]][depth];
    const columns=['统计量',...experiment.worlds.map(world=>'世界 '+world.name)];
    const risks=experiment.worlds.map(world=>world.types.reduce((total,type)=>
      total+(type.p<experiment.baseline?type.weight:0),0));
    const rows=[['真实退化比例',...risks.map(x=>Math.round(100*x)+'%')]];
    for (const [k,coefficient] of coefficients.entries()) {
      const probabilities=experiment.worlds.map(world=>world.types.reduce((sum,{p,weight})=>
        sum+weight*coefficient*p**k*(1-p)**(depth-k),0));
      rows.push([k+' 次成功的概率',...probabilities.map(x=>x.toFixed(3))]);
    }
    const explanation=depth===3
      ? '测三次以后，两个世界的成功计数分布不同了。全成功的概率只相差 0.012，有限样本仍会有波动。'
      : '两个世界的成功计数分布完全相同。只增加按这个深度测量的新场景，仍然分不清这两个世界。';
    return table(columns,rows)+p(explanation);
  }

  function repeatLab() {
    return '<div class="lab-controls"><label>每个场景测量几次<select id="repeat-depth">'
      +[1,2,3].map(n=>'<option value="'+n+'"'+(n===2?' selected':'')+'>'+n+' 次</option>').join('')
      +'</select></label></div><div id="repeat-result" aria-live="polite">'+repeatResult(2)+'</div>';
  }

  function investigationPath() {
    const path=shared.overview.investigation;
    return block(path.title,p(path.intro)+p(path.priority)+groupLinks(path.cases.map(id=>
      structureLink(shared.cases.find(item=>item.id===id))))+p(path.route)
      +groupLinks([link(dayHref(11),'第 11 天 · 比较技术路线'),link(dayHref(12),'第 12 天 · 选择复测'),
        link(dayHref(14),'第 14 天 · 决定能否推广')]));
  }

  function recordsDownload(dataset) {
    const label=dataset==='battery'?'复算快充协议排名':'复算航空任务的重复运行';
    const environment=dataset==='battery'?'仅需基础 R。':'需安装 R 包 jsonlite。';
    return '<p>'+downloadScript('validation-records.R',label+' · R 脚本')+'</p>'
      +'<p class="small muted">运行 <code>Rscript --vanilla validation-records.R '+esc(dataset)
      +'</code> 会读取作者公开仓库的固定版本。'+environment+'</p>';
  }

  function structurePage(id) {
    const index = shared.overview;
    if (!id) return parent+hero(index.title,index.lead)+investigationPath()
      +'<div class="collection-grid">'+shared.cases.map(item=>'<section class="atom-card"><h2>'+structureLink(item)+'</h2>'+p(item.subtitle)+'</section>').join('')+'</div>'
      +block('先找要保留的量和操作',p(index.principle)+equation(index.tex,index.meaning)+p(index.test))
      +block(index.quotient.title,p(index.quotient.setup)+equation(index.quotient.tex,index.quotient.proof)
        +p(index.quotient.example)+'<details><summary>操作如何保留这个划分</summary>'
        +p(index.quotient.operation)+p(index.quotient.limit)+'</details>')
      +block('判断两道题的关系',table(['关系','检查方法','例子'],index.comparison))
      +block('拿一个陌生问题试一次',numbered(index.method)+p(index.task))
      +block('据此调整学习投入',p(index.foresight)+p(index.watch)+p(index.priority)+groupLinks([external(index.foresightReading.url,'高温行动指南'),external(index.watchReading.url,'电池闭环实验原文')])+groupLinks([link('#intake','新材料的取舍'),link('#mechanisms','按共同数学机制查找'),scriptLink()]));
    const item=shared.cases.find(c=>c.id===id);
    if (!item) return hero('未找到这个算例','请从跨领域数学结构选择。')+link('#structures',index.title);
    const longLinks=Object.keys(item.long).map(step=>link('../#guide-'+step,step+' · '+stepName(step)));
    const shortLinks=Object.keys(item.short).map(n=>link(dayHref(Number(n)),'短线 Day '+n+' · '+dayTitle(Number(n))));
    return '<div class="breadcrumb">'+link('#structures',index.title)+'</div>'+hero(item.title,item.context)
      +block(item.relation,table(item.columns,item.mapping))
      +item.sections.map(s=>block(s.title,s.paragraphs.map(p).join('')+(s.tex?equation(s.tex,s.meaning):'')
        +(s.lab==='repeat-depth'?repeatLab():''))).join('')
      +(id==='observation'?measurementLab():'')
      +block('独立检验',answer(item.quiz.prompt,item.quiz.answer)+groupLinks([scriptLink()])
        +'<p class="small muted">下载后在文件所在目录运行 <code>Rscript --vanilla shared-structures.R</code>。</p>')
      +(item.records?block('用公开记录复核',recordsDownload(item.records)):'')
      +block('回到学习路线',groupLinks([...longLinks,...shortLinks])
        +(shared.overview.investigation.cases.includes(id)?groupLinks(shared.cases.filter(c=>
          c.id!==id && shared.overview.investigation.cases.includes(c.id)).map(structureLink)):''))
      +block('对应读物',papers(item.readings))+groupLinks([link('#structures','比较其他数学结构')]);
  }

  function structureExercises(day,core=false) {
    return shared.cases.filter(c=>c.short[day] && Boolean(c.short[day].core)===core).map(item=>{
      const task=item.short[day];
      if (core) return '<div class="study-guide-exercise" data-case="'+esc(item.id)+'"><h3>'+esc(item.title)
        +'</h3>'+answer(task.prompt,task.answer)+link(structureHref(item.id),'查看数据、推导与复算脚本')+'</div>';
      return '<details><summary>'+esc('跨领域选做 · '+item.title)+'</summary>'
        +answer(task.prompt,task.answer)+structureLink(item)+'</details>';
    }).join('');
  }

  function structuresForMechanism(id) {
    const related=shared.cases.filter(c=>c.mechanisms.includes(id));
    return related.length?groupLinks(related.map(structureLink)):'';
  }

  function overview() {
    return hero('科研能力地图','从正在解决的问题出发，定位需要的数学、推断、算法或实验能力。')
      +groupLinks([link('../#current','长线 · 继续当前步骤'),link('#route','短线 · 14 天科研专题'),link('#structures',shared.overview.title)])
      +groupLinks([link('#syllabus','课程与讲义'),link('#library','知识点原文库'),link('#labs','实验室'),link('#audit','逐项覆盖清单')])
      +investigationPath()
      +'<dl class="curriculum-dimensions">'+map.dimensions.map(d=>'<dt>'+esc(d.title)+'</dt><dd>'+esc(d.goal)+'<div class="small muted">'+esc(d.modules.map(id=>map.modules.find(m=>m.id===id).title).join('、'))+'</div></dd>').join('')+'</dl>'
      +block('十二项长期能力','<div class="curriculum-modules">'+map.modules.map(m =>
        '<details><summary>'+esc(m.title)+'</summary>'+p(m.goal)+'<dl><dt>目标深度</dt><dd>'+esc(m.target)+'</dd>'
        +'<dt>现有材料</dt><dd>'+esc(m.evidence)+'</dd><dt>仍需补强</dt><dd>'+esc(m.gap)+'</dd><dt>验收任务</dt><dd>'+esc(m.check)+'</dd></dl>'
        +routePair(m.routeExample)+groupLinks(map.courses.filter(c=>c.modules.includes(m.id)).map(c=>courseLink(c.id)))+'</details>').join('')+'</div>')
      +block('本阶段的学习安排',p(map.allocationNote)+table(['工作','建议占比','可留下的结果'],map.allocation.map(a=>[a.title,a.percent+'%',a.task]))
        +groupLinks([link('#standards','L0–L5 掌握标准'),link('#intake','新课程与新论文的取舍')]));
  }

  function syllabus(id) {
    if (!id) return parent+hero('课程与讲义','十四门 E3 自编课程按先修关系组织。每门先读一节有推导、原文和实验的讲义，再按大纲进入已有课文和专题。')
      +'<ol class="study-guide-index">'+map.courses.map(c=>'<li><span class="study-guide-number">'+esc(c.id)+'</span><div><h2>'+courseLink(c.id)+'</h2>'+p(c.units.join(' · '))+'</div></li>').join('')+'</ol>';
    const c = courses.get('E3 '+id);
    if (!c) return hero('未找到课程','请从课程与讲义选择。')+link('#syllabus','全部课程');
    const core = id==='302' ? optimization : seminars[id];
    return parent+hero(c.id+' · '+c.title,c.assessment)
      +groupLinks([link('#seminar/'+id,'阅读讲义 · '+core.title),link('#audit?course='+id,'查看本课覆盖条目')])
      +block('先修与教学大纲',p(c.prerequisites.length?'建议先学以下课程中与当前问题有关的内容。':'可以从本课开始。')+groupLinks(c.prerequisites.map(courseLink))+numbered(c.units))
      +block('继续研习',groupLinks(c.links.map(resource)))
      +block('所属能力',items(c.modules.map(id=>esc(map.modules.find(m=>m.id===id).title))));
  }

  function seminar(id) {
    const c=courses.get('E3 '+id);
    if (!c) return hero('未找到讲义','请从课程目录进入。')+link('#syllabus','全部课程');
    const crumb='<div class="breadcrumb">'+courseLink(c.id)+' / 中文讲义</div>';
    if (id==='302') return crumb+hero(optimization.title,optimization.subtitle,c.id)+groupLinks(optimization.resources.map(resource))
      +optimization.sections.map(s=>block(s.title,s.paragraphs.map(p).join('')
        +(s.equations||[]).map(e=>equation(e.tex,e.explanation)).join('')+(s.papers?papers(s.papers):'')
        +(s.quiz||[]).map(q=>answer(q.question,q.answer)).join('')+(s.links?groupLinks(s.links.map(resource)):'')
      )).join('')+groupLinks([courseLink(c.id)]);
    const s=seminars[id];
    return crumb+hero(s.title,s.why,c.id+' · '+c.title)+p('前置知识 · '+s.prereq)
      +block('讲义提要',p(s.slide))+block('跟着算一遍',p(s.lecture))
      +block('定义、假设与推导',equation(s.formula,s.derive))
      +block('概念出处与研究演化',papers(s.readings))
      +block('预测与实验',p(s.predict)+'<details><summary>查看 R 实验</summary><div class="code-block"><div class="code-head"><span>基础 R · 合成算例</span><button type="button" data-copy="seminar">复制代码</button></div><pre><code>'+esc(s.code)+'</code></pre></div></details>')
      +block('独立自测',answer(s.quiz,s.answer))+block('科研应用',p(s.insight))+groupLinks([courseLink(c.id)]);
  }

  function standards() {
    return parent+hero('掌握程度与证据','个人自评随学习记录保存在本浏览器。没有记录的条目显示“待自评”。')
      +table(['等级','含义','判断依据'],map.levels.map(l=>[l.id,l.title,l.evidence]))+levelSummary();
  }
  function levelSummary() {
    const levels=getState().answers;
    const assessed=book.items.filter(n=>map.levels[levels['level-'+n.recordId]?.selected]);
    if (!assessed.length) return p('尚未保存逐知识点的 L0–L5 自评。');
    return block('我的掌握记录',items(assessed.map(n=>link('#concept/'+n.id,n.name)+' · '+esc(map.levels[levels['level-'+n.recordId].selected].id))));
  }
  function intake(id) {
    const selected=id?map.intake.filter(r=>r.id===id):map.intake;
    if (id && !selected.length) return hero('未找到短讲','请从新内容清单选择。')+link('#intake','全部短讲');
    return parent+hero('新内容怎样进入学习计划','判断一个概念应立即学习、延后还是只作索引时，先写下它与当前研究成果的关系。')
      +(id?groupLinks([link('#intake','查看全部新材料')]):numbered(map.intakeQuestions))+selected.map(r=>block(r.title,p(r.kind+' · '+r.decision)
        +'<dl><dt>所属能力</dt><dd>'+esc(r.modules.map(id=>map.modules.find(m=>m.id===id)?.title).join('、'))+'</dd>'
        +'<dt>能补什么</dt><dd>'+esc(r.gap)+'</dd><dt>启动条件</dt><dd>'+esc(r.trigger)+'</dd></dl>'
        +routePair(r.placement)+(r.teaching?'<h3>课堂算例</h3>'+p(r.teaching.lecture)+p(r.teaching.example)+answer(r.teaching.quiz,r.teaching.answer)+p(r.teaching.sourceRole):'')
        +groupLinks([...(r.source?[resource(r.source)]:[]),...r.links.map(resource)]))).join('');
  }

  function getReadings(id) {
    return (origins.items[id]?.readings || []).map(r=>({...origins.sources[r.source],role:r.role,focus:r.focus}));
  }
  function readingState(id) {
    const readings=origins.items[id]?.readings || [];
    if (readings.some(r=>r.kind==='primary')) return 'primary';
    if (readings.some(r=>r.kind==='exposition'||r.kind==='application')) return 'context';
    return readings.length?'background':'missing';
  }
  const coverageLabels={primary:'研究原文',context:'教材、综述或应用',background:'背景或延伸阅读',missing:'专门来源待核'};
  function pointFile(n) {
    const readings = getReadings(n.id);
    const courseIds = new Set(pointInventory.get(n.id)?.courseIds || []);
    const alsoRead=[];
    for (const [id,s] of Object.entries(seminars)) if (s.pointIds.includes(n.id)) {
      courseIds.add('E3 '+id); alsoRead.push(link('#seminar/'+id,s.title));
    }
    if (['term-7da8e6f51975','term-65e692424d03'].includes(n.id)) {
      courseIds.add('E3 302'); alsoRead.push(link('#seminar/302',optimization.title));
    }
    for (const item of map.intake) if (item.pointIds.includes(n.id)) alsoRead.push(link('#intake/'+item.id,item.title+' · 课堂算例'));

    return block('知识档案',groupLinks([...courseIds].map(courseLink))+(alsoRead.length?'<h3>用这个知识点算一遍</h3>'+groupLinks(alsoRead):'')
      +(readings.length?(readingState(n.id)==='background'?p('这一项是课程延伸。下列资料提供背景，具体对照与问题由 E3 编写。'):'')+papers(readings):p('此条目的专门原文尚待核对。'))
      +levelControl(n.recordId));
  }

  function sectionReadings(ids) {
    const readings = ids.flatMap(id=>getReadings(id).slice(0,1).map(r=>({...r,concept:points.get(id)?.name})));
    return readings.length?'<details><summary>这一段的知识点原文</summary>'+papers(readings)+'</details>':'';
  }
  function lessonGuide(id) {
    const g=guides[id];
    if (!g) return '';
    const structures=shared.cases.filter(c=>c.lessons.includes(id));
    return (structures.length?block('跨领域数学结构',groupLinks(structures.map(structureLink))):'')
      +block('知识点的原文与研究演化',papers(g.readings))
      +block('先预测，再核对',answer(g.forecast.question,g.forecast.answer))+block('研究练习',p(g.project));
  }

  // Each source has backlinks to the precise teaching entry and its stated reading scope.
  const library = new Map();
  function addPaper(r, href, label) {
    if (!r.url) return;
    const key = r.url;
    if (!library.has(key)) library.set(key,{title:r.title,authors:r.authors,year:r.year,refs:[]});
    const refs = library.get(key).refs;
    const focus = r.focus || r.reading;
    if (!refs.some(ref=>ref.href===href && ref.focus===focus)) refs.push({href,label,role:r.role,focus});
  }
  for (const id of Object.keys(origins.items)) {
    if (!points.has(id)) continue;
    for (const r of getReadings(id)) addPaper(r,'#concept/'+id,points.get(id).name);
  }
  for (const [id,s] of Object.entries(seminars)) s.readings.forEach(r=>addPaper(r,'#seminar/'+id,s.title));
  optimization.sections.forEach(s=>(s.papers||[]).forEach(r=>addPaper(r,'#seminar/302',r.concept)));
  for (const [id,g] of Object.entries(guides)) g.readings.forEach(r=>addPaper(r,'#lesson/'+id+'?section=reading-guide',r.concept));
  for (const item of map.intake) addPaper({title:item.sourceTitle,authors:item.authors,year:item.year,url:item.source.href,role:item.kind,focus:item.teaching.sourceRole},'#intake/'+item.id,item.title);
  for (const [step,lesson] of Object.entries(longLessons)) addPaper(lesson.reading,'../#guide-'+step,'长线 '+step+' · '+stepName(step));
  for (const [day,practice] of Object.entries(shortPractice)) addPaper(practice.reading,dayHref(Number(day)),'短线 Day '+day+' · '+dayTitle(Number(day)));
  addPaper(shared.overview.watchReading,'#structures',shared.overview.title);
  addPaper(shared.overview.foresightReading,'#structures',shared.overview.title);
  for (const item of shared.cases) {
    for (const reading of item.readings) addPaper(reading,structureHref(item.id),item.title);
  }
  const searchable=[
    ['#structures',shared.overview.title,shared.overview.principle+' '+shared.overview.quotient.setup],
    ...shared.cases.map(c=>[structureHref(c.id),c.title,[c.subtitle,c.context,...c.mapping.flat(),...c.sections.flatMap(s=>[s.title,...s.paragraphs]),...c.readings.map(r=>r.title)].join(' ')]),
    ...map.courses.map(c=>[courseHref(c.id), c.id+' · '+c.title, c.units.join(' ')]),
    ...Object.entries(seminars).map(([id,s])=>['#seminar/'+id,s.title,[s.slide,s.lecture,s.derive,...s.readings.map(r=>r.title)].join(' ')]),
    ['#seminar/302',optimization.title,optimization.subtitle+' '+optimization.sections.map(s=>[s.title,...s.paragraphs].join(' ')).join(' ')],
    ...map.intake.map(i=>['#intake/'+i.id,i.title,[i.sourceTitle,i.kind,i.teaching.lecture].join(' ')]),
    ...Object.entries(longLessons).map(([step,s])=>['../#guide-'+step,'长线 '+step+' · '+stepName(step),s.reading.title+' '+s.lecture]),
    ...Object.entries(shortPractice).map(([day,s])=>[dayHref(Number(day)),'短线 Day '+day+' · '+dayTitle(Number(day)),s.reading.title+' '+s.goal])
  ];
  function search(q) {
    const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
    const query=norm(q.trim());
    if (!query) return '';
    const hits=searchable.filter(([,title,body])=>norm(title+' '+body).includes(query));
    const sourceHit=[...library.values()].some(s=>norm(s.title+' '+s.authors).includes(query));
    if (!hits.length && !sourceHit) return '';
    return block('匹配的讲义与原文',groupLinks([...hits.slice(0,16).map(([href,title])=>link(href,title)),
      ...(sourceHit?[link('#library?q='+encodeURIComponent(q),'在原文库查看匹配文献')]:[])]));
  }
  function queryForm(view,q,filters='') {
    return '<form class="knowledge-search" data-directory="'+view+'"><label>搜索名称、概念或作者</label><div class="search-row"><input type="search" name="q" aria-label="搜索条目" value="'+esc(q)+'"><button type="submit">查找</button></div>'+filters+'</form>';
  }
  function pageList(view,params,rows,render,size=24) {
    const total=rows.length,pages=Math.max(1,Math.ceil(total/size));
    const current=Math.min(pages,Math.max(1,Math.floor(Number(params.get('page')))||1));
    const move=(page,label)=>{const next=new URLSearchParams(params);next.set('page',String(page));return link('#'+view+'?'+next,label);};
    return p(total+' 项 · 第 '+current+' / '+pages+' 页')+rows.slice((current-1)*size,current*size).map(render).join('')
      +groupLinks([current>1?move(current-1,'上一页'):'',current<pages?move(current+1,'下一页'):''].filter(Boolean));
  }
  function libraryPage(params) {
    const q=(params.get('q')||'').trim().toLowerCase();
    const results=[...library].filter(([,s])=>[s.title,s.authors,String(s.year),...s.refs.map(r=>r.label)].join(' ').toLowerCase().includes(q));
    return parent+hero('知识点原文库','按知识点、作者或论文题名查找。每条阅读线索均可回到对应的中文讲义或知识档案。')
      +groupLinks([link('#audit?evidence=primary','已配研究原文'),link('#audit?evidence=context','教材、综述或应用'),link('#audit?evidence=background','仅有背景阅读'),link('#audit?evidence=missing','专门来源待核')])+queryForm('library',q)
      +pageList('library',params,results,([url,s])=>'<article class="paper"><h2>'+external(url,s.title)+'</h2>'+p(s.authors+' · '+s.year)
        +'<details><summary>对应知识点与原文读法 · '+s.refs.length+'</summary>'+items(s.refs.map(r=>link(r.href,r.label)+' · '+esc(r.role||'原文阅读')+p(r.focus)))+'</details></article>');
  }
  function audit(params) {
    const q=(params.get('q')||'').trim().toLowerCase(),selected=params.get('course')||'',group=params.get('group')||'',evidence=params.get('evidence')||'';
    const opt=(value,label,selected)=>'<option value="'+esc(value)+'"'+(value===selected?' selected':'')+'>'+esc(label)+'</option>';
    const filters='<div class="curriculum-filters"><label>材料清单 <select name="group">'+opt('','全部',group)
      +map.audit.groups.map(g=>opt(g.title,g.title,group)).join('')+'</select></label><label>课程 <select name="course">'+opt('','全部',selected)
      +map.courses.map(c=>opt(courseNumber(c.id),c.id+' '+c.title,selected)).join('')+'</select></label>'
      +'<label>知识点出处 <select name="evidence">'+opt('','全部',evidence)+Object.entries(coverageLabels).map(([k,v])=>opt(k,v,evidence)).join('')+'</select></label></div>';
    const results=inventory.filter(i=>(!selected||i.courseIds.includes('E3 '+selected))&&(!group||group===i.group)&&(!evidence||(i.href.startsWith('#concept/')&&readingState(i.id)===evidence))&&[i.title,i.id,i.status].join(' ').toLowerCase().includes(q));
    return parent+hero('逐项覆盖清单',map.audit.scope)+queryForm('audit',q,filters)
      +pageList('audit',params,results,i=>'<article class="course-row"><div><h3>'+resource({href:i.href,label:i.title})+'</h3><p class="small">'+esc(i.group+' · '+i.status+(i.href.startsWith('#concept/')?' · '+coverageLabels[readingState(i.id)] : ''))+'</p>'
      +groupLinks(i.courseIds.map(courseLink))+'</div></article>');
  }
  function labLinks() {
    return block('讲义配套实验',items(map.courses.map(c=>{
      const id=courseNumber(c.id);
      return link('#seminar/'+id,c.id+' · '+(seminars[id]?.title || optimization.title));
    })));
  }
  return {overview,structurePage,structureExercises,structuresForMechanism,measurementResult,repeatResult,syllabus,seminar,intake,search,standards,libraryPage,audit,pointFile,sectionReadings,lessonGuide,levelSummary,labLinks};
}
