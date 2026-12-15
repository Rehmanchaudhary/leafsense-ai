import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Tooltip (CSS-driven, no portal): content appears on
 * hover and on keyboard focus of the trigger. Keep tooltip text short
 * and non-essential — it is a hint, never the only label.
 *
 *   <Tooltip>
 *     <TooltipTrigger asChild><Button>…</Button></TooltipTrigger>
 *     <TooltipContent side="top">Hint text</TooltipContent>
 *   </Tooltip>
 *
 * side: top (default) | bottom | left | right.
 * Styling: .ui-tooltip* in globals.css. */
function TooltipProvider({ children }) {
  return <>{children}</>;
}

const Tooltip = React.forwardRef(function Tooltip({ className, ...props }, ref) {
  return <span ref={ref} className={cn("ui-tooltip", className)} data-slot="tooltip" {...props} />;
});

const TooltipTrigger = React.forwardRef(function TooltipTrigger(
  { asChild = false, className, ...props },
  ref
) {
  if (asChild) {
    const child = React.Children.only(props.children);
    const { children, ...rest } = props;
    return React.cloneElement(child, {
      ...rest,
      ref,
      className: cn("ui-tooltip-trigger", className, child.props.className),
    });
  }
  return (
    <button
      ref={ref}
      type="button"
      className={cn("ui-tooltip-trigger", className)}
      data-slot="tooltip-trigger"
      {...props}
    />
  );
});

const TooltipContent = React.forwardRef(function TooltipContent(
  { className, side = "top", ...props },
  ref
) {
  return (
    <span
      ref={ref}
      role="tooltip"
      data-side={side}
      className={cn("ui-tooltip-content", `ui-tooltip-content--${side}`, className)}
      data-slot="tooltip-content"
      {...props}
    />
  );
});

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
