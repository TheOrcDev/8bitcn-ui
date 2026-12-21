import { canvas, type Sprite, sprite, stamp } from "./pixel-sprite";
import type { SceneProps } from "./scenes";

// Cloud Post: a mail balloon carries a sealed letter between two floating
// postboxes and keeps sailing past the landing. Two moving layers (the
// balloon and one cloud strip) over a still sky, stepped at 8 frames a second.
// Palette: o foreground, p primary, h primary-foreground, c card, m muted,
// s muted-foreground. Frame 0 is the parked balloon, so a paused or
// reduced-motion scene shows the letter midair.

const BALLOON = sprite([
  "....ooooooo....",
  "..oophppphpoo..",
  ".opphppppphppo.",
  ".ophppppppphpo.",
  "opphppppppphppo",
  "opphppppppphppo",
  "opphppppppphppo",
  "opphppppppphppo",
  ".ophppppppphpo.",
  ".opphppppphppo.",
  "..ophppppphpo..",
  "...oophphpoo...",
  ".....ooooo.....",
  ".....o...o.....",
  ".....o...o.....",
  "...ooooooooo...",
  "...oocccccoo...",
  "...ococccoco...",
  "...occosocco...",
  "...occccccco...",
  "...ooooooooo...",
]);

const POSTBOX = [
  "..ooooo..",
  ".occccco.",
  "occccccco",
  "ooooooooo",
  "ocoooooco",
  "occccccco",
  "occcpccco",
  "occccccco",
  "occccccco",
  "ooooooooo",
  "...ooo...",
  "...ooo...",
];

const ISLAND_CLOUD = [
  "..........oooooo..............",
  "........oommmmmmoo...oooo.....",
  "...oooooommmmmmmmmoooommmmo...",
  "..ommmmmmmmmmmmmmmmmmmmmmmmoo.",
  ".ommmmmmmmmmmmmmmmmmmmmmmmmmmo",
  "ommmmmmmmmmmmmmmmmmmmmmmmmmmmo",
  "osmmmmmmmmmmmmmmmmmmmmmmmmmsso",
  ".ossssmmmmmmmmmmmmmmmmmssssso.",
  "..oooossssssssssssssssssoooo..",
  "......oooooooooooooooooo......",
];

const ISLAND = sprite(
  stamp(stamp(canvas(30, 21), POSTBOX, 11, 0), ISLAND_CLOUD, 0, 11)
);

const SMALL_CLOUD = [
  "....oooo........",
  "..oommmmoo.ooo..",
  ".ommmmmmmmommmo.",
  "ommmmmmmmmmmmmmo",
  "ossmmmmmmmmmmsso",
  ".oooooooooooooo.",
];

const WIDE_CLOUD = [
  ".......ooooo..........",
  "...ooooommmmmoo.oooo..",
  "..ommmmmmmmmmmmommmmo.",
  ".ommmmmmmmmmmmmmmmmmmo",
  "ommmmmmmmmmmmmmmmmmmmo",
  "ossssmmmmmmmmmmmssssso",
  ".ooooooooooooooooooooo",
];

// One tile of the cloud strip; the strip shows it twice and slides one tile.
const CLOUD_BAND = sprite(
  stamp(
    stamp(
      stamp(stamp(canvas(180, 12), SMALL_CLOUD, 6, 2), WIDE_CLOUD, 48, 5),
      SMALL_CLOUD,
      96,
      0
    ),
    WIDE_CLOUD,
    138,
    3
  )
);

const FOUR = ["o.o", "o.o", "ooo", "..o", "..o"];
const ZERO = ["ooo", "o.o", "o.o", "o.o", "ooo"];

// The only address on the clouds, on a card-coloured plate so the digits keep
// the card/foreground contrast in every theme.
const PLATE = [
  "ooooooooooooooo",
  "occccccccccccco",
  "occccccccccccco",
  "occccccccccccco",
  "occccccccccccco",
  "occccccccccccco",
  "occccccccccccco",
  "occccccccccccco",
  "ooooooooooooooo",
];

const ADDRESS_CLOUD = sprite(
  stamp(
    stamp(
      [
        "........oooooooo..........",
        "....ooooommmmmmmmoo.ooo...",
        "..oommmmmmmmmmmmmmmommmo..",
        ".ommmmmmmmmmmmmmmmmmmmmmo.",
        "ommmmmmmmmmmmmmmmmmmmmmmmo",
        "ommmmmmmmmmmmmmmmmmmmmmmmo",
        "ommmmmmmmmmmmmmmmmmmmmmmmo",
        "ommmmmmmmmmmmmmmmmmmmmmmmo",
        "ommmmmmmmmmmmmmmmmmmmmmmmo",
        "ommmmmmmmmmmmmmmmmmmmmmmmo",
        "ossmmmmmmmmmmmmmmmmmmmmsso",
        ".ooooooooooooooooooooooooo",
      ],
      PLATE,
      5,
      1
    ),
    stamp(stamp(stamp(canvas(11, 5), FOUR, 0, 0), ZERO, 4, 0), FOUR, 8, 0),
    7,
    3
  )
);

// Balloon path: [share of the gap between the postboxes, lift in cqh].
// Ten 1.6 s legs; 13 steps each is 8 frames a second.
const DRIFT: [number, number][] = [
  [0.5, -12],
  [0.88, -13],
  [1, 0],
  [1.16, -6],
  [0.84, -14],
  [0.5, -12],
  [0.12, -13],
  [0, 0],
  [-0.16, -6],
  [0.16, -14],
  [0.5, -12],
];

const at = ([share, lift]: [number, number]) =>
  `transform:translate(calc(var(--cp-span)*${share}),${lift}cqh)`;

const driftKeyframes = DRIFT.map(
  (point, index) => `${(index * 100) / (DRIFT.length - 1)}%{${at(point)}}`
).join("");

const STYLES = `
.cp{position:absolute;inset:0;overflow:hidden;container-type:size}
.cp-world{position:absolute;inset:0;--u:.7cqw;--cp-left:22cqw;--cp-span:56cqw}
@container (aspect-ratio < 1.6){.cp-world{--u:1.15cqw;--cp-left:22cqw;--cp-span:56cqw}}
.cp svg{position:absolute;display:block;shape-rendering:crispEdges;overflow:visible}
.cp-o{fill:var(--foreground)}.cp-p{fill:var(--primary)}.cp-h{fill:var(--primary-foreground)}
.cp-c{fill:var(--card)}.cp-m{fill:var(--muted)}.cp-s{fill:var(--muted-foreground)}
.cp-strip{position:absolute;left:0;top:4cqh;display:flex;width:calc(var(--u)*360);animation:cp-clouds 24s steps(192) infinite}
.cp-strip svg{position:static;width:calc(var(--u)*180)}
.cp-address{left:calc(50cqw - var(--u)*13);bottom:0;width:calc(var(--u)*26)}
.cp-island{bottom:6cqh;width:calc(var(--u)*30)}
.cp-island-a{left:calc(var(--cp-left) - var(--u)*15)}
.cp-island-b{left:calc(var(--cp-left) + var(--cp-span) - var(--u)*15)}
.cp-balloon{left:calc(var(--cp-left) - var(--u)*7.5);bottom:calc(6cqh + var(--u)*22);width:calc(var(--u)*15);${at(DRIFT[0])};animation:cp-drift 16s steps(13) infinite}
.cp[data-running=false] .cp-strip,.cp[data-running=false] .cp-balloon{animation-play-state:paused}
@keyframes cp-clouds{to{transform:translateX(calc(var(--u)*-180))}}
@keyframes cp-drift{${driftKeyframes}}
@media (prefers-reduced-motion:reduce){.cp-strip,.cp-balloon{animation:none}}
`;

function PixelArt({ art, className }: { art: Sprite; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      focusable="false"
      viewBox={`0 0 ${art.width} ${art.height}`}
    >
      {art.paths.map(([pixel, path]) => (
        <path className={`cp-${pixel}`} d={path} key={pixel} />
      ))}
    </svg>
  );
}

export function CloudPost({ running }: SceneProps) {
  return (
    <div className="cp" data-running={running} data-scene="cloud-post">
      <style>{STYLES}</style>
      <div className="cp-world">
        <div className="cp-strip">
          <PixelArt art={CLOUD_BAND} />
          <PixelArt art={CLOUD_BAND} />
        </div>
        <PixelArt art={ADDRESS_CLOUD} className="cp-address" />
        <PixelArt art={ISLAND} className="cp-island cp-island-a" />
        <PixelArt art={ISLAND} className="cp-island cp-island-b" />
        <PixelArt art={BALLOON} className="cp-balloon" />
      </div>
    </div>
  );
}
