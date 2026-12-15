"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Switch (Radix-free button with role="switch").
 * Controlled (checked + onCheckedChange) or uncontrolled
 * (defaultChecked). Give it an aria-label or pair it with a visible
 * label via aria-labelledby. Optional name/value renders a hidden
 * input for form submission. Styling: .ui-switch* in globals.css. */
const Switch = React.forwardRef(function Switch(
  {
    className,
    checked,
    defaultChecked = false,
    onCheckedChange,
    disabled = false,
    name,
    value = "on",
    onClick,
    ...props
  },
  ref
) {
  const [internal, setInternal] = React.useState(defaultChecked);
  const isChecked = checked ?? internal;
  return (
    <>
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={isChecked}
        data-state={isChecked ? "checked" : "unchecked"}
        disabled={disabled}
        className={cn("ui-switch", className)}
        data-slot="switch"
        onClick={(e) => {
          const next = !isChecked;
          if (checked === undefined) setInternal(next);
          onCheckedChange?.(next);
          onClick?.(e);
        }}
        {...props}
      >
        <span className="ui-switch-thumb" data-slot="switch-thumb" aria-hidden="true" />
      </button>
      {name && <input type="hidden" name={name} value={isChecked ? value : ""} />}
    </>
  );
});

export { Switch };
