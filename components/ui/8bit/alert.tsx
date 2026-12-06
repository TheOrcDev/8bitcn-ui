import { type VariantProps, cva } from "class-variance-authority";

/**
 * 8bitcn alert. Usage (the install printed it too):
 *
 * import { Alert, AlertTitle, AlertDescription } from "@/components/ui/8bit/alert";
 *
 * <Alert variant="destructive">
 *   <AlertTitle>Save failed</AlertTitle>
 *   <AlertDescription>Check your connection and try again.</AlertDescription>
 * </Alert>
 *
 * - variant: default | destructive. font="normal" drops the pixel font. Root has role alert.
 * - An svg as a direct child of Alert shows as the icon, left of the title.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/alert)
 */

import { cn } from "@/lib/utils";

import {
  Alert as ShadcnAlert,
  AlertDescription as ShadcnAlertDescription,
  AlertTitle as ShadcnAlertTitle,
} from "@/components/ui/alert";

export const alertVariants = cva("", {
  variants: {
    font: {
      normal: "",
      retro: "retro",
    },
    variant: {
      default: "bg-card text-card-foreground",
      destructive:
        "text-destructive bg-card [&>svg]:text-current *:data-[slot=alert-description]:text-destructive/90",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export interface BitAlertProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof alertVariants> {}

// The pixel border is drawn with CSS on the wrapper, which keeps the alert's
// layout in flex and grid parents: ::before draws the top bar and corners,
// ::after the bottom ones, and two box-shadows draw the side bars. ::before
// sits on z-1 so its corners paint over the alert, as the old divs did.
const pixelBorder =
  "[--pixel-border:var(--foreground)] dark:[--pixel-border:var(--ring)] ring-0 [--tw-ring-offset-shadow:-12px_0_0_-6px_var(--pixel-border),12px_0_0_-6px_var(--pixel-border)] before:pointer-events-none before:absolute before:z-1 before:inset-x-[6px] before:-top-[6px] before:h-[18px] before:border-t-[6px] before:border-(--pixel-border) before:shadow-[-12px_0_0_-6px_var(--pixel-border),12px_0_0_-6px_var(--pixel-border)] after:pointer-events-none after:absolute after:inset-x-[6px] after:-bottom-[6px] after:h-[18px] after:border-b-[6px] after:border-(--pixel-border) after:shadow-[-12px_0_0_-6px_var(--pixel-border),12px_0_0_-6px_var(--pixel-border)]";

function Alert({ children, className, font, variant, ...props }: BitAlertProps) {
  return (
    <div className={cn("relative", pixelBorder)} data-pixel-border="outline">
      <ShadcnAlert
        {...props}
        variant={variant}
        className={cn(
          "relative rounded-none border-none bg-background",
          font !== "normal" && "retro",
          className
        )}
      >
        {children}
      </ShadcnAlert>
    </div>
  );
}

function AlertTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <ShadcnAlertTitle
      className={cn("line-clamp-1 font-medium tracking-tight", className)}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <ShadcnAlertDescription
      className={cn(
        "text-muted-foreground grid justify-items-start gap-1 text-sm [&_p]:leading-relaxed",
        className
      )}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription };
