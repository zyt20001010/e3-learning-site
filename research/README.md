# E3 Research · 科研技术知识库

[打开知识库](https://zyt20001010.github.io/e3-learning-site/research/) · [直接学习 Stop Gradient](https://zyt20001010.github.io/e3-learning-site/research/#concept/stop-gradient) · [返回 E3 长期学习](https://zyt20001010.github.io/e3-learning-site/)

默认入口是[科研能力地图](https://zyt20001010.github.io/e3-learning-site/research/#curriculum)。十二个模块连接统计理论、科学问题和工程实现。十四门自编课程都有大纲、示范讲义、知识点原文、预测题和配套实验。各门大纲仍可继续学习原站已有的教材章节和课程。

- [课程与讲义](https://zyt20001010.github.io/e3-learning-site/research/#syllabus)可按学科进入，或直接阅读[双重稳健估计](https://zyt20001010.github.io/e3-learning-site/research/#seminar/201)与[损失地形和稳定性](https://zyt20001010.github.io/e3-learning-site/research/#seminar/302)。
- [知识点原文库](https://zyt20001010.github.io/e3-learning-site/research/#library)按概念、作者或题名检索，显示文献所支持的具体读法。课程自拟对照可追溯到相应背景材料。
- [覆盖清单](https://zyt20001010.github.io/e3-learning-site/research/#audit)可按课程、材料类型、出处类型和关键词筛选。原站的步骤、知识树、大学课程、课件和教材与 Research 的知识点、课文、代码和实验分别列出。
- [新材料的取舍](https://zyt20001010.github.io/e3-learning-site/research/#intake)给出五个准入问题和九个实际例子。[掌握标准](https://zyt20001010.github.io/e3-learning-site/research/#standards)列出 L0–L5 的证据要求。阅读深度 A/B/C、内容建设状态和个人自评各自独立。自评与笔记可用原有备份功能导出和恢复。

## 长线和短线

长线的 138 个步骤各有独立短讲、算例、变式练习及配套原文。在主站的“今日学习”和对应章节页都能看到。短线的 14 个专题各有贴合当日算例的研究练习、原文读法和长线基础入口；每日课表可直接跳到练习。短线练习笔记随 Research 原备份导出，可在“我的复习”查看。能力地图和新材料条目分别标出两条路线上的具体位置。

`content/long-route-lessons.json` 按原步骤编号保存教学内容，`content/short-route-practice.json` 按专题天数保存研究任务及长线对应关系。每次修改后按下文顺序重建覆盖清单和主站；主站用一份嵌入的内容同时供应两个阅读入口。

[跨领域数学结构](https://zyt20001010.github.io/e3-learning-site/research/#structures)用热量与电荷、观测等价、决策状态合并、表征识别、代理评价和跨场景退化解释可迁移的数学结论。第 10–14 天把识别、评价和复测贯穿到当日研究练习，长期步骤保留对应推导。页面、原文检索和跨课索引共用 `content/shared-structures.json`。在仓库根目录运行 `Rscript --vanilla research/examples/shared-structures.R` 可复算课堂例子，表征实验固定了编码器和随机种子。

[用什么反馈比较两个方案](https://zyt20001010.github.io/e3-learning-site/research/#structures/feedback)对照机器人与电池实验。运行 `Rscript --vanilla research/examples/validation-records.R battery` 可复算快充验证组的 36 对协议排名。[平均改善后，有多少场景会变差](https://zyt20001010.github.io/e3-learning-site/research/#structures/deployment-risk)提供 1–3 次试验的可调计数表、序贯成本下界和四周立项练习。将脚本参数换为 `airline` 可复算 50 道航空任务的两半运行记录，需 R 包 jsonlite。第二个参数可指定原始数据目录供离线运行。

## 直接使用

- “技术速学”提供 P0 核心技术点、知识点搜索、尚未自评通过的内容和个人复习入口。可以按科研问题或共同数学机制查找。
- “专题讲解”可以直接打开 Day 1–14 的核心算例。每一天都有计算步骤、应用条件和复算题。Day 1 的其余讲解和代码可展开，各天的课程安排、自测和相关实验可从“继续深入”进入。
- 68 个独立知识点已经写成快速层与关键推导。每点有自己的 ID、URL、内容状态、收藏、笔记、复习标记与分层自评。
- 快速认知约 3–5 分钟，包含用途、对象、输入输出、逐步手算、核心公式、区别和失败条件。技术掌握约 10–20 分钟，展开关键推导、原课的精确片段和适用实验。按需深入提供相关完整课例代码和文献；严格理论目前仍标为未完成。
- 三种深度读取同一个节点。直接打开新知识点默认为快速层，不需要完成先修课程；局部基础可以在本页展开，并跳到相应独立条目。
- 中英文名称与同义词用于检索；相关词单独标注，不用来合并不同概念。比如平移等变与平移不变、数据 score 与参数 score、MCTS 回传与神经网络反向传播保持区别。
- 原始 910 条覆盖要求均有对应索引。索引条目仍可能是待细化主题；收录名称、翻译名称或列出来源不等于写完教学。原版建点数量见 `content/knowledge-verification.json`。逐点出处与后续补充见「知识档案」和覆盖清单。
- 12 组共同数学机制、9 类科研问题可以连接已有知识点。分组明确说明关系是共享运算、条件联系还是严格恒等式，不将同类方法宣称为等价。

## 保留的成果

31 门原课程、31 段已实跑代码、75 道自测、17 个数学实验、原课程 ID 与学习记录完整保留。14 天路线和课程依赖图放在可选入口。课程页可跳入提取出的知识点，知识点页也可回到相关课程。

42 组技术对比保留，其中 14 组已有十维对照、28 组待扩展。19 项论文索引保留其核验边界；已审阅方法的映射与仅用于补充背景的知识点分别标注。旧 E3 的课程与进度脚本继续使用，主站讲解卡增加了对应课程的入口。

## 学习记录与备份

知识点记录使用 `atom-<id>`；原 Research 课程保持原 ID。两者同存于浏览器 `localStorage` 的 `e3-research-progress-v1`，收藏、笔记与各层自评独立。旧课程完成不会自动变成知识点掌握，访问页面也不会自动完成学习。

“我的复习”中的备份包含新知识点和原 Research 课程记录。导入先校验格式，默认按更新时间合并，并在 `e3-research-before-import-v1` 保存导入前原文。格式损坏时停止自动覆盖。原 E3 的 `yanting-execution-e3-v1` 与教材 IndexedDB 不被读取或修改，仍应在原站备份。备份可能含个人笔记，不要提交到公开仓库。

## 维护与验证

在线学习无需安装 npm、R 或 Python。直接打开本地 HTML 会跳转到在线知识库并保留页面位置。开发预览使用下方的本地 HTTP 服务。

在仓库根目录启动预览：

```sh
python3 -m http.server 4183 --bind 127.0.0.1
```

打开 `http://127.0.0.1:4183/research/`。在 `research/` 检查：

```sh
npm ci --ignore-scripts
npm run typecheck
npm run build
npm test
node --check js/app.js
node --check js/knowledge.js
node --check js/knowledge-model.js
```

依赖已安装且未变化时不必重复安装。只有修改原课代码时才重新运行 `npm run verify:examples`；其执行需要 R 与 Python，并核对代码哈希。

自动化检查覆盖原数学与存储、数据结构、公式、知识点来源、课程导读、主站脚本保留和导航。浏览器验收覆盖课程目录、讲义、自测、原文检索、掌握记录、审计过滤与窄屏展示。

三个作者组对全部 68 个知识点的合成算例进行了独立数值复算。123 条节点公式通过严格 KaTeX 解析；这不代表完整理论证明，也不代表复现了原论文的大型训练或真实生物实验。

## 更新课程、原文与覆盖清单

`content/curriculum-map.json` 保存长期模块、教学大纲、验收任务和新材料的取舍。`content/course-seminars.json` 与 `content/optimization-seminar.json` 保存讲义及实验，`content/lesson-reading-guides.json` 保存原 31 门课的逐点阅读、预测题与研究任务。`content/concept-origins.json` 将稳定知识点 ID 连接到具体文献，读法和来源角色属于这个对应关系。同一篇论文可以对不同条目起不同作用。

加入新材料时，先检查地图上的归属、相对于既有资料的新增能力、当前任务的实际需要与启动条件。教材、方法原文、应用实例和 E3 自拟延伸分别标注；只有能核对历史优先权时才标首次。修改原课或索引后，在 `research/` 运行以下命令刷新逐项清单与主站入口。

```sh
npm run build
python3 scripts/build-curriculum-audit.py
python3 scripts/link-main-courses.py
npm test
npm run typecheck
```

## 原知识树与技术速学


- `content/knowledge.json`：独立节点正文、别名、相关检索词、状态、原覆盖映射、课程映射和分组关系。A/B/C 三层不各自复制一份正文。
- `sourceRefs`：指向 `content/lessons/*.json` 的精确段落、公式和表格行，索引从 0 开始；空数组表示不提取，不能解释为整段全选。
- `codeLessons`：引用包含本操作的完整原课脚本；页面明确其范围，不冒称每个点都有独立代码。
- `content/catalog.json` 与 `content/lessons/*.json`：保持原课程正文、目录与先修关系。
- `content/knowledge-verification.json`：本次独立知识点与原资源保护的核验范围。
- `js/knowledge-model.js`：纯检索、完成状态与片段选择；`js/knowledge.js`：阅读页面；`js/app.js`：路由、事件与旧页面；`js/progress.js`：既有存储格式。

新知识点优先回答一个明确技术问题，再给出可复算例子、推导、假设与边界。内容未写成时保持状态为 false。来源需与当前知识点实际相关。仅有标题、关键词或代码链接不能标为完成。不要为配合新版结果随意修改 `tests/fixtures/` 中的保留基准。

## 尚未完成

68 点以外的专门教学、严格理论层、部分技术对比和更多专题实验仍在建设。带比较或关系的原目录标题可能还需要细分。论文索引中仅核验书目的项目尚未完成全文方法审阅。后续按实际遇到的技术障碍提取知识点，不以增加整门课程或完成天数作为主要目标。
