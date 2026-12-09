"""Refresh the static homepage from the public GitHub profile before deployment."""
from datetime import date, datetime, timedelta
from html import escape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

OWNER = "Bhargavvvvvv"
DOCS = Path(__file__).resolve().parents[1] / "docs"


class Calendar(HTMLParser):
    def __init__(self):
        super().__init__()
        self.days = {}

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if tag == "td" and fields.get("data-level") in {"0", "1", "2", "3", "4"}:
            self.days[date.fromisoformat(fields["data-date"])] = int(fields["data-level"])


def fetch(url):
    with urlopen(Request(url, headers={"User-Agent": "portfolio-activity-sync"}), timeout=30) as response:
        return response.read().decode()


def main():
    calendar = Calendar()
    calendar.feed(fetch(f"https://github.com/users/{OWNER}/contributions"))
    end = max(calendar.days)
    start = end - timedelta(days=(end.weekday()+1) % 7 + 19*7)
    svg = DOCS / "assets/activity.svg"
    head = svg.read_text().split("</style>", 1)[0] + "</style>\n"
    cells = []
    for i in range((end-start).days+1):
        day = start + timedelta(days=i)
        level = calendar.days[day]
        cells.append(f'<rect x="{i//7*15}" y="{i%7*15}" width="12" height="12" rx="2" class="level-{level}"><title>{day} · activity level {level} of 4</title></rect>')

    repos = json.loads(fetch(f"https://api.github.com/users/{OWNER}/repos?sort=pushed&direction=desc&per_page=3"))
    rows = []
    for repo in repos:
        pushed = datetime.fromisoformat(repo["pushed_at"].replace("Z", "+00:00"))
        name = escape(repo["name"])
        rows.append(f'<div><a href="https://github.com/{OWNER}/{name}">{name}</a><small>last push · {pushed:%d %b %Y}</small></div>')
    period = f"{start:%d %b %Y} – {end:%d %b %Y}"
    content = (f'<a href="https://github.com/{OWNER}"><img class="calendar" src="./assets/activity.svg" '
               f'alt="GitHub contribution calendar, {period}"></a><small>{period}</small>\n'
               '<h3 class="recent">recent repository activity</h3>\n<div id="activity">'+''.join(rows)+'</div>')
    page = DOCS / "index.html"
    updated, count = re.subn(r"(?<=<!-- github-activity:start -->).*?(?=<!-- github-activity:end -->)",
                             lambda _: "\n"+content+"\n", page.read_text(), flags=re.S)
    if count != 1:
        raise ValueError("Expected one activity section")
    page.write_text(updated)
    svg.write_text(head + "\n".join(cells) + "\n</svg>\n")


if __name__ == "__main__":
    main()
