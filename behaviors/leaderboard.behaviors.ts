import { defineBehaviors } from "@/lib/behaviors/define";

// Leaderboard is static (decision Q4): an ordered list named after its title,
// one item per player in rank order, each with `data-rank`.
export default defineBehaviors({
  item: "leaderboard",
  behaviors: [
    {
      id: "read-ranks",
      title: "Read the top ranks",
      intent: "See who holds rank 1 and rank 2",
      steps: [],
      expect: [
        { dom: { role: "list", name: "LEADERBOARD" } },
        { dom: { role: "listitem", count: 5 } },
        { dom: { selector: "li[data-rank='1']", text: "OrcDev" } },
        { dom: { selector: "li[data-rank='2']", text: "Shadow Mage" } },
      ],
    },
    {
      id: "read-own-rank",
      title: "Find your own rank",
      intent: "See the current player's rank and the YOU badge",
      steps: [],
      expect: [
        { dom: { selector: "li[data-rank='5']", text: "Retro Lover" } },
        {
          dom: {
            selector: "li[data-rank='5'] [data-slot='badge']",
            text: "YOU",
          },
        },
        { dom: { text: "Showing top 5 players" } },
      ],
    },
  ],
});
