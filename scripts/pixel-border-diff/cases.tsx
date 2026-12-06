// Cases for the pixel-border screenshot diff (see run.mjs).
// Each group renders a grid of cells from one side's modules ("old" = the git
// ref, "new" = the working tree). run.mjs screenshots the same group from both
// sides in the same slot and compares every pixel.
import type { ReactNode } from "react";

// biome-ignore lint/suspicious/noExplicitAny: modules differ between sides
type Mods = Record<string, any>;

export interface Group {
  id: string;
  render: (m: Mods) => ReactNode;
}

const VARIANTS = [
  "default",
  "destructive",
  "outline",
  "secondary",
  "ghost",
  "link",
] as const;
const SIZES = ["default", "sm", "lg", "icon"] as const;

function Icon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="24"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="24"
    >
      <path d="M5 12h14M12 5v14" />
    </svg>
  );
}

function Cell({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div className="p-3" data-case={id}>
      {children}
    </div>
  );
}

function buttonMatrix(Button: Mods[string], prefix: string) {
  const cells: ReactNode[] = [];
  for (const font of ["retro", "normal"] as const) {
    for (const variant of VARIANTS) {
      for (const size of SIZES) {
        const id = `${prefix}:${variant}/${size}/${font}`;
        cells.push(
          <Cell id={id} key={id}>
            <Button
              font={font === "normal" ? "normal" : undefined}
              size={size}
              type="button"
              variant={variant}
            >
              {size === "icon" ? <Icon /> : "Play"}
            </Button>
          </Cell>
        );
      }
    }
  }
  return cells;
}

function buttonExtras(Button: Mods[string], prefix: string) {
  const c = (id: string, node: ReactNode) => (
    <Cell id={`${prefix}:${id}`} key={id}>
      {node}
    </Cell>
  );
  return [
    c("long", <Button type="button">Start new game</Button>),
    c(
      "icon-text",
      <Button type="button">
        <Icon /> Save
      </Button>
    ),
    c(
      "icon-text-sm-outline",
      <Button size="sm" type="button" variant="outline">
        <Icon /> Load
      </Button>
    ),
    c("disabled", <Button disabled>Locked</Button>),
    c(
      "disabled-outline",
      <Button disabled variant="outline">
        Locked
      </Button>
    ),
    c(
      "as-child",
      <Button asChild>
        <a href="#play">Play now</a>
      </Button>
    ),
    c(
      "as-child-outline",
      <Button asChild variant="outline">
        <a href="#play">Play now</a>
      </Button>
    ),
    c(
      "w-full",
      <div style={{ width: 233.5 }}>
        <Button className="w-full" type="button">
          Continue
        </Button>
      </div>
    ),
    c(
      "tall",
      <Button className="h-16" type="button">
        Tall
      </Button>
    ),
    c(
      "fractional",
      <div style={{ paddingLeft: 0.5, paddingTop: 0.25 }}>
        <Button type="button" variant="secondary">
          Fraction
        </Button>
        <Button size="icon" type="button">
          <Icon />
        </Button>
      </div>
    ),
    c(
      "focus",
      <span data-focus="">
        <Button type="button">Focus</Button>
      </span>
    ),
  ];
}

function Grid({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-[1180px] flex-wrap items-start">{children}</div>
  );
}

function alertCells(m: Mods) {
  const { Alert, AlertTitle, AlertDescription } = m.alert;
  const cells: ReactNode[] = [];
  for (const variant of ["default", "destructive"] as const) {
    for (const font of ["retro", "normal"] as const) {
      for (const icon of [false, true]) {
        const id = `alert:${variant}/${font}/${icon ? "icon" : "plain"}`;
        cells.push(
          <Cell id={id} key={id}>
            <div style={{ width: 333.5 }}>
              <Alert
                font={font === "normal" ? "normal" : undefined}
                variant={variant}
              >
                {icon ? <Icon /> : null}
                <AlertTitle>Quest updated</AlertTitle>
                <AlertDescription>
                  A new path opened in the forest. Talk to the elder before
                  nightfall.
                </AlertDescription>
              </Alert>
            </div>
          </Cell>
        );
      }
    }
  }
  cells.push(
    <Cell id="alert:custom-class" key="custom">
      <div className="flex" style={{ width: 280.25 }}>
        <Alert className="mb-4 bg-primary text-primary-foreground">
          <AlertTitle>Custom</AlertTitle>
        </Alert>
      </div>
    </Cell>
  );
  return cells;
}

function groupCells(m: Mods, key: string, prefix: string) {
  const { ButtonGroup, ButtonGroupSeparator } = m[key];
  const Button = m[key === "button-group" ? "button" : "legacy/button"].Button;
  return [
    <Cell id={`${prefix}:horizontal`} key="h">
      <ButtonGroup>
        <Button type="button" variant="outline">
          Back
        </Button>
        <Button type="button" variant="outline">
          Next
        </Button>
        <Button type="button" variant="outline">
          Skip
        </Button>
      </ButtonGroup>
    </Cell>,
    <Cell id={`${prefix}:separator`} key="s">
      <ButtonGroup>
        <Button type="button">Save</Button>
        <ButtonGroupSeparator />
        <Button size="icon" type="button">
          <Icon />
        </Button>
      </ButtonGroup>
    </Cell>,
    <Cell id={`${prefix}:vertical`} key="v">
      <ButtonGroup orientation="vertical">
        <Button type="button" variant="secondary">
          Up
        </Button>
        <Button type="button" variant="secondary">
          Down
        </Button>
      </ButtonGroup>
    </Cell>,
  ];
}

export const groups: Group[] = [
  {
    id: "button",
    render: (m) => (
      <Grid>
        {buttonMatrix(m.button.Button, "button")}
        {buttonExtras(m.button.Button, "button")}
      </Grid>
    ),
  },
  {
    id: "legacy-button",
    render: (m) => (
      <Grid>
        {buttonMatrix(m["legacy/button"].Button, "legacy-button")}
        {buttonExtras(m["legacy/button"].Button, "legacy-button")}
      </Grid>
    ),
  },
  // One focused element per group: only one element can hold focus.
  ...(["button", "legacy/button"] as const).map((key) => ({
    id: `${key.replace("/", "-")}-focus-icon`,
    render: (m: Mods) => {
      const { Button } = m[key];
      return (
        <Grid>
          <Cell id={`${key}:focus-icon`}>
            <span data-focus="">
              <Button size="icon" type="button" variant="outline">
                <Icon />
              </Button>
            </span>
          </Cell>
          <Cell id={`${key}:focus-icon-default`}>
            <Button size="icon" type="button">
              <Icon />
            </Button>
          </Cell>
        </Grid>
      );
    },
  })),
  { id: "alert", render: (m) => <Grid>{alertCells(m)}</Grid> },
  {
    id: "button-group",
    render: (m) => <Grid>{groupCells(m, "button-group", "button-group")}</Grid>,
  },
  {
    id: "legacy-button-group",
    render: (m) => (
      <Grid>{groupCells(m, "legacy/button-group", "legacy-button-group")}</Grid>
    ),
  },
  ...(["carousel", "legacy/carousel"] as const).map((key) => ({
    id: key.replace("/", "-"),
    render: (m: Mods) => {
      const {
        Carousel,
        CarouselContent,
        CarouselItem,
        CarouselNext,
        CarouselPrevious,
      } = m[key];
      return (
        <Grid>
          {(["horizontal", "vertical"] as const).map((orientation) => (
            <Cell id={`${key}:${orientation}`} key={orientation}>
              <div className="px-16 py-14">
                <Carousel className="w-48" orientation={orientation}>
                  <CarouselContent
                    className={orientation === "vertical" ? "h-24" : ""}
                  >
                    {[1, 2, 3].map((n) => (
                      <CarouselItem key={n}>
                        <div className="flex h-20 items-center justify-center border">
                          {n}
                        </div>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  <CarouselPrevious />
                  <CarouselNext />
                </Carousel>
              </div>
            </Cell>
          ))}
        </Grid>
      );
    },
  })),
];
