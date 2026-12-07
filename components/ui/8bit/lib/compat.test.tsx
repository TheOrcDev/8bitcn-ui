import { cleanup, render, screen } from "@testing-library/react";
import { createRef, type ReactElement, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";

import {
  AlertDialog,
  AlertDialogTrigger,
} from "@/components/ui/8bit/alert-dialog";
import { Avatar } from "@/components/ui/8bit/avatar";
import { Button } from "@/components/ui/8bit/button";
import { Dialog, DialogTrigger } from "@/components/ui/8bit/dialog";
import { HoverCard, HoverCardTrigger } from "@/components/ui/8bit/hover-card";
import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { Popover, PopoverTrigger } from "@/components/ui/8bit/popover";
import { Separator } from "@/components/ui/8bit/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/8bit/tabs";
import { Toggle } from "@/components/ui/8bit/toggle";
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/8bit/tooltip";

afterEach(cleanup);

if (!Element.prototype.getAnimations) {
  Element.prototype.getAnimations = () => [];
}

function Tip({
  children,
  render: renderEl,
}: {
  children: ReactNode;
  render?: ReactElement;
}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger render={renderEl}>{children}</TooltipTrigger>
      </Tooltip>
    </TooltipProvider>
  );
}

function expectLink(ui: ReactElement, text: string, href: string) {
  render(ui);
  expect(screen.getByText(text).closest("a")?.getAttribute("href")).toBe(href);
}

describe("asChildProps", () => {
  it("passes the caller's render through untouched, whatever asChild says", () => {
    const el = <a href="/x">link</a>;
    expect(asChildProps(true, "Text", el)).toEqual({
      children: "Text",
      render: el,
    });
    expect(asChildProps(undefined, "Text", el)).toEqual({
      children: "Text",
      render: el,
    });
  });

  it("keeps text children when asChild has no element to render", () => {
    expect(() => asChildProps(true, "Hover me")).not.toThrow();
    expect(asChildProps(true, "Hover me")).toEqual({ children: "Hover me" });
    expect(asChildProps(true, null)).toEqual({ children: null });
  });

  it("turns the only element child into render", () => {
    const { render: el, children } = asChildProps(true, <a href="/x">Go</a>);
    expect(children).toBe("Go");
    expect(el).toMatchObject({ type: "a", props: { href: "/x" } });
  });
});

describe("Triggers that default asChild to true", () => {
  it("TooltipTrigger takes UI SDK's render with text children", () =>
    expectLink(<Tip render={<a href="/tip" />}>Hover me</Tip>, "Hover me", "/tip"));

  it("TooltipTrigger keeps an element child when render is given", () => {
    render(
      <Tip render={<a href="/tip" />}>
        <span data-testid="inner">Hover</span>
      </Tip>
    );
    expect(screen.getByTestId("inner").closest("a")).not.toBeNull();
  });

  it("TooltipTrigger with plain text and no asChild renders a trigger", () => {
    render(<Tip>Plain</Tip>);
    expect(screen.getByText("Plain")).toBeTruthy();
  });

  it("HoverCardTrigger takes UI SDK's render with text children", () =>
    expectLink(
      <HoverCard>
        <HoverCardTrigger render={<a href="/card" />}>Profile</HoverCardTrigger>
      </HoverCard>,
      "Profile",
      "/card"
    ));

  it("AlertDialogTrigger takes UI SDK's render with text children", () => {
    render(
      <AlertDialog>
        <AlertDialogTrigger render={<button data-testid="t" type="button" />}>
          Delete
        </AlertDialogTrigger>
      </AlertDialog>
    );
    expect(screen.getByTestId("t").textContent).toContain("Delete");
  });
});

describe("Components keep the caller's render", () => {
  it("Button", () =>
    expectLink(<Button render={<a href="/go" />}>Go</Button>, "Go", "/go"));

  it("Avatar", () => {
    const { container } = render(
      <Avatar render={<span data-testid="avatar-root" />}>AB</Avatar>
    );
    expect(container.querySelector("[data-testid='avatar-root']")).not.toBeNull();
  });

  it("Separator", () => {
    const { container } = render(<Separator render={<hr data-testid="hr" />} />);
    expect(container.querySelector("hr[data-testid='hr']")).not.toBeNull();
  });

  it("Toggle", () =>
    expectLink(<Toggle render={<a href="/bold" />}>Bold</Toggle>, "Bold", "/bold"));

  it("Tabs and TabsList", () => {
    const { container } = render(
      <Tabs defaultValue="a" render={<section data-testid="tabs-root" />}>
        <TabsList aria-label="Pick" render={<nav data-testid="tabs-list" />}>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Panel A</TabsContent>
      </Tabs>
    );
    expect(container.querySelector("section[data-testid='tabs-root']")).not.toBeNull();
    expect(container.querySelector("nav[data-testid='tabs-list']")).not.toBeNull();
  });
});

describe("Every asChild part keeps the caller's render", () => {
  it("DialogTrigger", () =>
    expectLink(
      <Dialog>
        <DialogTrigger render={<a href="/dialog" />}>Open</DialogTrigger>
      </Dialog>,
      "Open",
      "/dialog"
    ));

  it("PopoverTrigger", () =>
    expectLink(
      <Popover>
        <PopoverTrigger render={<a href="/popover" />}>Info</PopoverTrigger>
      </Popover>,
      "Info",
      "/popover"
    ));
});

describe("Tabs", () => {
  it("forwards the caller's ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Tabs defaultValue="a" ref={ref}>
        <TabsList aria-label="Pick">
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Panel A</TabsContent>
      </Tabs>
    );
    expect(ref.current).toBeInstanceOf(HTMLElement);
    expect(ref.current?.dataset.slot).toBe("tabs");
  });

  it("selects the first tab when uncontrolled without defaultValue", async () => {
    render(
      <Tabs>
        <TabsList aria-label="Pick">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Panel A</TabsContent>
        <TabsContent value="b">Panel B</TabsContent>
      </Tabs>
    );
    expect(
      screen.getByRole("tab", { name: "A" }).getAttribute("aria-selected")
    ).toBe("true");
    expect(await screen.findByText("Panel A")).toBeTruthy();
  });
});
