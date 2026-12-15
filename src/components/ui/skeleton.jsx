import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Skeleton loading placeholder. Size it with className
 * or style (width/height). Decorative: pair with an aria-busy region or
 * visually-hidden "Loading…" text for screen readers.
 * Styling: .ui-skeleton in globals.css (pulse respects reduced motion). */
const Skeleton = React.forwardRef(function Skeleton({ className, ...props }, ref) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("ui-skeleton", className)}
      data-slot="skeleton"
      {...props}
    />
  );
});

export { Skeleton };
