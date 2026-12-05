import { defineBehaviors } from "@/lib/behaviors/define";

// The crate pusher is a custom primitive (components/ui/8bit/primitives/
// crate-pusher.ts). The docs preview draws a random puzzle, so the behaviors
// load puzzle 1 (Warm Circuit) by number and solve it with a fixed route.
export default defineBehaviors({
  item: "not-found-crate-pusher",
  behaviors: [
    {
      id: "start-puzzle-1",
      title: "Start puzzle 1",
      intent: "Start the shift on Warm Circuit, puzzle 1 of 20",
      steps: [{ ref: "crate-pusher", action: "start", args: [1] }],
      expect: [
        {
          ref: "crate-pusher",
          state: { moves: 0, puzzle: 1, solved: false, status: "playing" },
        },
      ],
    },
    {
      id: "refuse-wall",
      title: "Walking into a wall is refused",
      intent: "Moving left into the wall changes nothing",
      steps: [{ ref: "crate-pusher", action: "move", args: ["left"] }],
      expect: [{ ref: "crate-pusher", refused: "Blocked by a wall" }],
    },
    {
      id: "solve-puzzle-1",
      title: "Solve puzzle 1 in 20 moves",
      intent: "Push both crates onto the portals with a fixed route",
      steps: [
        { ref: "crate-pusher", action: "move", args: ["up"] },
        { ref: "crate-pusher", action: "move", args: ["right"] },
        { ref: "crate-pusher", action: "move", args: ["up"] },
        { ref: "crate-pusher", action: "move", args: ["left"] },
        { ref: "crate-pusher", action: "move", args: ["up"] },
        { ref: "crate-pusher", action: "move", args: ["left"] },
        { ref: "crate-pusher", action: "move", args: ["left"] },
        { ref: "crate-pusher", action: "move", args: ["down"] },
        { ref: "crate-pusher", action: "move", args: ["down"] },
        { ref: "crate-pusher", action: "move", args: ["right"] },
        { ref: "crate-pusher", action: "move", args: ["left"] },
        { ref: "crate-pusher", action: "move", args: ["up"] },
        { ref: "crate-pusher", action: "move", args: ["right"] },
        { ref: "crate-pusher", action: "move", args: ["down"] },
        { ref: "crate-pusher", action: "move", args: ["right"] },
        { ref: "crate-pusher", action: "move", args: ["left"] },
        { ref: "crate-pusher", action: "move", args: ["up"] },
        { ref: "crate-pusher", action: "move", args: ["right"] },
        { ref: "crate-pusher", action: "move", args: ["right"] },
        { ref: "crate-pusher", action: "move", args: ["down"] },
      ],
      expect: [
        {
          ref: "crate-pusher",
          state: { moves: 20, solved: true, status: "won" },
        },
        { change: { key: "moves", source: "agent", value: 20 } },
      ],
    },
    {
      id: "undo",
      title: "Undo the last move",
      intent: "Take back the winning push",
      steps: [{ ref: "crate-pusher", action: "undo", args: [] }],
      expect: [
        {
          ref: "crate-pusher",
          state: { moves: 19, solved: false, status: "playing" },
        },
      ],
    },
    {
      id: "reset",
      title: "Restart the puzzle",
      intent: "Put the crates and the courier back where puzzle 1 starts",
      steps: [{ ref: "crate-pusher", action: "reset", args: [] }],
      expect: [
        {
          ref: "crate-pusher",
          state: { moves: 0, puzzle: 1, pushes: 0, solved: false },
        },
      ],
    },
  ],
});
