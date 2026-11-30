"""Connect the existing E3 teaching entries to the course map in the published HTML."""
import json
from html import escape
from pathlib import Path
import re

research = Path(__file__).resolve().parents[1]
config = json.loads((research / "content/curriculum-map.json").read_text())
courses = {c["id"]: c["title"] for c in config["courses"]}
page = research.parent / "index.html"
text = page.read_text()
# Only this script writes these marked navigation paragraphs.
text = re.sub(r'<p class="research-crosslink">.*?</p>', '', text)
by_anchor = {}
for group in config["audit"]["groups"]:
    if group["title"] not in {"E3 主站学习步骤", "主站大学课程目录", "主站领域查阅卡"}:
        continue
    for item in group["items"]:
        if item["courseIds"]:
            by_anchor[item["href"].split("#")[1]] = item["courseIds"]
for anchor, ids in by_anchor.items():
    destination = "</summary>" if anchor.startswith("guide-") else "</h3>"
    marker = 'id="' + anchor + '"'
    index = text.index(destination, text.index(marker)) + len(destination)
    links = []
    for course_id in ids:
        number = course_id.split()[1]
        label = escape(course_id + " " + courses[course_id])
        links.append(f'<a href="./research/#syllabus/{number}">{label}</a>')
    navigation = '<p class="research-crosslink"><b>对应课程与讲义</b>　' + ' · '.join(links) + '</p>'
    text = text[:index] + navigation + text[index:]
page.write_text(text)
print(f"Linked {len(by_anchor)} main-site teaching entries")
