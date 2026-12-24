"""Refresh the static GitHub contribution graph and its date range."""

from datetime import date, timedelta
from html.parser import HTMLParser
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


def main():
    calendar = Calendar()
    request = Request(f"https://github.com/users/{OWNER}/contributions",
                      headers={"User-Agent": "portfolio-activity-sync"})
    with urlopen(request, timeout=30) as response:
        calendar.feed(response.read().decode())
    if not calendar.days:
        raise ValueError("Missing GitHub contribution calendar")

    end = max(calendar.days)
    start = end - timedelta(days=(end.weekday()+1) % 7 + 19*7)
    svg = DOCS / "assets/activity.svg"
    head = svg.read_text().split("</style>", 1)[0] + "</style>\n"
    cells = []
    for i in range((end-start).days+1):
        day = start + timedelta(days=i)
        level = calendar.days[day]
        cells.append(f'<rect x="{i//7*15}" y="{i%7*15}" width="12" height="12" rx="2" class="level-{level}"><title>{day} · activity level {level} of 4</title></rect>')

    period = f"{start:%d %b %Y} – {end:%d %b %Y}"
    page = DOCS / "index.html"
    updated, count = re.subn(r'(?<=<small class="calendar-period">)[^<]*(?=</small>)',
                             period, page.read_text())
    if count != 1:
        raise ValueError("Expected one calendar date range")
    page.write_text(updated)
    svg.write_text(head + "\n".join(cells) + "\n</svg>\n")


if __name__ == "__main__":
    main()
