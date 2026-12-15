"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Select built on the native <select> element, so it
 * keeps full keyboard/screen-reader/mobile-picker support without a
 * Radix dependency. API mirrors shadcn where the native element allows:
 *
 *   <Select value={crop} onValueChange={setCrop} aria-label="Crop">
 *     <SelectValue placeholder="Choose a crop" />
 *     <SelectItem value="tomato">Tomato</SelectItem>
 *     <SelectGroup label="Cereals">
 *       <SelectItem value="wheat">Wheat</SelectItem>
 *     </SelectGroup>
 *   </Select>
 *
 * SelectValue renders the disabled placeholder option; standard
 * value/defaultValue/onChange props also work. Styling: .ui-select*
 * in globals.css. */
const Select = React.forwardRef(function Select(
  { className, wrapperClassName, onValueChange, onChange, children, ...props },
  ref
) {
  return (
    <span className={cn("ui-select-wrap", wrapperClassName)} data-slot="select-wrap">
      <select
        ref={ref}
        className={cn("ui-select", className)}
        data-slot="select"
        onChange={(e) => {
          onChange?.(e);
          onValueChange?.(e.target.value);
        }}
        {...props}
      >
        {children}
      </select>
      <span className="ui-select-chevron" aria-hidden="true">▾</span>
    </span>
  );
});

/* Placeholder option (shown while no value is chosen). */
function SelectValue({ placeholder = "Select…" }) {
  return (
    <option value="" disabled hidden>
      {placeholder}
    </option>
  );
}

const SelectGroup = React.forwardRef(function SelectGroup({ label, ...props }, ref) {
  return <optgroup ref={ref} label={label} data-slot="select-group" {...props} />;
});

const SelectItem = React.forwardRef(function SelectItem({ ...props }, ref) {
  return <option ref={ref} data-slot="select-item" {...props} />;
});

export { Select, SelectValue, SelectGroup, SelectItem };
