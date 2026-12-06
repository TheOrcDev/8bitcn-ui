import { cleanup, render, screen } from "@testing-library/react";
import { createRef } from "react";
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

// jsdom has no Web Animations API; UI SDK waits on it when a panel leaves.
if (!Element.prototype.getAnimations) {
  Element.prototype.getAnimations = () => [];
}

describe("asChildProps", () => {
  it("passes the caller's render through untouched, whatever asChild says", () => {
    const render = <a href="/x">link</a>;
    expect(asChildProps(true, "Text", render)).toEqual({
      children: "Text",
      render,
    });
    expect(asChildProps(undefined, "Text", render)).toEqual({
      children: "Text",
      render,
    });
  });

  it("keeps text children when asChild has no element to render", () => {
    expect(() => asChildProps(true, "Hover me")).not.toThrow();
    expect(asChildProps(true, "Hover me")).toEqual({ children: "Hover me" });
    expect(asChildProps(true, null)).toEqual({ children: null });
  });

  it("turns the only element child into render", () => {
    const { render, children } = asChildProps(true, <a href="/x">Go</a>);
    expect(children).toBe("Go");
    expect(render).toMatchObject({ type: "a", props: { href: "/x" } });
  });
});

describe("Triggers that default asChild to true", () => {
  it("TooltipTrigger takes UI SDK's render with text children", () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger render={<a href="/tip" />}>Hover me</TooltipTrigger>
        </Tooltip>
      </TooltipProvider>
    );
    const link = screen.getByText("Hover me").closest("a");
    expect(link?.getAttribute("href")).toBe("/tip");
  });

  it("TooltipTrigger keeps an element child when render is given", () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger render={<a href="/tip" />}>
            <span data-testid="inner">Hover</span>
          </TooltipTrigger>
        </Tooltip>
      </TooltipProvider>
    );
    expect(screen.getByTestId("inner").closest("a")).not.toBeNull();
  });

  it("TooltipTrigger with plain text and no asChild renders a trigger", () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>Plain</TooltipTrigger>
        </Tooltip>
      </TooltipProvider>
    );
    expect(screen.getByText("Plain")).toBeTruthy();
  });

  it("HoverCardTrigger takes UI SDK's render with text children", () => {
    render(
      <HoverCard>
        <HoverCardTrigger render={<a href="/card" />}>Profile</HoverCardTrigger>
      </HoverCard>
    );
    expect(
      screen.getByText("Profile").closest("a")?.getAttribute("href")
    ).toBe("/card");
  });

  it("AlertDialogTrigger takes UI SDK's render with text children", () => {
    render(
      <AlertDialog>
        <AlertDialogTrigger render={<button type="button" data-testid="t" />}>
          Delete
        </AlertDialogTrigger>
      </AlertDialog>
    );
    expect(screen.getByTestId("t").textContent).toContain("Delete");
  });
});

describe("Components keep the caller's render", () => {
  it("Button", () => {
    render(<Button render={<a href="/go" />}>Go</Button>);
    expect(screen.getByText("Go").closest("a")?.getAttribute("href")).toBe(
      "/go"
    );
  });

  it("Avatar", () => {
    const { container } = render(
      <Avatar render={<span data-testid="avatar-root" />}>AB</Avatar>
    );
    expect(container.querySelector("[data-testid='avatar-root']")).not.toBe(
      null
    );
  });

  it("Separator", () => {
    const { container } = render(<Separator render={<hr data-testid="hr" />} />);
    expect(container.querySelector("hr[data-testid='hr']")).not.toBeNull();
  });

  it("Toggle", () => {
    render(<Toggle render={<a href="/bold" />}>Bold</Toggle>);
    expect(
      screen.getByText("Bold").closest("a")?.getAttribute("href")
    ).toBe("/bold");
  });

  it("Tabs and TabsList", () => {
    const { container } = render(
      <Tabs defaultValue="a" render={<section data-testid="tabs-root" />}>
        <TabsList aria-label="Pick" render={<nav data-testid="tabs-list" />}>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Panel A</TabsContent>
      </Tabs>
    );
    expect(
      container.querySelector("section[data-testid='tabs-root']")
    ).not.toBeNull();
    expect(
      container.querySelector("nav[data-testid='tabs-list']")
    ).not.toBeNull();
  });
});

describe("Every asChild part keeps the caller's render", () => {
  it("DialogTrigger", () => {
    render(
      <Dialog>
        <DialogTrigger render={<a href="/dialog" />}>Open</DialogTrigger>
      </Dialog>
    );
    expect(
      screen.getByText("Open").closest("a")?.getAttribute("href")
    ).toBe("/dialog");
  });

  it("PopoverTrigger", () => {
    render(
      <Popover>
        <PopoverTrigger render={<a href="/popover" />}>Info</PopoverTrigger>
      </Popover>
    );
    expect(
      screen.getByText("Info").closest("a")?.getAttribute("href")
    ).toBe("/popover");
  });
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
