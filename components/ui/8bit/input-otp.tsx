"use client";

/**
 * 8bitcn input-otp. Usage (the install printed it too):
 *
 * import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/8bit/input-otp";
 *
 * <InputOTP maxLength={4} pattern="digits" value={code} onChange={setCode} onComplete={verify} aria-label="PIN">
 *   <InputOTPGroup>
 *     <InputOTPSlot index={0} /><InputOTPSlot index={1} /><InputOTPSlot index={2} /><InputOTPSlot index={3} />
 *   </InputOTPGroup>
 * </InputOTP>
 *
 * Also exports: InputOTPSeparator.
 * - maxLength is required and needs one InputOTPSlot per index. onChange(value: string) on every change (onValueChange works too), onComplete(value: string) once every slot is filled.
 * - pattern: "digits" | "letters" | "alphanumeric", a RegExp, or a regex source string tested per character. id and aria-* go to the one real input. InputOTPSeparator goes between groups.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/input-otp)
 */

import {
  OTPInputGroup,
  OTPInputSeparator,
  OTPInputSlot,
  OTPInput as UiOTPInput,
} from "@ui-sdk/react/otp-input";
import type { OTPInputSlotState } from "@ui-sdk/react/otp-input";
import { type VariantProps, cva } from "class-variance-authority";
import { Dot } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const inputVariants = cva("", {
  variants: {
    font: {
      normal: "",
      retro: "retro",
    },
  },
  defaultVariants: {
    font: "retro",
  },
});

interface SharedProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof inputVariants> {
  className?: string;
  children?: React.ReactNode;
}

type UiOTPInputProps = React.ComponentProps<typeof UiOTPInput>;

interface InputOTPProps
  extends Omit<
    UiOTPInputProps,
    "children" | "className" | "maxLength" | "onChange" | "pattern"
  > {
  maxLength: number;
  value?: string;
  /** Radix-era (`input-otp`) change callback; `onValueChange` works too. */
  onChange?: (value: string) => unknown;
  /** `input-otp`'s callback once every slot is filled. */
  onComplete?: (value: string) => unknown;
  /**
   * Which characters it accepts: `"digits"`, `"letters"`, `"alphanumeric"`,
   * a RegExp, or an `input-otp` pattern string such as `REGEXP_ONLY_DIGITS`.
   */
  pattern?: UiOTPInputProps["pattern"] | string;
  /** `input-otp`'s class for the slots' container. */
  containerClassName?: string;
  children?: React.ReactNode;
  className?: string;
  font?: "normal" | "retro";
}

const NAMED_PATTERNS = new Set(["digits", "letters", "alphanumeric"]);

/** `input-otp` took a regex source for the whole code; UI SDK tests each character. */
function toPattern(
  pattern: InputOTPProps["pattern"]
): UiOTPInputProps["pattern"] {
  if (typeof pattern !== "string" || NAMED_PATTERNS.has(pattern)) {
    return pattern as UiOTPInputProps["pattern"];
  }
  return new RegExp(pattern);
}

/**
 * `maxLength`, `value`, `onChange(value)`, `onComplete(value)`, `pattern`,
 * `disabled` and `name` work as with `input-otp`. Agents read the code as
 * "[redacted]": it is a secret.
 */
export const InputOTP = ({
  className,
  containerClassName,
  font,
  maxLength,
  value,
  onChange,
  onComplete,
  onValueChange,
  onValueCommit,
  pattern,
  children,
  ...otherProps
}: InputOTPProps) => {
  return (
    <div className={cn("relative w-fit", className)}>
      <UiOTPInput
        {...otherProps}
        className={cn(
          "flex items-center gap-2 has-[:disabled]:opacity-50 data-disabled:opacity-50",
          containerClassName,
          font !== "normal" && "retro"
        )}
        maxLength={maxLength}
        onValueChange={(next, details) => {
          onChange?.(next);
          onValueChange?.(next, details);
        }}
        onValueCommit={(next, details) => {
          onComplete?.(next);
          onValueCommit?.(next, details);
        }}
        pattern={toPattern(pattern)}
        value={value}
      >
        {children}
      </UiOTPInput>
    </div>
  );
};

export const InputOTPGroup = ({ className, ...props }: SharedProps) => {
  return (
    <OTPInputGroup
      {...(props as Omit<React.ComponentProps<typeof OTPInputGroup>, "className">)}
      className={cn("flex items-center", "flex gap-2", className)}
    />
  );
};

function slotContent(state: OTPInputSlotState) {
  return (
    <>
      {state.char}
      {state.hasFakeCaret && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-4 w-px animate-caret-blink bg-foreground duration-1000" />
        </div>
      )}
    </>
  );
}

export const InputOTPSlot = ({
  className,
  font,
  index = 0,
  ...props
}: SharedProps & { index?: number }) => {
  return (
    <div className="relative size-12 border-y-6 border-foreground dark:border-ring">
      <OTPInputSlot
        {...(props as Omit<
          React.ComponentProps<typeof OTPInputSlot>,
          "children" | "className" | "index"
        >)}
        className={cn(
          "relative flex h-10 w-10 items-center justify-center border-y border-r border-input text-sm transition-all first:rounded-l-md first:border-l last:rounded-r-md",
          "pl-1 size-full text-center text-xl tracking-widest z-0 ring-0 border-transparent ",
          font !== "normal" && "retro",
          className
        )}
        index={index}
      >
        {slotContent}
      </OTPInputSlot>

      <div
        className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
        aria-hidden="true"
      />
    </div>
  );
};

export const InputOTPSeparator = ({ className, ...props }: SharedProps) => {
  return (
    <OTPInputSeparator
      {...(props as Omit<
        React.ComponentProps<typeof OTPInputSeparator>,
        "children" | "className"
      >)}
      className={cn("", className)}
    >
      <Dot aria-hidden="true" />
    </OTPInputSeparator>
  );
};
