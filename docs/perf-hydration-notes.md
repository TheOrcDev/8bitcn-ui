# Docs hydration commit spin (perf plan step 2.3, lane D)

## Symptom

On a throttled docs load (slow 4G, 4× CPU), React committed about 20,000–31,000 times while the JS chunks downloaded (about 7,000 commits a second), against about 20 on a healthy page. The main thread was busy for 4–5 s, in tasks of under 1 ms each, so TBT didn't show it. `/about` had no spin. Unthrottled loads had none either.

## Root cause

It's a React bug, triggered by Next's layout router, and it shows up whenever hydration starts before the shell's client chunks have loaded:

1. Next hydrates inside `startTransition`, so the root hydrates in `TransitionHydrationLane` (lane 128).
2. During that render, Next's `InnerLayoutRouter` (and the `Head` in `app-router.js`) calls `useDeferredValue(rsc, resolvedPrefetchRsc)`. On a first load there's no prefetch, so `resolvedPrefetchRsc === rsc`. React 19.2 / 19.3.1 and the canary vendored by Next 16.3.0 still spawn a deferred lane for that (a `TransitionDeferredLane`, 2^18–2^21).
3. The render reaches the header. Its first client component (`next/link`) is still a blocked Flight lazy reference, because its chunks haven't finished downloading. The shell suspends and there's no Suspense boundary above it.
4. `markRootSuspended` marks lane 128 as suspended, but the spawned deferred lane is still pending. React renders that lane, finds nothing to do, and **commits** the unchanged, still-dehydrated root, whose child is `null`.
5. `markRootFinished` resets `suspendedLanes`, `pingedLanes` and `warmLanes` ("try everything again"). React retries lane 128, which suspends again at the same place and spawns the next deferred lane. That repeats until the chunk arrives.

How it was confirmed, on an instrumented `next build --no-mangling` (with logging injected into `completeRootWhenReady`, `scheduleUpdateOnFiber` and `handleThrow`):

- Every spin commit had `lanes` cycling 262144 → 524288 → 1048576 → 2097152, exit status `RootCompleted`, `pendingLanes = 128 | lane`, `suspendedLanes = 128`, and a finished tree with `isDehydrated: true` and `child: null`.
- `scheduleUpdateOnFiber` ran 26 times in a load that had 15,000 commits. The spin isn't driven by app state updates.
- Each retry threw at the same place: a `LazyComponent` (the header's `<Link>`) whose payload had status `"blocked"`.
- Patching `Object.is(value, initialValue)` into `mountDeferredValueImpl` in the built chunk dropped commits from about 30,000 to 15.

This explains the earlier observations: it needs network throttling (the chunks have to arrive late), it isn't affected by blocking fonts, CSS or the Vercel scripts, and it hits docs harder because the docs route loads about 1.2 MB of client JS before the header's `<Link>` reference resolves. On `/about` (345 KB), the shell's chunks are already in by the time hydration starts. It doesn't spin in our runs (10 commits).

The plan's experiments 1 (a fully static docs page) and 2 (bisecting the docs layout's client components) weren't needed. The instrumented build showed the cause directly: neither PPR holes nor the docs layout's providers matter, only a shell that suspends on a chunk during hydration.

## Upstream status

- The loop itself was fixed in React by facebook/react#38132 ("Fix: Infinite loop caused by uDV + suspended hydration or retry", merged 6 Nov 2026, with tests in `ReactDOMFizzDeferredValue-test.js`).
- facebook/react#38266 ("Fix uDV: Re-render while in 'initial' state", 16 Nov 2026) and #38270 (17 Nov 2026) then added the `objectIs(value, initialValue)` short-circuit and changed how the hook tracks its initial state. The short-circuit is what our patch backports: it stops Next's trigger from spawning the deferred lane at all.
- Not in any stable React release yet: 19.3.1 (14 Oct 2026) still loops.
- Next 16.5.0 vendors `19.3.0-canary-89d7b2b4-20261123`, which includes all three. Next 16.3.8 and 16.4.6 don't.
- Minimal plain-React repro: hydrate inside `startTransition`, with a `useDeferredValue` that has an `initialValue`, followed by a `React.lazy` that resolves 3 s later, and no Suspense boundary. Results, unthrottled, commits in about 3 s:

| React | no `useDeferredValue` | `useDeferredValue(x, x)` | `useDeferredValue("final", "initial")` |
| --- | --- | --- | --- |
| 19.2.7 | 1 | 225,958 | 288,688 |
| 19.3.1 (latest stable) | 1 | 294,343 | 303,225 |
| 19.3.0-canary-89d7b2b4-20261123 (Next 16.5.0) | 1 | 1 | 2 |
| 19.3.0-canary-1b7f0e29-20261204 | 1 | 1 | 2 |

## Fix in this repo

`patches/next@16.3.0.patch` (via `pnpm.patchedDependencies`) backports the one-line short-circuit to Next 16.3.0's vendored React. It goes into the client and profiling builds of `react-dom` and `react-dom-experimental`, production and development:

```diff
 function mountDeferredValueImpl(hook, value, initialValue) {
   if (
     void 0 === initialValue ||
+    objectIs(value, initialValue) ||
```

On a first load, Next passes `initialValue === value`: on a docs load, all 5 deferred-value mounts were counted with identical values. Rendering the same value twice is pure overhead, so this changes no output. When a prefetch exists (`prefetchRsc !== rsc`), the deferred render still happens as before. It covers Next's trigger. The app itself doesn't call `useDeferredValue`.

**Remove the patch when upgrading Next to 16.5.0 or later:** delete `patches/next@16.3.0.patch` and the `pnpm.patchedDependencies` entry. pnpm refuses to install a patch whose version no longer matches, so the upgrade can't leave it behind silently.

### Why not upgrade to Next 16.5.0 now

It fixes the spin too (measured 15 commits, 0.95 s main-thread busy at low machine load), but it changes more than the spin:

- **Docs links get prefetched.** 16.5 prefetches docs sidebar and prev/next links that 16.3 doesn't: 33 RSC prefetch requests on `/docs/components/button` against 6.
- **Preload hints come along.** On `/docs/blocks/gaming/audio-settings`, prefetching the next page (`chapter-intro`) pulls in its `<link rel="preload" as="image">` for `/images/fiery-skeletons.png`, a 1.7 MB PNG. Bytes during load go from 1.5 MB to 3.2 MB on a slow phone.
- **New config warning.** 16.5 warns that `cacheComponents` is set without `partialPrefetching`. `partialPrefetching: false` keeps today's behavior.
- **Fresh release.** 16.5.0 was published on 2 Dec 2026.

That upgrade is worth doing separately, together with shrinking or lazy-loading the chapter-intro background image.

## Results

Local `pnpm build && next start`, Playwright with DevTools throttling (562 ms RTT, 1.47 Mbps, 4× CPU), mobile viewport, cold cache. The machine was shared with other heavy jobs (load average 25–67), so base (`origin/main`, port 3641) and fix (port 3640) were run **interleaved** under the same load. Values are medians of 3.

| Metric | Page | Base | Fix |
| --- | --- | --- | --- |
| React commits during load | `/docs/blocks/gaming` | 31,447 | **15** |
| | `/docs/components/button` | 28,790 | **18** |
| | `/docs/blocks/gaming/audio-settings` | 21,854 | **18** |
| | `/` | 99 | **13** |
| | `/about` | 10 | 7 |
| Main-thread busy, first 6 s after load (`trace-busy.mjs`) | `/docs/blocks/gaming` | 4,433 ms | **634 ms** |
| Main-thread tasks | `/docs/blocks/gaming` | about 24,000 | about 1,900 |
| Real hydration (first commit with a hydrated root) | `/docs/blocks/gaming` | 8.50 s | 8.54 s |
| | `/` | 4.78 s | 4.73 s |
| FCP / LCP (Playwright) | `/docs/blocks/gaming` | 2.30 / 2.30 s | 2.29 / 2.29 s |
| TBT (5 interleaved long-task runs) | `/docs/components/button` | 250 ms | 248 ms |
| Lighthouse mobile score | `/docs/components/button` | 66 | 67 |
| | `/docs/blocks/gaming` | 73 | 74 |
| Lighthouse TBT | `/docs/components/button` | 302 ms | 268 ms |
| | `/docs/blocks/gaming` | 92 ms | 81 ms |
| JS / total bytes during load | `/docs/components/button` | 1,235.5 / 1,511.8 KB | 1,235.5 / 1,511.8 KB |

The busy-time medians come from the last interleaved run (load average 22 falling to 5). In two earlier interleaved runs under heavier load (load average 25–60), the results were 5,124 → 1,557 ms and 5,111 → 2,783 ms. Real hydration time doesn't change: it's bound by when the last chunk arrives. The fix removes about 4 s of wasted sub-millisecond tasks that competed with downloading and evaluating those chunks. The page's appearance doesn't change either: 10 viewport screenshots (desktop 1650×962 and mobile 412×823, of `/`, `/about`, `/docs/components/button`, `/docs/blocks/gaming`, `/docs/blocks/gaming/audio-settings`) were byte-identical between base and fix. Server HTML differs only in Turbopack module IDs.

### On the integration branch

On `feat/perf` at `0d24553`, which already includes lanes B, E, F and H, the spin is shorter because there's less JS to download, but it's still there. Merging this branch fixes it. Medians of 3, run back to back at load average 8–16:

| Metric | `feat/perf` | `feat/perf` + `feat/perf-d` |
| --- | --- | --- |
| Commits, `/docs/blocks/gaming` | 5,743 | **14** |
| Commits, `/docs/components/button` | 5,201 | **18** |
| Main-thread busy, `/docs/blocks/gaming` | 1,341 ms | **592 ms** |
| Main-thread tasks, `/docs/blocks/gaming` | about 10,000 | about 1,100 |
| Real hydration, `/docs/blocks/gaming` | 4.42 s | 4.46 s |

### What's left

What's left on the main thread is real work: evaluating about 1.2 MB of JS, plus one hydration task of about 480 ms once the last chunk arrives (about 8.4 s into a slow-4G load). Getting to about 0.6 s needs the JS cuts in the other lanes (server-side Shiki, a lazy search dialog, UI SDK core, `registry.json` out of the client bundle).

## Draft upstream issue (not filed)

Since React canary already fixes this, and #38132 already adds regression tests (`ReactDOMFizzDeferredValue-test.js`), the useful ask is a stable patch release. Text to paste into a facebook/react issue:

> **Title:** Hydration commit loop when the shell suspends after `useDeferredValue(value, initialValue)` (fixed in canary, still in 19.3.1)
>
> **React version:** 19.2.7 and 19.3.1 (also the canary vendored by Next.js 16.3/16.4). Fixed in `19.3.0-canary-89d7b2b4-20261123` and later: the loop by #38132, and the identical-value short-circuit that keeps Next.js from spawning the deferred lane by #38266/#38270.
>
> **Steps to reproduce**
> 1. Server-render a tree that contains a component calling `useDeferredValue("final", "initial")` (or `useDeferredValue(x, x)`), followed by a `React.lazy` component, with no `<Suspense>` boundary.
> 2. On the client, call `startTransition(() => hydrateRoot(container, <App />))`, where the lazy component's promise resolves 3 s later (like a JS chunk on a slow network).
> 3. Count commits with a `__REACT_DEVTOOLS_GLOBAL_HOOK__` stub that increments on `onCommitFiberRoot`.
>
> **Actual:** about 100,000 commits per second until the lazy promise resolves (226k–303k in 3 s). Each one commits the unchanged, still-dehydrated HostRoot (`child === null`). The main thread stays 100% busy.
>
> **Expected:** one commit after the lazy component resolves, as without `useDeferredValue`.
>
> **Why it happens:** the hydration render (TransitionHydrationLane) spawns a deferred lane in `mountDeferredValueImpl`, then suspends at the shell. `markRootSuspended` suspends the hydration lane, but the spawned deferred lane stays pending. Rendering it finds no work and commits the old root. `markRootFinished` then clears `suspendedLanes` and `warmLanes`, so the hydration lane is retried at once, suspends again, and claims the next `TransitionDeferredLane`, in a loop.
>
> **Impact:** in Next.js (App Router), `InnerLayoutRouter` always calls `useDeferredValue(rsc, prefetchRsc ?? rsc)`. Any page whose shell client chunks are still downloading when hydration starts spins for the length of the download. We measured 20k–31k commits and 4–5 s of main-thread work on a slow-4G docs page.
>
> **Ask:** ship #38132 (and #38266/#38270) in a 19.3.x patch release.
>
> **Repro:** a self-contained, about 60-line repro is available (plain React plus esbuild; no framework).

The repro, the probes and the raw A/B results are kept outside the repo, in `~/projects/8bitcn-ui-artifacts/perf-plan/lane-d/` on the perf machine.
