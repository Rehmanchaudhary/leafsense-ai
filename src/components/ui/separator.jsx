import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Separator. orientation: "horizontal" (default) |
 * "vertical". Decorative by default (aria-hidden); pass
 * decorative={false} to expose it as a separator landmark.
 * Styling: .ui-separator* in globals.css. */
const Separator = React.forwardRef(function Separator(
  { className, orientation = "horizontal", decorative = true, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      role={decorative ? undefined : "separator"}
      aria-hidden={decorative || undefined}
      aria-orientation={decorative ? undefined : orientation}
      data-orientation={orientation}
      className={cn(
        "ui-separator",
        orientation === "vertical" ? "ui-separator--vertical" : "ui-separator--horizontal",
        className
      )}
      data-slot="separator"
      {...props}
    />
  );
});

export { Separator };
