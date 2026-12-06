#!/usr/bin/env bash
# Measure the 7 baseline routes against a running `pnpm start`.
# Usage: scripts/perf/run.sh <lh|pw> <baseUrl> [runs=3] [forms="mobile"] [label=ci]
# Then: python3 -I scripts/perf/aggregate.py .perf --label <label>
# First time: pnpm install --dir scripts/perf
set -u
cd "$(dirname "$0")"
TOOL="$1"
BASE="$2"
RUNS="${3:-3}"
FORMS="${4:-mobile}"
LABEL="${5:-ci}"
PAGES=(/ /v2 /docs/components/button /docs/blocks/dashboard/dashboard-01 /docs/blocks/gaming/audio-settings /docs/blocks/layout/not-found-brick-breaker /docs/blocks/gaming)
for form in $FORMS; do
  case "$TOOL" in
    lh) timeout 2400 node lh-run.mjs "$LABEL" "$BASE" "$RUNS" "$form" "${PAGES[@]}" < /dev/null ;;
    pw) timeout 3000 node pw-measure.mjs "$LABEL" "$BASE" "$RUNS" "$form" "${PAGES[@]}" < /dev/null ;;
    *) echo "unknown tool $TOOL (lh|pw)" >&2; exit 2 ;;
  esac
done
