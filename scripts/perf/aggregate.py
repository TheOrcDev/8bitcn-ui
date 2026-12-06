"""Aggregate perf runs into medians, print the baseline-style tables, check budgets.

python3 -I scripts/perf/aggregate.py <perf dir> [--label ci] [--markdown out.md] [--enforce]

<perf dir> holds lh/<label>/<form>/*.json and pw/<label>/<profile>/*.json written by
lh-run.mjs and pw-measure.mjs. Writes <perf dir>/summary.json. Compares against
baseline.json (see its "source") and checks budgets.json next to this file.
Budgets fail the run (exit 1) only when budgets.json has "enforce": true or --enforce is passed.
"""

import argparse
import glob
import json
import os
import statistics
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
PAGES = [
    "/",
    "/v2",
    "/docs/components/button",
    "/docs/blocks/dashboard/dashboard-01",
    "/docs/blocks/gaming/audio-settings",
    "/docs/blocks/layout/not-found-brick-breaker",
    "/docs/blocks/gaming",
]

ap = argparse.ArgumentParser()
ap.add_argument("root")
ap.add_argument("--label", default="ci")
ap.add_argument("--markdown")
ap.add_argument("--enforce", action="store_true")
args = ap.parse_args()


def med(vals):
    vals = [v for v in vals if v is not None]
    return round(statistics.median(vals), 3) if vals else None


def load_runs(kind, form):
    groups = defaultdict(list)
    for f in glob.glob(os.path.join(args.root, kind, args.label, form, "*.json")):
        with open(f) as fh:
            d = json.load(fh)
        groups[d["path"]].append(d)
    return groups


out = {"lh": {}, "pw": {}}
for form in ("mobile", "desktop"):
    for path, runs in load_runs("lh", form).items():
        m = {
            "runs": len(runs),
            "score": med([r["score"] for r in runs]),
            "requests": med([r["requests"] for r in runs]),
            "totalKB": med([r["totalKB"] for r in runs]),
            "domSize": med([r["domSize"] for r in runs]),
            "mainThreadMs": med([r["mainThreadMs"] for r in runs]),
            "bootupMs": med([r["bootupMs"] for r in runs]),
            "unusedJsKB": med([r["unusedJsKB"] for r in runs]),
        }
        for k in ("FCP", "LCP", "TBT", "CLS", "SI", "TTI", "TTFB", "maxFID"):
            m[k] = med([r["metrics"].get(k) for r in runs])
        for t in ("script", "stylesheet", "font", "image", "document", "other", "third-party"):
            m[f"{t}KB"] = med([r["byType"].get(t, {}).get("transferKB") for r in runs])
            m[f"{t}Req"] = med([r["byType"].get(t, {}).get("requests") for r in runs])
        m["lcpElement"] = runs[0].get("lcpElement")
        m["renderBlocking"] = runs[0].get("renderBlocking")
        m["fonts"] = runs[0].get("fonts")
        m["topImages"] = runs[0].get("images", [])[:5]
        m["topJs"] = runs[0].get("jsReqs", [])[:8]
        m["css"] = runs[0].get("css")
        out["lh"].setdefault(form, {})[path] = m
    for path, runs in load_runs("pw", form).items():
        m = {"runs": len(runs)}
        for k in ("ttfb", "fcp", "lcp", "cls", "dcl", "load", "tbtAfterFcp", "longTaskTotal", "reactInjectAt", "firstCommitAt", "hydratedAt", "hydrationWindow", "commitsDuringLoad", "domNodesInitial", "domNodesAfterScroll"):
            m[k] = med([r.get(k) for r in runs])
        for k in ("requests", "kB", "js", "css", "font", "img", "jsReq"):
            m["initial_" + k] = med([r["initial"].get(k) for r in runs])
            m["after_" + k] = med([r["afterScroll"].get(k) for r in runs])
        inter = defaultdict(list)
        for r in runs:
            for i in r.get("interactions", []):
                if "maxEventMs" in i:
                    inter[i["name"]].append(i["maxEventMs"])
        m["interactions"] = {k: med(v) for k, v in inter.items()}
        m["lcpEl"] = runs[0].get("lcpEl")
        out["pw"].setdefault(form, {})[path] = m

os.makedirs(args.root, exist_ok=True)
with open(os.path.join(args.root, "summary.json"), "w") as fh:
    json.dump(out, fh, indent=1)
with open(os.path.join(HERE, "baseline.json")) as fh:
    base = json.load(fh)
with open(os.path.join(HERE, "budgets.json")) as fh:
    budgets = json.load(fh)
enforce = args.enforce or budgets.get("enforce", False)


def fmt(v, digits=0):
    if v is None:
        return "–"
    if digits:
        return f"{v:.{digits}f}"
    return f"{v:,.0f}"


def cell(cur, old, digits=0):
    """'now (was)' so every cell reads against the d4aba3e baseline."""
    if old is None:
        return fmt(cur, digits)
    return f"{fmt(cur, digits)} ({fmt(old, digits)})"


md = []
txt = []


def table(title, cols, rows):
    md.append(f"\n**{title}**\n")
    md.append("| " + " | ".join(cols) + " |")
    md.append("|" + "|".join(["---"] + ["--:"] * (len(cols) - 1)) + "|")
    for r in rows:
        md.append("| " + " | ".join(r) + " |")
    txt.append(f"\n== {title}")
    widths = [max(len(str(x)) for x in col) for col in zip(cols, *rows)]
    for r in [cols, *rows]:
        txt.append("  ".join(str(x).ljust(w) if i == 0 else str(x).rjust(w) for i, (x, w) in enumerate(zip(r, widths))))


LH_COLS = [("score", 0), ("FCP", 0), ("LCP", 0), ("TBT", 0), ("CLS", 3), ("scriptKB", 1), ("fontKB", 1), ("imageKB", 1), ("totalKB", 1), ("requests", 0)]
PW_COLS = [("fcp", 0), ("lcp", 0), ("hydratedAt", 0), ("tbtAfterFcp", 0), ("commitsDuringLoad", 0), ("initial_js", 1), ("initial_kB", 1), ("after_kB", 1), ("cls", 3)]
HEAD = {"score": "score", "FCP": "FCP ms", "LCP": "LCP ms", "TBT": "TBT ms", "CLS": "CLS", "scriptKB": "JS KB", "fontKB": "font KB", "imageKB": "img KB", "totalKB": "total KB", "requests": "req", "fcp": "FCP ms", "lcp": "LCP ms", "hydratedAt": "hydrated ms", "tbtAfterFcp": "TBT ms", "commitsDuringLoad": "commits", "initial_js": "JS KB", "initial_kB": "total KB", "after_kB": "after scroll KB", "cls": "CLS"}

for kind, cols, name in (("lh", LH_COLS, "Lighthouse"), ("pw", PW_COLS, "Playwright, DevTools throttling")):
    for form in ("mobile", "desktop"):
        cur = out[kind].get(form, {})
        if not cur:
            continue
        rows = []
        for p in PAGES:
            m = cur.get(p)
            if not m:
                continue
            b = base[kind].get(form, {}).get(p, {})
            rows.append([p] + [cell(m.get(k), b.get(k), d) for k, d in cols])
        runs = max(m["runs"] for m in cur.values())
        table(f"{name} {form}, median of {runs} ({base.get('label', 'baseline')} in brackets)", ["page"] + [HEAD[k] for k, _ in cols], rows)

# Budgets: Lighthouse mobile medians per route. "Images" is image bytes loaded before
# any scrolling, which Lighthouse never does, so it stands in for above-the-fold images.
# Two tiers: `targets` are the plan's goals for every route; `ceilings` are per-route
# limits for routes not at a target yet, so they can't regress. A value over its
# target but within its ceiling is reported (🟡) without failing; over the limit
# that applies (the ceiling if the route has one, else the target) fails (❌).
failures = []
lh_mobile = out["lh"].get("mobile", {})
targets = budgets["targets"]
ceilings = budgets.get("ceilings", {})
METRICS = (("scriptKB", "JS KB"), ("imageKB", "img KB"), ("LCP", "LCP ms"), ("CLS", "CLS"))
brows = []
for p in PAGES:
    m = lh_mobile.get(p)
    if not m:
        continue
    row = [p]
    for key, label in METRICS:
        v = m.get(key) or 0
        digits = 3 if key == "CLS" else 0
        limit = ceilings.get(p, {}).get(key, targets[key])
        if v <= targets[key]:
            mark = "✅"
        elif v <= limit:
            mark = "🟡"
        else:
            mark = "❌"
            failures.append(f"{p}: {label} {fmt(v, digits)} > {limit}")
        row.append(f"{mark} {fmt(v, digits)}")
    brows.append(row)
if brows:
    mode = "enforced" if enforce else "report-only"
    table(
        f"Budgets ({mode}). Targets: JS ≤ {targets['scriptKB']} KB, images at load ≤ {targets['imageKB']} KB, mobile LCP ≤ {targets['LCP']} ms, CLS ≤ {targets['CLS']}. ✅ at target, 🟡 over target but within the route's ceiling (budgets.json), ❌ over the limit",
        ["page", "JS KB", "img KB", "LCP ms", "CLS"],
        brows,
    )

print("\n".join(txt))
if failures:
    print(f"\n{len(failures)} budget(s) over ({'enforced' if enforce else 'report-only'}):")
    for f in failures:
        print("  " + f)
if args.markdown:
    with open(args.markdown, "w") as fh:
        fh.write("\n".join(md) + "\n")
        if failures:
            fh.write(f"\n{len(failures)} budget(s) over{'' if enforce else ' (report-only, not failing)'}:\n\n")
            fh.writelines(f"- {f}\n" for f in failures)
if not lh_mobile:
    print("No Lighthouse mobile runs found", file=sys.stderr)
    if args.markdown:
        with open(args.markdown, "a") as fh:
            fh.write("\nNo Lighthouse mobile runs found: see the Measure (lh) job.\n")
    sys.exit(1)
sys.exit(1 if failures and enforce else 0)
