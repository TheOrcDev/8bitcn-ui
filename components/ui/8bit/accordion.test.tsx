import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/8bit/accordion";

afterEach(cleanup);

// jsdom has no Web Animations API; UI SDK waits on it when a panel closes.
if (!Element.prototype.getAnimations) {
  Element.prototype.getAnimations = () => [];
}

function Faq(props: React.ComponentProps<typeof Accordion>) {
  return (
    <Accordion {...props}>
      <AccordionItem value="one">
        <AccordionTrigger>First</AccordionTrigger>
        <AccordionContent>First answer</AccordionContent>
      </AccordionItem>
      <AccordionItem value="two">
        <AccordionTrigger>Second</AccordionTrigger>
        <AccordionContent>Second answer</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

describe("Accordion compat", () => {
  it('reports a string for type="single", and "" once closed', async () => {
    const onValueChange = vi.fn();
    render(<Faq collapsible onValueChange={onValueChange} type="single" />);
    const first = screen.getByRole("button", { name: "First" });

    await userEvent.click(first);
    expect(onValueChange).toHaveBeenLastCalledWith("one", expect.anything());
    expect(screen.getByText("First answer")).toBeTruthy();

    await userEvent.click(first);
    expect(onValueChange).toHaveBeenLastCalledWith("", expect.anything());
  });

  it('keeps Radix\'s default for type="single": the open item stays open', async () => {
    render(<Faq defaultValue="one" type="single" />);
    const first = screen.getByRole("button", { name: "First" });
    await userEvent.click(first);
    expect(first.getAttribute("aria-expanded")).toBe("true");
  });

  it('reports a list for type="multiple"', async () => {
    const onValueChange = vi.fn();
    render(<Faq onValueChange={onValueChange} type="multiple" />);
    await userEvent.click(screen.getByRole("button", { name: "First" }));
    await userEvent.click(screen.getByRole("button", { name: "Second" }));
    expect(onValueChange).toHaveBeenLastCalledWith(
      ["one", "two"],
      expect.anything()
    );
  });

  it("puts each trigger in a heading", () => {
    render(<Faq type="single" />);
    expect(screen.getAllByRole("heading")).toHaveLength(2);
  });
});
