// Reads props out of the React Server Components payload that Next inlines in
// a page's HTML (`self.__next_f.push` scripts).

const FLIGHT_SCRIPT =
  /<script>self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g;
const JSON_ROW = /^[[{"]/;
const HEX_ID = /^[0-9a-f]+$/;
const HTTP_URL = /^https?:\/\//;

/** Concatenated RSC payload from the inline `self.__next_f.push` scripts. */
function flightPayload(html) {
  let payload = "";
  for (const [, args] of html.matchAll(FLIGHT_SCRIPT)) {
    const [kind, chunk] = JSON.parse(args);
    if (kind === 1) {
      payload += chunk;
    }
  }
  return Buffer.from(payload);
}

/** RSC rows by id: text rows (`T<len>,`) as strings, others as raw lines. */
function flightRows(buf) {
  const rows = new Map();
  let pos = 0;
  while (pos < buf.length) {
    const colon = buf.indexOf(":", pos);
    if (colon === -1) {
      break;
    }
    const id = buf.subarray(pos, colon).toString();
    if (!HEX_ID.test(id)) {
      // Not at a row start; skip to the next line.
      const nl = buf.indexOf("\n", pos);
      pos = nl === -1 ? buf.length : nl + 1;
      continue;
    }
    if (buf[colon + 1] === "T".charCodeAt(0)) {
      const comma = buf.indexOf(",", colon);
      const length = Number.parseInt(
        buf.subarray(colon + 2, comma).toString(),
        16
      );
      rows.set(id, {
        text: buf.subarray(comma + 1, comma + 1 + length).toString(),
      });
      pos = comma + 1 + length;
      continue;
    }
    const nl = buf.indexOf("\n", colon);
    const end = nl === -1 ? buf.length : nl;
    rows.set(id, { line: buf.subarray(colon + 1, end).toString() });
    pos = end + 1;
  }
  return rows;
}

function resolveFlightString(value, rows) {
  if (value.startsWith("$$")) {
    return value.slice(1);
  }
  if (value.startsWith("$")) {
    const row = rows.get(value.slice(1));
    if (row?.text !== undefined) {
      return row.text;
    }
  }
  return value;
}

/** Finds the DocsCopyPage props `{ page, url }` anywhere in a JSON value. */
function findCopyPageProps(value) {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const found = findCopyPageProps(entry);
      if (found) {
        return found;
      }
    }
    return null;
  }
  if (value && typeof value === "object") {
    if (
      typeof value.page === "string" &&
      typeof value.url === "string" &&
      HTTP_URL.test(value.url)
    ) {
      return value;
    }
    return findCopyPageProps(Object.values(value));
  }
  return null;
}

/**
 * The DocsCopyPage props `{ page, url }` read from the page's RSC data:
 * `page` is the markdown the Copy Page button copies, `url` feeds its links.
 */
export function copyPageProps(html) {
  const rows = flightRows(flightPayload(html));
  for (const row of rows.values()) {
    if (row.line && JSON_ROW.test(row.line)) {
      let parsed;
      try {
        parsed = JSON.parse(row.line);
      } catch {
        continue;
      }
      const props = findCopyPageProps(parsed);
      if (props) {
        return {
          page: resolveFlightString(props.page, rows),
          url: resolveFlightString(props.url, rows),
        };
      }
    }
  }
  return null;
}
