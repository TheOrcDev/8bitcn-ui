"use client";

import { IconPlayerPlay } from "@tabler/icons-react";
import dynamic from "next/dynamic";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { behaviorLoaders } from "@/behaviors";
import {
  isFirstPreview,
  type PlayOptions,
  registerPreview,
} from "@/components/behaviors/behavior-hook";
import type { PlayerApi } from "@/components/behaviors/behavior-player";
import { LazyStage, loadPreview } from "@/components/lazy-preview";
import { Button } from "@/components/ui/button";
import { behaviorsFor } from "@/lib/behaviors/run";
import type { SpecResult } from "@/lib/behaviors/types";

const BehaviorPlayer = dynamic(
  () =>
    import("@/components/behaviors/behavior-player").then(
      (mod) => mod.BehaviorPlayer
    ),
  { ssr: false }
);

interface BehaviorPreviewProps {
  /** Header actions rendered on the server ("View full page", "Open in v0"). */
  actions: ReactNode;
  children?: ReactNode;
  /** Demote the preview's demo headings (lazy previews only). */
  demote?: boolean;
  name: string;
  /** Lazy preview body (previews/<id>.js) rendered instead of children. */
  previewId?: string;
  title: string;
}

/**
 * ComponentPreview card for items with a behaviors file: the stage is a
 * labelled region the runner scopes refs to, and the ▶ Test button next to
 * "Open in v0" opens the player, which loads only when pressed.
 */
export function BehaviorPreview({
  actions,
  children,
  demote = false,
  name,
  previewId,
  title,
}: BehaviorPreviewProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const playerRef = useRef<PlayerApi | null>(null);
  const waiters = useRef<((api: PlayerApi) => void)[]>([]);
  // null until the behaviors file has loaded; the e2e suite waits for it.
  const [count, setCount] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [stageKey, setStageKey] = useState(0);
  const [autoplay, setAutoplay] = useState(false);

  // Load the (tiny) behaviors file to know whether this preview has any.
  useEffect(() => {
    let cancelled = false;
    const load = behaviorLoaders[name];
    if (!(load && cardRef.current)) {
      return;
    }
    const first = isFirstPreview(name, cardRef.current);
    load().then(({ default: spec }) => {
      if (!cancelled) {
        setCount(behaviorsFor(spec, { first, title }, {}).length);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [name, title]);

  const remount = useCallback(
    () =>
      new Promise<void>((resolve) => {
        setStageKey((key) => key + 1);
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
    []
  );

  const onPlayerReady = useCallback((api: PlayerApi | null) => {
    playerRef.current = api;
    if (api) {
      for (const resolve of waiters.current.splice(0)) {
        resolve(api);
      }
    }
  }, []);

  // A lazy preview stays server HTML until it loads; behaviors need it live.
  const whenInteractive = useCallback(
    () => (previewId ? loadPreview(previewId) : Promise.resolve()),
    [previewId]
  );

  const play = useCallback(
    async (options?: PlayOptions): Promise<SpecResult> => {
      await whenInteractive();
      if (playerRef.current) {
        return playerRef.current.play(options);
      }
      setOpen(true);
      const api = await new Promise<PlayerApi>((resolve) => {
        waiters.current.push(resolve);
      });
      return api.play(options);
    },
    [whenInteractive]
  );

  useEffect(() => {
    if (!(cardRef.current && count)) {
      return;
    }
    return registerPreview({ element: cardRef.current, name, play, title });
  }, [count, name, play, title]);

  return (
    <div
      className="relative flex min-h-[450px] flex-col gap-4 rounded-lg border p-4"
      data-behavior-count={count ?? undefined}
      data-behavior-preview={name}
      ref={cardRef}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-muted-foreground text-sm sm:pl-3">{title}</h2>

        <div className="flex flex-wrap items-center gap-2">
          {count ? (
            <Button
              aria-expanded={open}
              aria-label={`Test ${title}`}
              className="gap-1 rounded-lg px-3 text-xs shadow-none"
              data-agent-hidden
              onClick={() => {
                whenInteractive().then(() => {
                  if (playerRef.current) {
                    // The player shows how the run ended; Stop and Replay end
                    // it with RunAborted, which is no error here.
                    playerRef.current.play().catch(() => undefined);
                  } else {
                    setAutoplay(true);
                    setOpen(true);
                  }
                });
              }}
              size="sm"
              variant="outline"
            >
              <IconPlayerPlay aria-hidden="true" /> Test
            </Button>
          ) : null}
          {actions}
        </div>
      </div>
      {previewId ? (
        <LazyStage
          aria-label={title}
          as="section"
          className="relative flex min-h-[400px] items-center justify-center p-10"
          demote={demote}
          id={previewId}
          key={stageKey}
          stageRef={stageRef}
        />
      ) : (
        <section
          aria-label={title}
          className="relative flex min-h-[400px] items-center justify-center p-10"
          key={stageKey}
          ref={stageRef}
        >
          {children}
        </section>
      )}
      {open ? (
        <BehaviorPlayer
          autoplay={autoplay}
          cardRef={cardRef}
          name={name}
          onClose={() => {
            setOpen(false);
            setAutoplay(false);
          }}
          onReady={onPlayerReady}
          remount={remount}
          stageRef={stageRef}
          title={title}
        />
      ) : null}
    </div>
  );
}
