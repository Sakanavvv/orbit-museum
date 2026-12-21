"""Rebuild the gallery's 72-flight archive from NASA's June 2024 PDF.

Usage: python3 extract_log.py flight-log.pdf [path/to/pdftotext]
"""

import calendar
import datetime
import json
from pathlib import Path
import re
import subprocess
import sys

SOURCE = "https://science.nasa.gov/wp-content/uploads/2024/06/ingenuity-helicopter-flight-log.pdf"
DESTINATION = Path(__file__).resolve().parents[1] / "Assets" / "StreamingAssets" / "flights.json"
DATE_COLUMNS = [(28, 45), (12, 24), (13, 25), (24, 36)]
DATES = re.compile(r"\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d+),\s+(202[1-4])\b")
# Imperial columns are rounded. Keep the metric columns directly from the log.
NUMBERS = re.compile(
    r"^\s*(\d{1,2})\s+(\d{2,4})\s+\S\s+.*?\s+"
    r"(\d{1,3})\s+(?:~[\d,]+|0)\s+(\d{1,2})\s+~\d+\s+"
    r"([\d.]+)\s+(?:~[\d.]+|0)\s+([\d.]+)",
    re.MULTILINE,
)


def parse(text):
    flights = []
    pages = [page for page in text.split("\f") if page.strip()]
    if len(pages) != len(DATE_COLUMNS):
        raise ValueError("Unexpected document length. Check the source PDF.")
    for i, (page, (left, right)) in enumerate(zip(pages, DATE_COLUMNS), 1):
        # Several dates wrap across two or three lines within their column.
        column = " ".join(row[left:right] for row in page.splitlines())
        dates = DATES.findall(column)
        numbers = NUMBERS.findall(page)
        if len(numbers) != len(dates):
            raise ValueError(f"Unmatched dates or measurements on page {i}.")
        for (month, day, year), (number, sol, distance, altitude, speed, duration) in zip(dates, numbers):
            date = datetime.date(int(year), list(calendar.month_abbr).index(month), int(day)).isoformat()
            if int(number) != len(flights) + 1 or (flights and date <= flights[-1]["date"]):
                raise ValueError(f"Unexpected flight order at row {number}.")
            flights.append({
                "id": int(number), "sol": int(sol), "date": date,
                "distance": int(distance), "altitude": int(altitude),
                "speed": float(speed), "duration": float(duration),
            })
    if (len(flights) != 72 or sum(f["distance"] for f in flights) != 16971
            or sum(round(f["duration"] * 10) for f in flights) != 77313
            or max(f["altitude"] for f in flights) != 24 or max(f["speed"] for f in flights) != 10):
        raise ValueError("Table totals changed. Verify the source before regenerating the archive.")
    return flights


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    command = sys.argv[2] if len(sys.argv) > 2 else "pdftotext"
    contents = subprocess.check_output([command, "-layout", sys.argv[1], "-"]).decode("utf-8")
    data = {
        "flights": parse(contents),
        "source": SOURCE,
        "dateZone": "America/Los_Angeles",
        "units": {"distance": "m", "altitude": "m", "speed": "m/s", "duration": "s"},
    }
    encoded = json.dumps(data, indent=2) + "\n"
    if not DESTINATION.exists() or DESTINATION.read_text() != encoded:
        DESTINATION.write_text(encoded, encoding="utf-8")
    print("Validated 72 flights and 16,971 m of horizontal travel.")
