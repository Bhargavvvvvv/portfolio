"""Generate the public, newest-merged-first list without visitor API requests."""

from datetime import date, timedelta
from html import escape
import json
import os
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import Request, urlopen

OWNER = "Bhargavvvvvv"
PAGE = Path(__file__).resolve().parents[1] / "docs" / "index.html"
START, END = "<!-- merged pulls -->", "<!-- end merged pulls -->"


def github(path):
    headers = {"User-Agent": "portfolio-activity-sync"}
    if token := os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = f"Bearer {token}"
    request = Request("https://api.github.com/" + path, headers=headers)
    with urlopen(request, timeout=30) as response:
        return json.load(response)


def search(query, page):
    params = urlencode(dict(q=query, sort="created", order="desc", per_page=100, page=page))
    result = github("search/issues?" + params)
    if result["incomplete_results"]:
        raise ValueError("Incomplete GitHub search")
    return result


def fetch(start, end):
    query = f"author:{OWNER} is:pr is:merged is:public created:{start}..{end}"
    result = search(query, 1)
    count = result["total_count"]
    # GitHub limits each search to 1,000 matches. Split into disjoint windows.
    if count > 1000:
        if start == end:
            raise ValueError("Too many results for a single day")
        mid = start + (end - start) // 2
        return fetch(start, mid) + fetch(mid + timedelta(days=1), end)
    items = result["items"]
    for page in range(2, (count + 99) // 100 + 1):
        items.extend(search(query, page)["items"])
    if len({item["html_url"] for item in items}) != count:
        raise ValueError("GitHub results changed during pagination")
    return items


def render(items):
    rows = []
    counts = {}
    for item in sorted(items, key=lambda x: x["pull_request"]["merged_at"], reverse=True):
        url = item["html_url"]
        match = re.fullmatch(r"https://github\.com/([\w.-]+/[\w.-]+)/pull/(\d+)", url)
        if not match or item["user"]["login"].lower() != OWNER.lower():
            raise ValueError("Unexpected pull request")
        repo, number = match.groups()
        if repo not in counts:
            count = github(f"repos/{repo}")["stargazers_count"]
            if type(count) is not int or count < 0:
                raise ValueError(f"Invalid star count for {repo}")
            counts[repo] = count
        stars = counts[repo]
        star_label = f"{stars:,} GitHub {'star' if stars == 1 else 'stars'} for {repo}"
        merged = item["pull_request"]["merged_at"]
        if not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ", merged):
            raise ValueError("Invalid merge timestamp")
        day = date.fromisoformat(merged[:10])
        label = f"{day.day} {day:%b %Y}"
        rows.append(f'''        <li><a href="{url}" target="_blank" rel="noopener">
          <svg width="20" height="24" aria-hidden="true"><use href="#merge-mark"/></svg>
          <span><strong>{escape(item["title"])}</strong><small>{repo} · #{number}
            <span class="repo-stars" role="img" aria-label="{star_label}" title="{star_label}"><span aria-hidden="true">★</span> {stars:,}</span>
          </small></span>
          <time class="date" datetime="{merged}">{label}</time>
        </a></li>''')
    if not rows:
        raise ValueError("Missing merged pull requests")
    return f'''      <span class="meta">{len(rows)} merged PRs</span>
      <ol class="pull-list" role="list" aria-label="My pull requests, most recently merged first" tabindex="0">
{chr(10).join(rows)}
      </ol>'''


def main():
    items = fetch(date(2008, 1, 1), date.today() + timedelta(days=1))
    items = [item for item in items
             if not item["html_url"].lower().startswith(f"https://github.com/{OWNER.lower()}/")]
    html = PAGE.read_text()
    if html.count(START) != 1 or html.count(END) != 1:
        raise ValueError("Missing pull request section")
    PAGE.write_text(html.split(START)[0] + START + "\n" + render(items) + "\n      " + END + html.split(END)[1])
    print(f"Synced {len(items)} public merged pull requests")


if __name__ == "__main__":
    main()
