"""Refresh the static homepage from the public GitHub profile before deployment."""
from datetime import date, datetime, timedelta
from html import escape
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
from urllib.error import HTTPError
from urllib.parse import quote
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
    headers = {"User-Agent": "portfolio-activity-sync"}
    if url.startswith("https://api.github.com/") and os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    with urlopen(Request(url, headers=headers), timeout=30) as response:
        return response.read().decode()


def recent_activity():
    latest = []
    page = 1
    while True:
        repos = json.loads(fetch(f"https://api.github.com/users/{OWNER}/repos?sort=pushed&direction=desc&per_page=100&page={page}"))
        for repo in repos:
            # Older repositories cannot outrank the three activities already selected.
            if len(latest) == 3 and repo["pushed_at"] < latest[-1][1]["timestamp"]:
                return latest
            name = repo["full_name"]
            activity = json.loads(fetch(f"https://api.github.com/repos/{quote(name)}/activity?actor={OWNER}&per_page=1"))
            if activity:
                latest.append((name, activity[0]))
                latest.sort(key=lambda item: item[1]["timestamp"], reverse=True)
                latest = latest[:3]
        if len(repos) < 100:
            return latest
        page += 1


def commit_count(repo, activity):
    before, after = activity["before"], activity["after"]
    if not before.strip("0") or not after.strip("0"):
        return None
    comparison = f"https://api.github.com/repos/{quote(repo)}/compare/{before}...{after}?per_page=1"
    try:
        return json.loads(fetch(comparison))["ahead_by"]
    except HTTPError as error:
        if error.code not in (404, 409, 422):
            raise
        return None


def activity_row(repo, activity):
    kind = activity["activity_type"]
    branch = escape(activity["ref"].removeprefix("refs/heads/"))
    actions = {
        "branch_creation": "created branch",
        "branch_deletion": "deleted branch",
        "pr_merge": "merged into",
        "merge_queue_merge": "merged into",
        "force_push": "force-pushed to",
    }
    if kind == "push":
        count = commit_count(repo, activity)
        action = "pushed to" if count is None else f"pushed {count} commit{'' if count == 1 else 's'} to"
    else:
        action = actions.get(kind, "updated")
    timestamp = activity["timestamp"]
    occurred = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
    return (f'<li><a href="https://github.com/{quote(repo)}" target="_blank" rel="noopener">'
            f'{action} {branch} <small>{escape(repo)} · <time datetime="{escape(timestamp)}">'
            f'{occurred:%d %b %Y, %H:%M UTC}</time></small></a></li>')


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

    rows = [activity_row(repo, entry) for repo, entry in recent_activity()]
    activity = ('<ul id="activity">\n' + '\n'.join(rows) + '\n</ul>'
                if rows else '<p class="meta">no recent public repository activity</p>')
    period = f"{start:%d %b %Y} – {end:%d %b %Y}"
    content = (f'<a href="https://github.com/{OWNER}" target="_blank" rel="noopener"><img class="calendar" src="./assets/activity.svg" '
               f'alt="GitHub contribution calendar, {period}"></a><small>{period}</small>\n'
               '<h3 class="recent">recent activity</h3>\n' + activity)
    page = DOCS / "index.html"
    updated, count = re.subn(r"(?<=<!-- github-activity:start -->).*?(?=<!-- github-activity:end -->)",
                             lambda _: "\n"+content+"\n", page.read_text(), flags=re.S)
    if count != 1:
        raise ValueError("Expected one activity section")
    page.write_text(updated)
    svg.write_text(head + "\n".join(cells) + "\n</svg>\n")


if __name__ == "__main__":
    main()
