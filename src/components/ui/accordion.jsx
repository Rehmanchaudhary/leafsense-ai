"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Accordion (Radix-free). type="single" (default, with
 * collapsible) or type="multiple"; controlled (value + onValueChange)
 * or uncontrolled (defaultValue). Triggers carry aria-expanded /
 * aria-controls and contents are labelled regions.
 * Styling: .ui-accordion* in globals.css. */
const AccordionContext = React.createContext(null);
const AccordionItemContext = React.createContext(null);

function Accordion({
  className,
  type = "single",
  collapsible = true,
  value,
  defaultValue,
  onValueChange,
  children,
  ...props
}) {
  const [internal, setInternal] = React.useState(
    defaultValue ?? (type === "multiple" ? [] : undefined)
  );
  const current = value ?? internal;
  const isOpen = React.useCallback(
    (itemValue) =>
      type === "multiple"
        ? Array.isArray(current) && current.includes(itemValue)
        : current === itemValue,
    [current, type]
  );
  const toggle = React.useCallback(
    (itemValue) => {
      let next;
      if (type === "multiple") {
        const list = Array.isArray(current) ? current : [];
        next = list.includes(itemValue)
          ? list.filter((v) => v !== itemValue)
          : [...list, itemValue];
      } else if (current === itemValue) {
        next = collapsible ? undefined : current;
      } else {
        next = itemValue;
      }
      if (value === undefined) setInternal(next);
      onValueChange?.(next);
    },
    [current, type, collapsible, value, onValueChange]
  );
  const baseId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const ctx = React.useMemo(() => ({ isOpen, toggle, baseId }), [isOpen, toggle, baseId]);
  return (
    <AccordionContext.Provider value={ctx}>
      <div className={cn("ui-accordion", className)} data-slot="accordion" {...props}>
        {children}
      </div>
    </AccordionContext.Provider>
  );
}

const AccordionItem = React.forwardRef(function AccordionItem(
  { className, value, children, ...props },
  ref
) {
  const ctx = React.useContext(AccordionContext);
  if (!ctx) throw new Error("AccordionItem must be used inside <Accordion>.");
  const open = ctx.isOpen(value);
  const itemCtx = React.useMemo(
    () => ({ value, open, baseId: ctx.baseId, toggle: ctx.toggle }),
    [value, open, ctx]
  );
  return (
    <AccordionItemContext.Provider value={itemCtx}>
      <div
        ref={ref}
        className={cn("ui-accordion-item", className)}
        data-slot="accordion-item"
        data-state={open ? "open" : "closed"}
        {...props}
      >
        {children}
      </div>
    </AccordionItemContext.Provider>
  );
});

const AccordionTrigger = React.forwardRef(function AccordionTrigger(
  { className, children, onClick, ...props },
  ref
) {
  const item = React.useContext(AccordionItemContext);
  if (!item) throw new Error("AccordionTrigger must be used inside <AccordionItem>.");
  return (
    <h3 className="ui-accordion-heading">
      <button
        ref={ref}
        type="button"
        id={`${item.baseId}-trigger-${item.value}`}
        aria-expanded={item.open}
        aria-controls={`${item.baseId}-content-${item.value}`}
        data-state={item.open ? "open" : "closed"}
        className={cn("ui-accordion-trigger", className)}
        data-slot="accordion-trigger"
        onClick={(e) => {
          item.toggle(item.value);
          onClick?.(e);
        }}
        {...props}
      >
        <span>{children}</span>
        <span className="ui-accordion-chevron" aria-hidden="true">▾</span>
      </button>
    </h3>
  );
});

const AccordionContent = React.forwardRef(function AccordionContent(
  { className, children, ...props },
  ref
) {
  const item = React.useContext(AccordionItemContext);
  if (!item) throw new Error("AccordionContent must be used inside <AccordionItem>.");
  return (
    <div
      ref={ref}
      role="region"
      id={`${item.baseId}-content-${item.value}`}
      aria-labelledby={`${item.baseId}-trigger-${item.value}`}
      hidden={!item.open}
      data-state={item.open ? "open" : "closed"}
      className={cn("ui-accordion-content", className)}
      data-slot="accordion-content"
      {...props}
    >
      <div className="ui-accordion-content-inner">{children}</div>
    </div>
  );
});

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
