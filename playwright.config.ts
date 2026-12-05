import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3000);
// Point at a running site (a dev server, or a Vercel preview) to skip the
// local server: BEHAVIORS_BASE_URL=http://localhost:3000 pnpm test:behaviors
const externalBaseURL = process.env.BEHAVIORS_BASE_URL;
const baseURL = externalBaseURL ?? `http://localhost:${port}`;
const ci = Boolean(process.env.CI);
// Several worktrees share this machine. Reusing "whatever answers on the
// port" would test another branch's server, so reuse is opt-in; a busy port
// fails loudly instead. Pick your own: PORT=3201 pnpm test:behaviors
const reuseServer = process.env.BEHAVIORS_REUSE_SERVER === "1";

export default defineConfig({
  testDir: "test",
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: ci ? 2 : undefined,
  timeout: 60_000,
  reporter: ci
    ? [["github"], ["html", { open: "never" }], ["list"]]
    : [["list"], ["html", { open: "never" }]],
  // Visual guard: baselines that don't exist yet are written, not failed.
  // The pilot commits the first Linux baselines from CI.
  updateSnapshots: "missing",
  snapshotPathTemplate: "{testDir}/__screenshots__/{projectName}/{arg}{ext}",
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled" },
  },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 900 },
      },
    },
  ],
  webServer: externalBaseURL
    ? undefined
    : {
        // CI runs `pnpm build` first. Locally, build, then run with your own
        // PORT; BEHAVIORS_REUSE_SERVER=1 reuses a server you started there.
        command: `pnpm start --port ${port}`,
        url: `${baseURL}/docs`,
        reuseExistingServer: reuseServer && !ci,
        timeout: 120_000,
      },
});
