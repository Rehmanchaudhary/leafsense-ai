import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Textarea. Pair with a <label htmlFor>. Pass
 * aria-invalid="true" for the error state. Styling: .ui-textarea in
 * globals.css. */
const Textarea = React.forwardRef(function Textarea({ className, rows = 4, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn("ui-textarea", className)}
      data-slot="textarea"
      {...props}
    />
  );
});

export { Textarea };
