"""Render the long-route lessons into the main site's existing guide cards."""
import json
import re
from collections import defaultdict
from html import escape
from pathlib import Path

research = Path(__file__).resolve().parents[1]
content = research / "content"
page = research.parent / "index.html"


def read(name):
    return json.loads((content / (name + ".json")).read_text())


def anchor(href, label):
    return f'<a href="{escape(href, quote=True)}">{escape(label)}</a>'


def section(title, text):
    return '<h4>' + escape(title) + '</h4><p>' + escape(text) + '</p>'


def render_lesson(step, lesson, daily_links, materials, structures):
    reading = lesson["reading"]
    source_link = anchor(reading["url"], reading["title"])
    cite = escape(f'{reading["authors"]} · {reading["year"]} · {reading["role"]}')
    quiz = ('<h4>换一个条件</h4><p>' + escape(lesson["question"]) + '</p>'
            '<details><summary>核对答案</summary><p>' + escape(lesson["answer"]) + '</p></details>')
    further = []
    for day, title in sorted(daily_links.items()):
        section_id = 'day-one' if day == 1 else 'day-' + str(day)
        href = f'./research/#route/{day}?section={section_id}-research-task'
        further.append(anchor(href, f'短线 Day {day} · {title}'))
    for item in materials:
        href = './research/#intake/' + item["id"]
        further.append(anchor(href, item["title"]) + ' · ' + escape(item["decision"]))
    follow = ('<details><summary>对应的短线练习与选读</summary><ul>' +
              ''.join('<li>' + entry + '</li>' for entry in further) + '</ul></details>') if further else ''
    transfer = ''
    if step == 'B001':
        transfer = section('寻找共同数学结构', '先定义两个问题各自要保留的量，再写出状态、测量和操作的对应。检验哪一条结论可以搬过去，改变哪一个条件会使它失效。')
        transfer += anchor('./research/#structures', '比较四个跨领域算例')
    for item in structures:
        transfer += section('跨领域推导', item['long'][step])
        transfer += anchor('./research/#structures/' + item['id'], item['title'])
    return ('<!--e3-long-start--><section class="route-teaching" data-long-lesson="' + step + '">'
            '<h3>本步短讲</h3><p>' + escape(lesson["lecture"]) + '</p>'
            + section('跟着算一遍', lesson["example"]) + quiz
            + '<h4>对应原文</h4><p>' + source_link + '<br><small>' + cite + '</small></p>'
            + '<p>' + escape(reading["focus"]) + '</p>' + transfer + follow + '</section><!--e3-long-end-->')


config = read("curriculum-map")
courses = {course["id"]: course["title"] for course in config["courses"]}
long_route = read("long-route-lessons")
short_route = read("short-route-practice")
titles = {item["day"]: item["title"] for item in read("route")}
days_by_step = defaultdict(dict)
materials_by_step = defaultdict(list)
for day, exercise in short_route.items():
    for foundation in exercise["foundations"]:
        days_by_step[foundation["step"]][int(day)] = titles[int(day)]
for placement in [item["placement"] for item in config["intake"]] + [m["routeExample"] for m in config["modules"]]:
    days_by_step[placement["step"]][placement["day"]] = titles[placement["day"]]
for item in config["intake"]:
    materials_by_step[item["placement"]["step"]].append(item)

structures_by_step = defaultdict(list)
for item in read('shared-structures')['cases']:
    for step in item['long']:
        structures_by_step[step].append(item)

text = page.read_text()
text = re.sub(r'<!--e3-long-start-->.*?<!--e3-long-end-->', '', text, flags=re.S)
text = re.sub(r'<p class="research-crosslink">.*?</p>', '', text)
by_anchor = {}
for group in config["audit"]["groups"]:
    if group["title"] in {"E3 主站学习步骤", "主站大学课程目录", "主站领域查阅卡"}:
        for item in group["items"]:
            if item["courseIds"]:
                by_anchor[item["href"].split("#")[1]] = item["courseIds"]

expected = {key.removeprefix('guide-') for key in by_anchor if key.startswith('guide-')}
assert set(long_route) == expected, "Every step needs its own lesson"
assert set(structures_by_step) <= expected, "Unknown step in a shared structure"
assert set(days_by_step) <= expected, "Unknown step in a short-route cross-reference"
for element_id, course_ids in by_anchor.items():
    is_step = element_id.startswith("guide-")
    tag_end = "</summary>" if is_step else "</h3>"
    start = text.index('id="' + element_id + '"')
    index = text.index(tag_end, start) + len(tag_end)
    links = [anchor("./research/#syllabus/" + cid.split()[1], cid + " " + courses[cid]) for cid in course_ids]
    navigation = '<p class="research-crosslink"><b>对应课程与讲义</b>　' + ' · '.join(links) + '</p>'
    if is_step:
        step = element_id[6:]
        navigation = render_lesson(step, long_route[step], days_by_step[step], materials_by_step[step], structures_by_step[step]) + navigation
    text = text[:index] + navigation + text[index:]
page.write_text(text)
print(f"Rendered {len(expected)} long-route lessons and linked {len(by_anchor)} main-site teaching entries")
