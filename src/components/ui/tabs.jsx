"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Tabs (Radix-free: small context + buttons, with
 * tablist/tab/tabpanel roles and aria-selected/aria-controls wiring).
 * Supports controlled (value + onValueChange) and uncontrolled
 * (defaultValue) use, matching the shadcn API:
 *
 *   <Tabs defaultValue="a">
 *     <TabsList><TabsTrigger value="a">A</TabsTrigger></TabsList>
 *     <TabsContent value="a">…</TabsContent>
 *   </Tabs>
 *
 * Styling: .ui-tabs* in globals.css. */
const TabsContext = React.createContext(null);

function useTabs(component) {
  const ctx = React.useContext(TabsContext);
  if (!ctx) throw new Error(`${component} must be used inside <Tabs>.`);
  return ctx;
}

const Tabs = React.forwardRef(function Tabs(
  { className, value, defaultValue, onValueChange, children, ...props },
  ref
) {
  const [internal, setInternal] = React.useState(defaultValue);
  const current = value ?? internal;
  const setValue = React.useCallback(
    (next) => {
      if (value === undefined) setInternal(next);
      onValueChange?.(next);
    },
    [value, onValueChange]
  );
  const baseId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const ctx = React.useMemo(
    () => ({ value: current, setValue, baseId }),
    [current, setValue, baseId]
  );
  return (
    <TabsContext.Provider value={ctx}>
      <div ref={ref} className={cn("ui-tabs", className)} data-slot="tabs" {...props}>
        {children}
      </div>
    </TabsContext.Provider>
  );
});

const TabsList = React.forwardRef(function TabsList({ className, ...props }, ref) {
  return (
    <div ref={ref} role="tablist" className={cn("ui-tabs-list", className)} data-slot="tabs-list" {...props} />
  );
});

const TabsTrigger = React.forwardRef(function TabsTrigger(
  { className, value, disabled, onClick, ...props },
  ref
) {
  const ctx = useTabs("TabsTrigger");
  const active = ctx.value === value;
  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      id={`${ctx.baseId}-tab-${value}`}
      aria-selected={active}
      aria-controls={`${ctx.baseId}-panel-${value}`}
      data-state={active ? "active" : "inactive"}
      disabled={disabled}
      className={cn("ui-tabs-trigger", className)}
      data-slot="tabs-trigger"
      onClick={(e) => {
        ctx.setValue(value);
        onClick?.(e);
      }}
      {...props}
    />
  );
});

const TabsContent = React.forwardRef(function TabsContent({ className, value, ...props }, ref) {
  const ctx = useTabs("TabsContent");
  if (ctx.value !== value) return null;
  return (
    <div
      ref={ref}
      role="tabpanel"
      id={`${ctx.baseId}-panel-${value}`}
      aria-labelledby={`${ctx.baseId}-tab-${value}`}
      className={cn("ui-tabs-content", className)}
      data-slot="tabs-content"
      {...props}
    />
  );
});

export { Tabs, TabsList, TabsTrigger, TabsContent };
