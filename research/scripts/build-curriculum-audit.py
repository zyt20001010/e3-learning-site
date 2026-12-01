"""Refresh the curriculum inventory from both E3 sites. Run from any directory."""
import hashlib
from html import unescape
import json
import re
from pathlib import Path

RESEARCH = Path(__file__).resolve().parents[1]
CONTENT = RESEARCH / "content"

def read(name):
    return json.loads((CONTENT / (name + ".json")).read_text())

def course_ids(numbers):
    return ["E3 " + number for number in numbers.split()]

def union(lists):
    return list(dict.fromkeys(x for values in lists for x in values))

def grouped(mapping):
    return {key: course_ids(numbers) for numbers, keys in mapping for key in keys.split()}

# These are teaching destinations, not equivalences or prerequisite requirements.
research_groups = grouped([
    ("101", "A1 C3"), ("102", "A2"), ("201", "A3"), ("204 201", "A4"),
    ("202 201", "A5"), ("202", "B1 B4 C1 C2 H1"), ("301", "B2 B3 B5 B6"),
    ("302", "B7"), ("204 301", "C4"), ("102 303", "D1"), ("303", "D2"),
    ("204", "E1 E2"), ("204 402", "E3"), ("203", "F1 F2 F4"), ("304", "F3 G2 G3"),
    ("402 601", "G1"), ("304 501", "G4"), ("601 302", "H2"),
    ("401 402", "I1 I2"), ("401 501", "I3"), ("401", "J1 J2"),
    ("102 402", "J3 J4"), ("402", "J5")
])
# Each main-site step has an independently chosen primary path; the original order remains intact.
step_map = grouped([
    ("101","S000 S001 S002 S003 S005 S006 S007 S008 S023 S024 S039 S040 S051 S076 S077 S082 S083 S084 S085 S086 S096 S097 S098 S099 S105 S106 S107 S111 B003"),
    ("102","S009 S028 S029 S041 S053 S090 S091 S092 S094 S118"),
    ("201","S010 S011 S021 S022 S025 S030 S031 S032 S036 S042 S043 S044 S045 S046 S050 S070 S089 S093 S095 S101 B006 B008"),
    ("202","S016 S052 S069 S071 S087 S100 S102 S103 B013 B014"),
    ("203","S047 S048 S049 S059 B007 B009"),
    ("204","S026 S027 S033 S034 S035 S037 S038 S054 S055 S075 S079 S080 S081 S115 S116"),
    ("301","S014 S015 S017 S063"), ("302","S013 S018 S019 S020 S065 B004 B010"),
    ("303","S064 S117"), ("304","S056 S057 S058 S060 S061 S062 S073 S078 S108 S109 B005 B011 B012 B016 B017"),
    ("402","S072 S088 B015"), ("501","S066 S067 S068 S104 S110 S112 S113 S114"),
    ("601","S004 S012 S074 S119 B001 B018"), ("101 304","B002"),
])
domain_map = grouped([
    ("101","A0 A1 A2 A3 A4 A5 B1"), ("501","B0 B3"), ("302 101","B2"), ("102","C0 D0"),
    ("201","C1 C2 C3 C4"), ("204","D1 D2 D3 D4"), ("202","E0"), ("301","E1"),
    ("402 303","E2"), ("203","F0"), ("304","F1 F2"), ("601","G0 G1"),
])
node_specific = grouped([
    ("102","A45 C44"), ("201","C39"), ("102 201","C40"),
    ("204","C50"), ("202","C43 C47 C48 M04 M05 M06 E04 E05 E06 E07 E33"),
    ("302","B04 E11 M03"), ("301","E09 E10 E12 E13 E14"), ("501","E15 E16 E17 E18 E19 E20 G07 G08 G09 M07 M08"),
    ("303","E21 E30 M02"), ("204 402","E22 E23 E26 E27"), ("304 402","E24"), ("402","E28 E29"),
    ("101","E25"), ("102","E31"), ("302 202","E32"), ("201 203","F03"), ("201 304","F23"),
    ("401","H01 H02 H03 H04 H05 G11"), ("601 402","H10"), ("201 202","M01"), ("304","M09"),
    ("203 304","M10"), ("601","B01 B03 B07 G01 G04 G05 G06"),
    ("202 601","G02 G03"), ("402","G12"), ("601","G13 G14"),
])
outside = set("H06 H07 H08 H09 H11 H12 H13 H14".split())
# Main-site lookup paths Q04–Q11 cover additional application domains without relabelling them as biomedicine.
query_courses = grouped([("401","Q01 Q02 Q03"),("601","Q12")])
uiuc_map = grouped([
    ("201","stat511 stat527 stat528 stat578-hd"), ("302 101","stat525"),
    ("102 201","stat576 stat410"), ("201 202","stat578-spec"), ("203","stat578-causal"),
    ("304","ece586"), ("202","stat546 is597"), ("401 402","stat530 bioe580 cs582"),
    ("201 102","stat428"), ("102","math561")
])
lesson_specific = grouped([
    ("501 304","rsi"),("304","mcts"),("204 401","noncommutativity"),("301 202","multimodal representation"),
    ("201 204","identifiability"),("601 402","experimental-design"),("201 202","reliability"),
    ("101 204","fourier"),("102 401","branching"),("401","pkpd"),
])

def build():
    site = (RESEARCH.parent / "index.html").read_text()
    core_text = re.search(r'<script id="curriculum-data">const D=(.*?)</script>', site, re.S)
    core, _ = json.JSONDecoder().raw_decode(core_text[1])
    book, catalog, config = read("knowledge"), read("catalog"), read("curriculum-map")
    courses = {row["id"] for row in config["courses"]}
    catalog_nodes = {row["id"]: row for row in catalog["nodes"]}
    lessons = {p.stem for p in (CONTENT / "lessons").glob("*.json")}
    groups, counts = [], []
    def add(title, entries):
        entries = list(entries)
        assert len({e["id"] for e in entries}) == len(entries), title
        groups.append({"title": title, "items": entries})
        counts.append({"title": title, "count": len(entries)})
    def item(key, name, dest, status, href, **extra):
        assert set(dest) <= courses, (key, dest)
        if href.startswith("../#"):
            assert 'id="' + href.split("#")[1] + '"' in site, href
        if href.startswith("#lesson/"):
            assert href[8:].split("?")[0] in catalog_nodes, href
        if href.startswith("examples/"):
            assert (RESEARCH / href).is_file(), href
        return dict(id=key, title=name, courseIds=dest, status=status, href=href, **extra)
    def lesson_dest(key):
        if key in lesson_specific:
            return lesson_specific[key]
        return research_groups[catalog_nodes[key]["module"]]
    origins = read("concept-origins")["items"]
    seminars_by_point = {}
    for number, seminar in read("course-seminars").items():
        for key in seminar["pointIds"]:
            seminars_by_point.setdefault(key, []).append("E3 " + number)
    for key in ("term-7da8e6f51975", "term-65e692424d03"):
        seminars_by_point.setdefault(key, []).append("E3 302")
    def atom_dest(atom):
        key = atom["id"]
        return union([
            *[research_groups[g] for g in atom["groups"]],
            ["E3 " + number for number in origins[key]["courses"]],
            seminars_by_point.get(key, []),
        ])
    def step_link(key):
        if key.startswith("Q"):
            return "../#query-" + key
        return "../#guide-" + key
    assert set(step_map) == {s["id"] for s in core["steps"]}, "Assign new main-site steps to a course"
    add("E3 主站学习步骤", (item(s["id"],s["title"],step_map[s["id"]],"本步短讲、算例、原文与练习",step_link(s["id"])) for s in core["steps"]))
    def node_dest(n):
        if n["id"] in outside:
            return []
        if n["id"] in node_specific:
            return node_specific[n["id"]]
        if n["id"].startswith("X"):
            return union(step_map[d] for d in n["destinations"])
        return domain_map[n["module"].split("｜")[0]]
    node_rows = []
    for n in core["nodes"]:
        dest = node_dest(n)
        label = "原站节点；进入对应任务或查阅卡"
        if not dest:
            label = "M10 跨领域应用选修；保留原站入口"
        node_rows.append(item(n["id"],n["name"],dest,label,step_link(n["destinations"][0])))
    add("E3 主站知识树", node_rows)
    add("主站领域查阅卡", (item(c["id"],c["title"],query_courses.get(c["id"],[]),"按研究任务查阅",step_link(c["id"])) for c in core["cards"]))
    add("主站大学课程目录", (item(c["id"],c["title"],uiuc_map[c["id"]],"原课程的本地材料索引","../#uiuc-"+c["id"]) for c in core["uiucCatalog"]["courses"]))
    uiuc_materials = []
    for course, section in re.findall(r'<section class="uiuc-course" id="uiuc-([^"]+)"(.*?)</section>', site, re.S):
        pattern = r'<article class="uiuc-file" data-file-id="([^"]+)" id="[^"]+" data-kind="([^"]+)">.*?<h4>(.*?)</h4>'
        for key, kind, title in re.findall(pattern, section, re.S):
            uiuc_materials.append(item(key,unescape(title),uiuc_map[course],kind + " · 课程材料记录","../#"+key))
    assert len(uiuc_materials) == site.count('<article class="uiuc-file"'), "Check source catalog anchors"
    add("主站大学课程的单项课件",uiuc_materials)
    add("主站综合实验",(item(t["id"],t["title"],union(step_map[k] for k in t["steps"]),"含验证要求与交付物","../#practice-"+t["id"]) for t in core["practice"]))
    add("主站补充专题",(item(t["id"],t["title"],step_map[t["entry"]],"来源、练习与验收","../#content-supplement-"+t["id"]) for t in core["contentSupplements"]))
    add("主站教材与课程资源", (item(r["id"],r["title"],union(step_map[s] for s in r["steps"]) if r["steps"] else query_courses.get(r["id"],course_ids("101") if r["id"]=="DIS" else []),r["accessGroup"]+" · 原站资料卡","../#resource-"+r["id"]) for r in core["resourceCatalog"]))
    add("Research 课程与目录", (item(n["id"],n["name"],lesson_dest(n["id"]),"已有课文" if n["id"] in lessons else "扩展目录／待写课文","#lesson/"+n["id"]) for n in catalog["nodes"]))
    atoms = {a["id"]:a for a in book["items"]}
    atom_rows = []
    for a in book["items"]:
        status = "已有快速讲解与关键推导" if a["status"]["quick"] and a["status"]["technical"] else "仅索引，缺专门讲义"
        atom_rows.append(item(a["id"],a["name"],atom_dest(a),status,"#concept/"+a["id"]))
    add("Research 独立知识点与索引",atom_rows)
    coverage = {r["originalId"]:r["atomIds"] for r in book["coverageMap"]}
    add("Research 原始覆盖条目", (item(c["id"],c["label"],union(atom_dest(atoms[k]) for k in coverage[c["id"]]),"目录已映射；进入原主题","#lesson/"+c["canonicalNode"]) for c in catalog["concepts"]))
    add("专题讲解", (item(str(r["day"]),r["title"],union(lesson_dest(u["nodeId"]) for u in r["units"]),"专题算例、对照练习、原文与长线先修","#route/"+str(r["day"])) for r in read("route")))
    add("跨领域数学结构", (item(c["id"], c["title"], c["courses"], c["relation"], "#structures/"+c["id"]) for c in read("shared-structures")["cases"]))
    seminars = {**read("course-seminars"), "302":read("optimization-seminar")}
    assert {"E3 " + key for key in seminars} == courses
    add("课程中文讲义",(item(key,seminar["title"],["E3 " + key],"讲义、原文与配套实验","#seminar/"+key) for key,seminar in sorted(seminars.items())))
    reading_guides = read("lesson-reading-guides")
    assert set(reading_guides) == lessons, "Every authored course needs its own reading guide"
    add("原课逐点导读",(item(key,catalog_nodes[key]["name"],lesson_dest(key),"原文、实验预测与研究练习","#lesson/"+key+"?section=reading-guide") for key in sorted(reading_guides)))
    intake_courses = grouped([
        ("301","ffc mhc"), ("202 301","modality-alignment"), ("204 304","world-models"),
        ("203 204 304","counterfactual-world-models"), ("401 501","spider"),
        ("401 402","virtual-cell"), ("304 501","molrsi"), ("302","cs312")
    ])
    add("新内容取舍与短讲",(item(row["id"],row["title"],intake_courses[row["id"]],"已配原文、算例与自测","#intake/"+row["id"]) for row in config["intake"]))
    scripts = {r["file"]:r for r in read("code-run-report")["results"]}
    script_courses = {"day-one-training.py":course_ids("301 302"), "optimization-stability.R":course_ids("302"), "shared-structures.R":course_ids("102 201 202 204 302 304"),
                      "validation-records.R":course_ids("201 302 402 601")}
    code_rows = []
    for f in sorted((RESEARCH / "examples").iterdir()):
        if not f.is_file() or f.suffix not in (".R",".py",".mjs",".js"):
            continue
        if f.name in scripts:
            report = scripts[f.name]
            dest = lesson_dest(report["id"])
            matches = report["ok"] and hashlib.sha256(f.read_bytes()).hexdigest() == report["sha256"]
            status = "脚本与已有成功运行记录的哈希一致" if matches else "脚本需重新运行核对"
        else:
            dest = script_courses[f.name]
            status = "独立专题脚本；不计入原课运行报告"
        code_rows.append(item(f.name,f.name,dest,status,"examples/"+f.name))
    add("示例代码文件",code_rows)
    lab_js = (RESEARCH / "js/labs.js").read_text()
    lab_meta = re.findall(r"\{id:'([^']+)',title:'([^']+)',nodeId:'([^']+)'\}",lab_js)
    assert len(lab_meta) >= read("build-report")["interactiveLabs"], "Check lab inventory format"
    add("交互数学实验",(item(k,t,lesson_dest(n),"可在浏览器改动参数","#labs/"+k) for k,t,n in lab_meta))
    add("Research 自测题",(item(q["id"],q["prompt"],lesson_dest(q["nodeId"]),q["type"],"#lesson/"+q["nodeId"]+"?section=questions") for q in read("questions")))
    add("技术对比",(item(c["id"],c["title"],union(lesson_dest(n) for n in c["nodes"]),"已写对照" if c["status"]=="ready" else "对照框架，待扩展","#compare/"+c["id"]) for c in read("comparisons")))
    add("既有专题论文",(item(p["id"],p["title"],union(lesson_dest(n) for n in p["nodes"]),{"pending":"待核对具体文献","bibliography":"已核对书目或摘要","reviewed":"已审阅指定范围"}[p["status"]],"#papers/"+p["id"]) for p in read("papers")))
    config["audit"] = {
        "scope":"逐项读取当前主站与 Research 发布源。课程归属用于查找材料，跨学科项目可属于多门。主站知识点的链接指向原路线指定的第一项练习或查阅卡。不同清单有交叉，数量不可相加作为学习成果。教学与索引状态依据专题正文，个人掌握需要独立作业或自评。",
        "counts":counts, "groups":groups
    }
    output = CONTENT / "curriculum-map.json"
    output.write_text(json.dumps(config, ensure_ascii=False, indent=2) + "\n")
    for entry in counts:
        print(f"{entry['title']} {entry['count']}")

if __name__ == "__main__":
    build()
