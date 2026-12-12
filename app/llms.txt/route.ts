import { siteConfig } from "@/lib/site";

const llmsTxt = `# 8bitcn/ui

${siteConfig.description}

8bitcn/ui is an open-source shadcn/ui registry of pixelated 8-bit components, page blocks, and game-ready interfaces for React and Next.js.

## Install

Add a component with the shadcn CLI:

\`\`\`bash
pnpm dlx shadcn@latest add @8bitcn/button
\`\`\`

Replace \`button\` with any registry name, such as \`@8bitcn/card\` or \`@8bitcn/dialog\`. Every item works in any shadcn style, including the default Base UI style (\`base-nova\`). Keep the default \`@/\` import aliases: a few files install exactly as written.

Components install on UI SDK by default. Most components also come in a Radix UI version, which is deprecated: it is removed in the release after next, and files you already installed keep working (guide: ${siteConfig.url}/docs/migration-ui-sdk). Put \`radix/\` in front of the name. It uses the same \`@8bitcn\` registry, with no setup, and works in any shadcn style, including the default Base UI style (\`base-nova\`): it brings its own Radix shadcn parts in \`components/ui/8bit/radix/\` and leaves \`components/ui/*.tsx\` alone. Its files use the default \`@/\` import aliases:

\`\`\`bash
pnpm dlx shadcn@latest add @8bitcn/radix/dialog
\`\`\`

Blocks come in UI SDK only. \`@8bitcn/legacy-<name>\` is an older alias for \`@8bitcn/radix/<name>\`. Only the UI SDK version joins the agent bridge below.

## Behaviors for agents

Components are being rebased on UI SDK (https://ui-sdk.dev), so an agent can read and drive them through the UI SDK agent bridge instead of clicking. Every item with behaviors publishes them as JSON: what a person can do with the component, as UI SDK \`act()\` steps plus the expected results.

- Index of every item: ${siteConfig.url}/r/behaviors.json (inputs, expected results, \`needsPerson\` and \`ciOnly\` flags, docs page)
- One item, with its steps: ${siteConfig.url}/r/behaviors/<item>.json, such as ${siteConfig.url}/r/behaviors/badge.json
- JSON Schema: ${siteConfig.url}/r/behaviors.schema.json
- Guide: ${siteConfig.url}/docs/agents

### Replay a behavior

1. Open the item's \`docs\` URL from the index. Behaviors run against the live preview on that page.
2. In the page, run \`await window.__8bitcn.behaviors.run("<preview>")\`. It plays every runnable behavior in order and returns \`{ passed, failed, skipped, results }\` with a message per behavior. Pass \`{ only: ["<id>"] }\` for one behavior, or \`{ title: "<preview title>" }\` when the page has several previews with that name.
3. In a browser with WebMCP, the docs pages register \`list_behaviors\`, \`get_behaviors\` and \`run_behavior\`, next to UI SDK's \`snapshot\`, \`query\` and \`act\`.
4. To drive a behavior yourself, send each of its \`steps\` to \`window.__8bitcn.agent.act({ steps: [step] })\` one at a time, then compare \`expect\` with \`await window.__8bitcn.agent.snapshot()\` (the bridge loads on first use, so await \`snapshot()\` too). Replace \`{{input}}\` placeholders with a value of the declared input type (or its \`default\`).
5. Skip behaviors with \`needsPerson: true\` (the control carries \`data-agent-confirm\`; ask a person) and \`ciOnly: true\` (keyboard and ARIA checks for CI).

In your own app, \`createAgent()\` from \`@ui-sdk/react/agent\` gives your agent the same bridge for 8bitcn components.

## Key links

- Home: ${siteConfig.url}
- Getting started: ${siteConfig.url}/docs
- Components: ${siteConfig.url}/docs/components
- Blocks: ${siteConfig.url}/docs/blocks
- Agents: ${siteConfig.url}/docs/agents
- Migrate to UI SDK: ${siteConfig.url}/docs/migration-ui-sdk
- Behaviors index: ${siteConfig.url}/r/behaviors.json
- Themes: ${siteConfig.url}/themes
- Design guide (pixel borders, type, themes, conventions): ${siteConfig.url}/design.md
- GitHub: https://github.com/TheOrcDev/8bitcn-ui
- Full docs for LLMs: ${siteConfig.url}/llms-full.txt

## License

MIT
`;

export function GET() {
  return new Response(llmsTxt, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
