import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Badge. Variants: the shadcn set (default, secondary,
 * outline, destructive) plus success/warning, which map to this app's
 * lime/amber status colours so existing status pills keep their meaning.
 * Styling: .ui-badge* in globals.css. */
const badgeVariants = {
  variant: {
    default: "ui-badge--default",
    secondary: "ui-badge--secondary",
    outline: "ui-badge--outline",
    destructive: "ui-badge--destructive",
    success: "ui-badge--success",
    warning: "ui-badge--warning",
  },
};

const Badge = React.forwardRef(function Badge({ className, variant = "default", ...props }, ref) {
  return (
    <span
      ref={ref}
      className={cn("ui-badge", badgeVariants.variant[variant] ?? badgeVariants.variant.default, className)}
      data-slot="badge"
      {...props}
    />
  );
});

export { Badge, badgeVariants };
