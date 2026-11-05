"""Refresh the forest-plot data embedded in projects/football-causality.html from a rerun results.csv.

Only needed if the rerun output changes. Usage (Python 3, standard library only):

    python tools/update_forest_data.py path/to/rerun/results.csv
"""
import csv
import json
import re
import sys
from pathlib import Path

PAGE = Path(__file__).resolve().parent.parent / "projects" / "football-causality.html"


def main(csv_path):
    rows = []
    with open(csv_path, newline="") as f:
        for r in csv.DictReader(f):
            if r["spec"] not in ("points only", "consistent composite (opp. rating /5 both windows)"):
                continue
            rows.append(dict(spec=r["spec"], method=r["method"], bootstrap=r["bootstrap"],
                             point=round(float(r["point"]), 4), lo=round(float(r["lo"]), 4),
                             hi=round(float(r["hi"]), 4), excludes_zero=r["excludes_zero"] == "True"))
    page = PAGE.read_text(encoding="utf-8")
    new, n = re.subn(r'(<script type="application/json" id="forest-data">).*?(</script>)',
                     lambda m: m.group(1) + json.dumps(rows, separators=(",", ":")) + m.group(2), page, flags=re.S)
    if n != 1:
        sys.exit("Could not find the forest-data block in " + str(PAGE))
    PAGE.write_text(new, encoding="utf-8")
    print(f"Updated {len(rows)} rows in {PAGE}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
