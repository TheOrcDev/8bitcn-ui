import { useSyncExternalStore } from "react";

/**
 * Pass as `dangerouslySetInnerHTML` to keep server-rendered children: React
 * doesn't hydrate (or touch) them while it gets this same object every render.
 */
export const KEEP_SERVER_HTML = { __html: "" };

const subscribe = () => () => undefined;

/** True on the server and while React hydrates its HTML, false in a client render. */
export function useIsHydrating() {
  return useSyncExternalStore(
    subscribe,
    () => false,
    () => true
  );
}
