import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Alert. Variants: default | destructive | success |
 * warning (success/warning map to this app's lime/amber status
 * colours). role="alert" by default; pass role="status" for polite
 * announcements. Styling: .ui-alert* in globals.css. */
const alertVariants = {
  variant: {
    default: "ui-alert--default",
    destructive: "ui-alert--destructive",
    success: "ui-alert--success",
    warning: "ui-alert--warning",
  },
};

const Alert = React.forwardRef(function Alert(
  { className, variant = "default", role = "alert", ...props },
  ref
) {
  return (
    <div
      ref={ref}
      role={role}
      className={cn(
        "ui-alert",
        alertVariants.variant[variant] ?? alertVariants.variant.default,
        className
      )}
      data-slot="alert"
      {...props}
    />
  );
});

const AlertTitle = React.forwardRef(function AlertTitle({ className, ...props }, ref) {
  return <h5 ref={ref} className={cn("ui-alert-title", className)} data-slot="alert-title" {...props} />;
});

const AlertDescription = React.forwardRef(function AlertDescription({ className, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn("ui-alert-description", className)}
      data-slot="alert-description"
      {...props}
    />
  );
});

export { Alert, AlertTitle, AlertDescription, alertVariants };
