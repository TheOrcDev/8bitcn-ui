import { defineBehaviors } from "@/lib/behaviors/define";

const THEMES = [
  "Default",
  "Sega",
  "Gameboy",
  "Atari",
  "Nintendo",
  "Arcade",
  "Neo Geo",
  "Soft Pop",
  "Pacman",
  "Vhs",
  "Rusty Byte",
  "Zelda",
  "Dungeon Torch",
  "Space Station",
  "Pixel Forest",
  "Ice Cavern",
  "Lava Core",
  "Glitch Mode",
  "Dwarven Vault",
  "Dragon Hoard",
  "Ancient Runes",
];

export default defineBehaviors({
  item: "theme-selector",
  behaviors: [
    {
      id: "pick",
      title: "Switch to the Gameboy theme",
      intent: "Apply a retro theme to the page",
      inputs: { theme: { type: "string", default: "Gameboy", enum: THEMES } },
      steps: [
        { ref: "Console palette", action: "setValue", args: ["{{theme}}"] },
      ],
      expect: [
        { ref: "Console palette", state: { value: "gameboy" } },
        { dom: { selector: "[data-active-theme='gameboy']" } },
      ],
    },
    {
      id: "pick-two-words",
      title: "Switch to the Neo Geo theme",
      intent: "Apply a theme whose name has two words",
      steps: [
        { ref: "Console palette", action: "setValue", args: ["Neo Geo"] },
      ],
      expect: [
        { ref: "Console palette", state: { value: "neo-geo" } },
        { dom: { selector: "[data-active-theme='neo-geo']" } },
        { change: { key: "value", ref: "Console palette", value: "neo-geo" } },
      ],
    },
    {
      id: "unknown",
      title: "Refuse an unknown theme",
      intent: "Learn the themes when one doesn't exist",
      steps: [{ ref: "Console palette", action: "setValue", args: ["Sepia"] }],
      expect: [
        {
          ref: "Console palette",
          refused: "Its items: Default, Sega, Gameboy",
        },
        { dom: { selector: "[data-active-theme='neo-geo']" } },
      ],
    },
    {
      id: "reset",
      title: "Go back to the Default theme",
      intent: "Restore the page's default look",
      steps: [
        { ref: "Console palette", action: "setValue", args: ["Default"] },
      ],
      expect: [
        { ref: "Console palette", state: { value: "default" } },
        { dom: { selector: "[data-active-theme='default']" } },
      ],
    },
    {
      id: "keyboard",
      title: "Select pattern",
      intent:
        "Check the open theme list's roles, arrows and typeahead against the ARIA listbox pattern",
      ciOnly: true,
      steps: [{ ref: "Console palette", action: "setOpen", args: [true] }],
      expect: [],
      pattern: { name: "listbox", ref: "Console palette" },
    },
  ],
});
