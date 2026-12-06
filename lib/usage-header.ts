// The usage header scripts/agent-usage.mjs writes near the top of an 8bit
// component file (after its first statement). Its example has import lines
// and JSX (`<Button asChild>`), so code that scans a file's imports or
// elements with regular expressions reads the file around it. Keep in step
// with splitHeader there.
const HEADER_BLOCK = /(?<=^|\n)\/\*\*\n \* 8bitcn [\s\S]*?\n \*\/\n/;

/** `[before, header, after]`: the file around its usage header ("" if none). */
export function splitUsageHeader(content: string): [string, string, string] {
  const match = HEADER_BLOCK.exec(content);
  if (!match) {
    return [content, "", ""];
  }
  let start = match.index;
  let end = start + match[0].length;
  if (content[end] === "\n") {
    end += 1;
  }
  if (content.slice(start - 2, start) === "\n\n") {
    start -= 1;
  }
  return [
    content.slice(0, start),
    content.slice(start, end),
    content.slice(end),
  ];
}

/** The file without its usage header. */
export function withoutUsageHeader(content: string): string {
  const [before, , after] = splitUsageHeader(content);
  return before + after;
}
