"use client";

import {
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerTrackNext,
  IconRefresh,
  IconX,
} from "@tabler/icons-react";
import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { behaviorLoaders } from "@/behaviors";
import {
  isFirstPreview,
  type PlayOptions,
} from "@/components/behaviors/behavior-hook";
import { holdWhilePaused, wait } from "@/components/behaviors/player-timing";
import { useStepVisuals } from "@/components/behaviors/step-visuals";
import { Button } from "@/components/ui/button";
import { getBridge } from "@/lib/behaviors/agent";
import {
  behaviorsFor,
  expectationElement,
  RunAborted,
  type RunHooks,
  runBehaviors,
  type StepInfo,
  throwIfAborted,
} from "@/lib/behaviors/run";
import type {
  Behavior,
  BehaviorResult,
  SpecResult,
} from "@/lib/behaviors/types";
import { planStep } from "@/lib/behaviors/visuals";
import { cn } from "@/lib/utils";

export interface PlayerApi {
  play: (options?: PlayOptions) => Promise<SpecResult>;
}

interface BehaviorPlayerProps {
  autoplay: boolean;
  cardRef: RefObject<HTMLDivElement | null>;
  name: string;
  onClose: () => void;
  onReady: (api: PlayerApi | null) => void;
  remount: () => Promise<void>;
  stageRef: RefObject<HTMLElement | null>;
  title: string;
}

type Speed = 0.5 | 1 | 2;
type RowStatus = "pending" | "running" | BehaviorResult["status"];
type RunState = "idle" | "running" | "paused" | "done" | "stopped" | "error";

interface Row {
  behavior: Behavior;
  result?: BehaviorResult;
  status: RowStatus;
}

/** The step the player is acting out, shown under its row. */
interface CurrentStep {
  behaviorIndex: number;
  stepIndex: number;
  stepTotal: number;
  summary: string;
}

/** Pause between steps at each speed (plan: 1.6 s, 0.9 s, 0.45 s). */
const STEP_DELAY_MS: Record<Speed, number> = { 0.5: 1600, 1: 900, 2: 450 };
const SPEEDS: Speed[] = [0.5, 1, 2];
const TYPE_DELAY_MS = 60;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function usePrefersReducedMotion() {
  // Read up front (the player only renders in the browser): the autoplayed
  // first run starts in the same commit and must already see the setting.
  const [reduced, setReduced] = useState(
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches
  );
  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

function statusIcon(status: RowStatus) {
  switch (status) {
    case "passed":
      return "✓";
    case "failed":
      return "✗";
    case "skipped":
      return "»";
    case "running":
      return "›";
    default:
      return "·";
  }
}

/** Loads the bridge and the spec, and remounts the preview for a clean run. */
async function prepare({
  cardRef,
  name,
  remount,
  stageRef,
}: {
  cardRef: RefObject<HTMLDivElement | null>;
  name: string;
  remount: () => Promise<void>;
  stageRef: RefObject<HTMLElement | null>;
}) {
  const load = behaviorLoaders[name];
  if (!load) {
    throw new Error(`No behaviors file for "${name}"`);
  }
  const [bridge, { default: spec }] = await Promise.all([
    getBridge(),
    load(),
    remount(),
  ]);
  const root = stageRef.current;
  const card = cardRef.current;
  if (!(root && card)) {
    throw new Error("The preview is not on the page");
  }
  return { ...bridge, card, root, spec };
}

function summaryLine(result: SpecResult) {
  const skipped = result.skipped ? ` · ${result.skipped} skipped` : "";
  return `${result.passed} passed · ${result.failed} failed${skipped}`;
}

function stepSummary(info: StepInfo) {
  const args = info.step.args?.length
    ? ` ${info.step.args.map((arg) => JSON.stringify(arg)).join(", ")}`
    : "";
  return `${info.step.action}${args}`;
}

export function BehaviorPlayer({
  autoplay,
  cardRef,
  name,
  onClose,
  onReady,
  remount,
  stageRef,
  title,
}: BehaviorPlayerProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [rows, setRows] = useState<Row[]>([]);
  const [state, setState] = useState<RunState>("idle");
  const [speed, setSpeed] = useState<Speed>(1);
  const [bubble, setBubble] = useState("");
  const [current, setCurrent] = useState<CurrentStep | null>(null);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const pausedRef = useRef(false);
  const stepModeRef = useRef(false);
  const resumeRef = useRef<(() => void) | null>(null);
  const speedRef = useRef<Speed>(speed);
  const instantRef = useRef(false);
  speedRef.current = speed;
  const visuals = useStepVisuals(reducedMotion);
  const { begin: beginVisuals, end: endVisuals, perform, point } = visuals;

  const setPaused = useCallback((paused: boolean) => {
    pausedRef.current = paused;
    setState((current) => {
      if (current !== "running" && current !== "paused") {
        return current;
      }
      return paused ? "paused" : "running";
    });
    if (!paused) {
      resumeRef.current?.();
      resumeRef.current = null;
    }
  }, []);

  /** Holds the run while paused. */
  const gate = useCallback(
    (signal: AbortSignal) =>
      holdWhilePaused(pausedRef.current, signal, (resume) => {
        resumeRef.current = resume;
      }),
    []
  );

  const updateRow = useCallback((index: number, patch: Partial<Row>) => {
    setRows((current) =>
      current.map((row, i) => (i === index ? { ...row, ...patch } : row))
    );
  }, []);

  /**
   * The runner hooks that drive the bubble, the rows and, when `visual`, the
   * pointer, the ring and each control's pressed look.
   */
  const makeHooks = useCallback(
    ({
      delay,
      list,
      root,
      signal,
      visual,
    }: {
      delay: () => Promise<void>;
      list: Behavior[];
      root: Element;
      signal: AbortSignal;
      visual: boolean;
    }): RunHooks => ({
      beforeBehavior: async (behavior, index) => {
        await gate(signal);
        updateRow(index, { status: "running" });
        setCurrent(null);
        setBubble(`${index + 1}/${list.length} · ${behavior.title}`);
        // A render check has no steps: point at what it checks, then wait,
        // so it plays like the others.
        const [first] = behavior.expect;
        if (behavior.steps.length === 0 && first) {
          if (visual) {
            const { agent, elementOf } = await getBridge();
            await point(
              expectationElement(first, agent.snapshot(), elementOf, root),
              behavior.title,
              signal
            );
          }
          await delay();
        }
      },
      beforeStep: async (info) => {
        setBubble(
          `${info.behaviorIndex + 1}/${info.behaviorTotal} · ${info.behavior.title}`
        );
        setCurrent({
          behaviorIndex: info.behaviorIndex,
          stepIndex: info.stepIndex,
          stepTotal: info.behavior.steps.length,
          summary: stepSummary(info),
        });
        if (!visual) {
          await delay();
          await gate(signal);
          return;
        }
        // Point at where the step acts, pause so a person can follow, then
        // act it out: press the control, or focus the field it types into.
        // A component behind a closed tab: press the tab the bridge opens.
        const gestures =
          !info.element && info.reveal
            ? [{ kind: "press" as const, element: info.reveal }]
            : planStep(info.step, info.element, root, info.item);
        await point(
          gestures[0]?.element ?? info.element,
          stepSummary(info),
          signal
        );
        await delay();
        await gate(signal);
        await perform(gestures, signal);
      },
      // The step brought its component onto the page (a tooltip, a field
      // behind a closed tab): point at it now that it's there.
      afterStep: async (info) => {
        if (!(visual && info.element)) {
          return;
        }
        const [gesture] = planStep(info.step, info.element, root, info.item);
        await point(
          gesture?.element ?? info.element,
          stepSummary(info),
          signal
        );
      },
      afterBehavior: (behaviorResult, index) => {
        updateRow(index, {
          status: behaviorResult.status,
          result: behaviorResult,
        });
        setCurrent(null);
        if (stepModeRef.current) {
          pausedRef.current = true;
          setState("paused");
        }
      },
    }),
    [gate, perform, point, updateRow]
  );

  /** Shows why a run ended early, unless a newer run already replaced it. */
  const showFailure = useCallback(
    (caught: unknown, controller: AbortController) => {
      // Replay, or StrictMode's double effect, started a newer run: leave
      // the screen to it.
      if (abortRef.current !== null && abortRef.current !== controller) {
        return;
      }
      setCurrent(null);
      const stopped = caught instanceof RunAborted || controller.signal.aborted;
      setState(stopped ? "stopped" : "error");
      setBubble(stopped ? "Stopped" : "");
      setError(stopped ? null : (caught as Error).message);
    },
    []
  );

  const play = useCallback(
    async (options: PlayOptions = {}): Promise<SpecResult> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const { signal } = controller;
      const instant = Boolean(options.instant);
      const visual = options.visual ?? !instant;
      instantRef.current = instant;
      pausedRef.current = false;
      stepModeRef.current = Boolean(options.step);
      setError(null);
      setCurrent(null);
      setBubble("");
      setState("running");
      let visualsId: number | undefined;

      try {
        const { agent, elementOf, spec, root, card } = await prepare({
          cardRef,
          name,
          remount,
          stageRef,
        });
        // Replay (or Stop) while this run prepared: a newer run owns the
        // rows and the visuals now.
        throwIfAborted(signal);
        const preview = { first: isFirstPreview(name, card), root, title };
        const list = behaviorsFor(spec, preview, options);
        setRows(list.map((behavior) => ({ behavior, status: "pending" })));
        if (visual) {
          visualsId = beginVisuals(root);
        }

        const delay = () =>
          instantRef.current
            ? Promise.resolve()
            : wait(STEP_DELAY_MS[speedRef.current], signal);
        const typing = !(instant || reducedMotion);

        const result = await runBehaviors({
          agent,
          elementOf,
          spec,
          preview,
          signal,
          includeCiOnly: options.includeCiOnly,
          only: options.only,
          typeDelayMs: typing ? TYPE_DELAY_MS : undefined,
          hooks: makeHooks({ delay, list, root, signal, visual }),
        });
        throwIfAborted(signal);
        if (!instant) {
          // Stop or Replay during this pause ends the run like any other
          // step, so it never covers the newer state with "done".
          await delay();
        }
        throwIfAborted(signal);
        setState("done");
        setCurrent(null);
        setBubble(summaryLine(result));
        return result;
      } catch (caught) {
        showFailure(caught, controller);
        throw caught;
      } finally {
        // Nothing stays on screen after a run: only this run's visuals go,
        // never a newer run's (Replay).
        if (visualsId !== undefined) {
          endVisuals(visualsId);
        }
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [
      beginVisuals,
      cardRef,
      endVisuals,
      makeHooks,
      name,
      reducedMotion,
      remount,
      showFailure,
      stageRef,
      title,
    ]
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  // Expose the player to window.__8bitcn.behaviors.run().
  useEffect(() => {
    onReady({ play });
    return () => onReady(null);
  }, [onReady, play]);

  // Start once when the player opened from the ▶ Test button. Later runs come
  // from the controls, so this reads `play` through a ref instead of a dep.
  const playRef = useRef(play);
  playRef.current = play;
  useEffect(() => {
    if (autoplay) {
      playRef.current().catch(() => undefined);
    }
  }, [autoplay]);

  // Esc stops the run. Only a person's key counts: the runner's own
  // synthetic Escape (closing a popup in a step) must not stop it.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && event.isTrusted && abortRef.current) {
        stop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stop]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const running = state === "running" || state === "paused";
  const passed = rows.filter((row) => row.status === "passed").length;
  const failed = rows.filter((row) => row.status === "failed").length;
  const skipped = rows.filter((row) => row.status === "skipped").length;
  const toGo = rows.filter(
    (row) => row.status === "pending" || row.status === "running"
  ).length;

  return (
    <>
      {visuals.overlay}

      {/* contain: inline-size, so a long result line never widens the page. */}
      <section
        aria-label={`Behaviors for ${title}`}
        className="flex flex-col gap-3 rounded-md border border-dashed p-3 text-xs [contain:inline-size]"
        data-agent-hidden
        data-behavior-player={name}
        data-state={state}
      >
        <div className="flex flex-col gap-2">
          <p aria-live="polite" className="retro min-h-4 text-[10px]">
            {bubble || (state === "idle" ? "Ready" : "")}
          </p>
          <div className="flex flex-wrap items-center gap-1">
            <Button
              disabled={!running}
              onClick={() => setPaused(state !== "paused")}
              size="xs"
              variant="outline"
            >
              {state === "paused" ? (
                <>
                  <IconPlayerPlay aria-hidden="true" /> Resume
                </>
              ) : (
                <>
                  <IconPlayerPause aria-hidden="true" /> Pause
                </>
              )}
            </Button>
            <Button
              onClick={() => {
                if (running) {
                  stepModeRef.current = true;
                  setPaused(false);
                } else {
                  play({ step: true }).catch(() => undefined);
                }
              }}
              size="xs"
              variant="outline"
            >
              <IconPlayerTrackNext aria-hidden="true" /> Step
            </Button>
            <Button
              onClick={() => play().catch(() => undefined)}
              size="xs"
              variant="outline"
            >
              <IconRefresh aria-hidden="true" /> Replay
            </Button>
            <div className="ml-1 flex items-center gap-0.5">
              <span className="sr-only">Speed</span>
              {SPEEDS.map((option) => (
                <Button
                  aria-pressed={speed === option}
                  key={option}
                  onClick={() => setSpeed(option)}
                  size="xs"
                  variant={speed === option ? "default" : "ghost"}
                >
                  {option}×
                </Button>
              ))}
            </div>
            <Button
              aria-label="Close the behavior player"
              onClick={() => {
                stop();
                endVisuals();
                onClose();
              }}
              size="xs"
              variant="ghost"
            >
              <IconX aria-hidden="true" />
            </Button>
          </div>
        </div>

        {error ? <p className="text-destructive">{error}</p> : null}

        <ol className="flex flex-col gap-1">
          {rows.map(({ behavior, result, status }, index) => (
            <li
              aria-current={status === "running" ? "step" : undefined}
              className={cn(
                "-mx-1 border-transparent border-l-2 px-1 py-0.5",
                status === "running" && "border-primary bg-primary/10"
              )}
              data-behavior-row={behavior.id}
              data-status={status}
              key={behavior.id}
            >
              {status === "failed" && result ? (
                <details>
                  <summary className="flex cursor-pointer items-start gap-2">
                    <RowLine
                      behavior={behavior}
                      result={result}
                      status={status}
                    />
                  </summary>
                  <div className="mt-1 ml-6 grid gap-1 font-mono text-[11px]">
                    {result.checks
                      .filter((check) => !check.ok)
                      .map((check) => (
                        <div key={check.message}>
                          <div>expected: {JSON.stringify(check.expected)}</div>
                          <div>
                            actual: {JSON.stringify(check.actual) ?? "—"}
                          </div>
                        </div>
                      ))}
                  </div>
                </details>
              ) : (
                <div className="flex items-start gap-2">
                  <RowLine
                    behavior={behavior}
                    result={result}
                    status={status}
                  />
                </div>
              )}
              {status === "running" && current?.behaviorIndex === index ? (
                <p
                  className="mt-0.5 ml-6 truncate font-mono text-[11px] text-primary"
                  data-behavior-step={current.stepIndex}
                >
                  step {current.stepIndex + 1}/{current.stepTotal} ·{" "}
                  {current.summary}
                </p>
              ) : null}
            </li>
          ))}
        </ol>

        {rows.length > 0 ? (
          <p className="text-muted-foreground">
            {passed} passed · {failed} failed
            {skipped ? ` · ${skipped} skipped` : ""}
            {toGo ? ` · ${toGo} to go` : ""}
            <span className="sr-only"> · Esc stops the run</span>
          </p>
        ) : null}
      </section>
    </>
  );
}

function RowLine({
  behavior,
  result,
  status,
}: {
  behavior: Behavior;
  result?: BehaviorResult;
  status: RowStatus;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "w-4 shrink-0 text-center font-mono",
          status === "passed" && "text-green-600 dark:text-green-400",
          status === "failed" && "text-destructive",
          status === "running" && "text-primary"
        )}
      >
        {statusIcon(status)}
      </span>
      <span className="sr-only">{status}:</span>
      <span className="font-medium">{behavior.title}</span>
      {result ? (
        <span className="min-w-0 truncate font-mono text-muted-foreground">
          {result.message}
        </span>
      ) : null}
    </>
  );
}
