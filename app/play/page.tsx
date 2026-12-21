import type { Metadata } from "next";

import { AxeTrailLauncher } from "@/components/axe-trail/launcher";
import { JsonLd } from "@/components/json-ld";
import { Kbd } from "@/components/ui/8bit/kbd";
import { CONTROL_ROWS } from "@/lib/games/axe-trail/controls";
import { webPageJsonLd } from "@/lib/json-ld";
import { createPageMetadata } from "@/lib/metadata";
import { absoluteUrl } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

const playPath = "/play";
const playTitle = "Axe Trail, an 8-bit orc platformer";
const playDescription =
  "Play Axe Trail: an orc with an axe runs, jumps and chops through forest, bog and ash to relight the clan totem. A free browser game built with 8bitcn/ui.";

export const metadata: Metadata = createPageMetadata({
  path: playPath,
  title: playTitle,
  description: playDescription,
});

const structuredData = webPageJsonLd({
  name: playTitle,
  description: playDescription,
  url: absoluteUrl(playPath),
});

export default function PlayPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 md:py-12">
      <JsonLd data={structuredData} />
      <header className="flex flex-col gap-3 text-center">
        <h1 className="retro font-bold text-2xl md:text-3xl">Axe Trail</h1>
        <p className="mx-auto max-w-2xl text-muted-foreground text-xs">
          The clan's Ember Totem has gone cold. Carry the axe from the village,
          through Pinewood Edge, Bog Hollow and the Ash Cliffs, up to the Sky
          Forge, and bring the fire home.
        </p>
      </header>

      <AxeTrailLauncher />

      <section
        aria-labelledby="axe-trail-controls"
        className="flex flex-col gap-4"
      >
        <h2 className="retro text-base" id="axe-trail-controls">
          How to play
        </h2>
        <ul className="grid gap-3 text-xs sm:grid-cols-2">
          {CONTROL_ROWS.map((row) => (
            <li className="flex flex-wrap items-center gap-2" key={row.action}>
              <span className="retro w-16 shrink-0">{row.action}</span>
              {row.keys.map((key) => (
                <Kbd key={key}>{key}</Kbd>
              ))}
              <span className="text-muted-foreground">or {row.touch}</span>
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground text-xs">
          The chop-dash opens up in Bog Hollow and breaks cracked walls. Three
          hearts, checkpoints along the way, and assists in Options (sound,
          extra hearts, a slower game, safe pits, reduced motion). Ember shards
          give a heart back every 50; every level hides three runestones. A
          gamepad works too.
        </p>
      </section>
    </div>
  );
}
