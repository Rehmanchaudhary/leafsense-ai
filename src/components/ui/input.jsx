import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Input. Pair with a <label htmlFor>. Pass
 * aria-invalid="true" for the error state. Styling: .ui-input in
 * globals.css. */
const Input = React.forwardRef(function Input({ className, type = "text", ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn("ui-input", className)}
      data-slot="input"
      {...props}
    />
  );
});

export { Input };
