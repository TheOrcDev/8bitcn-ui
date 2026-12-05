import { defineBehaviors } from "@/lib/behaviors/define";

// The brick breaker is a custom primitive (components/ui/8bit/primitives/
// brick-breaker.ts). `step` advances exact physics frames from a seeded
// launch, so the frame-advance behavior scores the same on every machine.
export default defineBehaviors({
  item: "not-found-brick-breaker",
  behaviors: [
    {
      id: "start",
      title: "Start the game",
      intent: "Start the brick breaker and launch the ball",
      steps: [{ ref: "brick-breaker", action: "start", args: [] }],
      expect: [
        { ref: "brick-breaker", state: { lives: 3, status: "playing" } },
      ],
    },
    {
      id: "move-paddle",
      title: "Move the paddle left",
      intent: "Nudge the paddle 48 pixels to the left",
      steps: [{ ref: "brick-breaker", action: "moveLeft", args: [] }],
      expect: [
        { ref: "brick-breaker", state: { paddle: 156 } },
        { change: { key: "paddle", source: "agent", value: 156 } },
      ],
    },
    {
      id: "pause",
      title: "Pause the game",
      intent: "Pause a running game",
      steps: [{ ref: "brick-breaker", action: "pause", args: [] }],
      expect: [{ ref: "brick-breaker", state: { status: "paused" } }],
    },
    {
      id: "refuse-move-while-paused",
      title: "Paddle stays put while paused",
      intent: "Moving the paddle of a paused game is refused",
      steps: [{ ref: "brick-breaker", action: "moveRight", args: [] }],
      expect: [{ ref: "brick-breaker", refused: "can't move" }],
    },
    {
      id: "frame-advance",
      title: "Advance 240 frames from a new game",
      intent: "Replay two seconds of a seeded run and read the score",
      steps: [
        { ref: "brick-breaker", action: "reset", args: [] },
        { ref: "brick-breaker", action: "step", args: [240] },
      ],
      expect: [
        {
          ref: "brick-breaker",
          state: { lives: 3, score: 10, status: "paused" },
        },
      ],
    },
    {
      id: "reset",
      title: "Reset to a new game",
      intent: "Start over with a full wall, score 0 and three lives",
      steps: [{ ref: "brick-breaker", action: "reset", args: [] }],
      expect: [
        {
          ref: "brick-breaker",
          state: { lives: 3, paddle: 204, score: 0, status: "idle" },
        },
      ],
    },
  ],
});
