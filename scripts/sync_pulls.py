"""Refresh the collaboration record and repository stars for GitHub Pages."""

from datetime import date, timedelta
import json
import os
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import Request, urlopen

OWNER = "Bhargavvvvvv"
RECORD = Path(__file__).resolve().parents[1] / "docs" / "pressing.json"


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
        repo = match.group(1)
        if repo not in counts:
            count = github(f"repos/{repo}")["stargazers_count"]
            if type(count) is not int or count < 0:
                raise ValueError(f"Invalid star count for {repo}")
            counts[repo] = count
        merged = item["pull_request"]["merged_at"]
        if not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ", merged):
            raise ValueError("Invalid merge timestamp")
        rows.append([url, item["title"], merged, counts[repo]])
    if not rows:
        raise ValueError("Missing merged pull requests")
    return rows


def main():
    items = fetch(date(2008, 1, 1), date.today() + timedelta(days=1))
    items = [item for item in items
             if not item["html_url"].lower().startswith(f"https://github.com/{OWNER.lower()}/")]
    RECORD.write_text(json.dumps(render(items), ensure_ascii=False, indent=2) + "\n")
    print(f"Synced {len(items)} public merged pull requests")


if __name__ == "__main__":
    main()
