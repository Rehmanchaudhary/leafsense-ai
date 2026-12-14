import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Progress (Radix-free: a track div with an indicator
 * whose width is value%). value is 0-100 and clamped; tone picks the
 * indicator gradient — "default" is the app's mint→lime meter, "warning"
 * the amber one used for uncertain/low-confidence results. Exposes the
 * standard progressbar ARIA attributes. Styling: .ui-progress* in
 * globals.css. */
const Progress = React.forwardRef(function Progress(
  { className, indicatorClassName, value = 0, tone = "default", ...props },
  ref
) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn("ui-progress", className)}
      data-slot="progress"
      {...props}
    >
      <div
        className={cn("ui-progress-indicator", tone === "warning" && "ui-progress-indicator--warning", indicatorClassName)}
        data-slot="progress-indicator"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
});

export { Progress };
