import { defineBehaviors } from "@/lib/behaviors/define";

// Duel Block: each fighter's HP is a controlled Health Bar (the hud-bar
// primitive) named after the fighter, so an agent reads and changes HP with
// setValue, damage and heal. "Hit" rolls random damage for whoever's turn it
// is, so its behaviors check that the target is no longer full, not a number.
export default defineBehaviors({
  item: "duel-block",
  behaviors: [
    {
      id: "read",
      title: "Read both fighters' HP",
      intent: "See that both fighters start at full health",
      steps: [],
      expect: [
        { ref: "Paladin", state: { value: 100, max: 100, full: true } },
        { ref: "Orc Warrior", state: { value: 100, max: 100, full: true } },
      ],
    },
    {
      id: "attack",
      title: "Hit the Orc Warrior",
      intent: "Attack on the Paladin's turn; the enemy's HP drops",
      steps: [{ ref: "Hit", action: "press" }],
      expect: [
        { ref: "Orc Warrior", state: { full: false, empty: false } },
        { ref: "Paladin", state: { value: 100 } },
        { dom: { text: "Round 2" } },
      ],
    },
    {
      id: "counter",
      title: "Take the Orc's counter",
      intent: "Hit again on the Orc's turn; the Paladin's HP drops",
      steps: [{ ref: "Hit", action: "press" }],
      expect: [
        { ref: "Paladin", state: { full: false, empty: false } },
        { dom: { text: "Round 3" } },
      ],
    },
    {
      id: "heal",
      title: "Heal the Paladin",
      intent: "Refill the Paladin's HP to max",
      steps: [{ ref: "Paladin", action: "heal", args: [] }],
      expect: [
        { ref: "Paladin", state: { value: 100, full: true } },
        { change: { key: "value", ref: "Paladin", value: 100 } },
        { dom: { text: "100/100" } },
      ],
    },
    {
      id: "refuse-overheal",
      title: "Refuse HP over max",
      intent: "Learn the HP range from the refusal",
      steps: [{ ref: "Paladin", action: "setValue", args: [150] }],
      expect: [
        { ref: "Paladin", refused: "from 0 to 100" },
        { ref: "Paladin", state: { value: 100 } },
      ],
    },
    {
      id: "victory",
      title: "Finish the Orc for a victory",
      intent: "Deal the last 100 damage; the Paladin wins",
      steps: [{ ref: "Orc Warrior", action: "damage", args: [100] }],
      expect: [
        { ref: "Orc Warrior", state: { value: 0, empty: true } },
        { dom: { selector: "[data-slot='badge']", text: "Paladin wins!" } },
        { ref: "Hit", absent: true },
      ],
    },
    {
      id: "rematch",
      title: "Press Rematch",
      intent: "Reset the duel to round 1 with full HP",
      steps: [{ ref: "Rematch", action: "press" }],
      expect: [
        { ref: "Paladin", state: { value: 100, full: true } },
        { ref: "Orc Warrior", state: { value: 100, full: true } },
        { dom: { text: "Round 1" } },
        { ref: "Rematch", absent: true },
      ],
    },
    {
      id: "defeat",
      title: "Lose the duel",
      intent: "Drop the Paladin to 0 HP; the Orc Warrior wins",
      steps: [{ ref: "Paladin", action: "setValue", args: [0] }],
      expect: [
        { ref: "Paladin", state: { value: 0, empty: true } },
        { dom: { selector: "[data-slot='badge']", text: "Orc Warrior wins!" } },
      ],
    },
  ],
});
