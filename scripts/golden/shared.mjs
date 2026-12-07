// Shared by scripts/golden/snapshot.mjs and scripts/golden/diff.mjs.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";

/** Where snapshots live: $GOLDEN_DIR, else the halve-code artifacts folder. */
export const goldenDir = resolve(
  process.env.GOLDEN_DIR ??
    join(homedir(), "projects/8bitcn-ui-artifacts/halve-code/golden")
);

/** Written next to the captured files; ignored by the diff. */
export const META_FILE = "meta.json";

/** Output of the server the snapshot started; ignored by the diff. */
export const SERVER_LOG = "server.log";

/** A snapshot path, or a name under the golden folder (`d1fa0a0`). */
export function snapshotPath(nameOrPath) {
  if (isAbsolute(nameOrPath) || existsSync(nameOrPath)) {
    return resolve(nameOrPath);
  }
  return join(goldenDir, nameOrPath);
}

/** `--flag value` from argv, or undefined. */
export function argValue(argv, flag) {
  const index = argv.indexOf(flag);
  return index === -1 ? undefined : argv[index + 1];
}

/** argv with every `--flag` (and the value of flags in `withValue`) removed. */
export function positionals(argv, withValue) {
  const out = [];
  let skipNext = false;
  for (const arg of argv) {
    if (skipNext) {
      skipNext = false;
    } else if (withValue.has(arg)) {
      skipNext = true;
    } else if (!arg.startsWith("--")) {
      out.push(arg);
    }
  }
  return out;
}
