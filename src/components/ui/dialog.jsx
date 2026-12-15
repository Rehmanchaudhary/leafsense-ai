"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Dialog (Radix-free). Controlled (open + onOpenChange)
 * or uncontrolled (defaultOpen). Overlay click and Escape close it;
 * focus moves into the panel on open and returns to the trigger on
 * close. Styling: .ui-dialog* in globals.css.
 *
 *   <Dialog>
 *     <DialogTrigger asChild><Button>Open</Button></DialogTrigger>
 *     <DialogContent>
 *       <DialogHeader><DialogTitle>…</DialogTitle>
 *       <DialogDescription>…</DialogDescription></DialogHeader>
 *       <DialogFooter><DialogClose asChild><Button>Done</Button></DialogClose></DialogFooter>
 *     </DialogContent>
 *   </Dialog> */
const DialogContext = React.createContext(null);

function useDialog(component) {
  const ctx = React.useContext(DialogContext);
  if (!ctx) throw new Error(`${component} must be used inside <Dialog>.`);
  return ctx;
}

function Dialog({ open, defaultOpen = false, onOpenChange, children }) {
  const [internal, setInternal] = React.useState(defaultOpen);
  const isOpen = open ?? internal;
  const triggerRef = React.useRef(null);
  const setOpen = React.useCallback(
    (next) => {
      if (open === undefined) setInternal(next);
      onOpenChange?.(next);
    },
    [open, onOpenChange]
  );
  const ctx = React.useMemo(
    () => ({ open: isOpen, setOpen, triggerRef }),
    [isOpen, setOpen]
  );
  return <DialogContext.Provider value={ctx}>{children}</DialogContext.Provider>;
}

const DialogTrigger = React.forwardRef(function DialogTrigger(
  { asChild = false, onClick, ...props },
  ref
) {
  const ctx = useDialog("DialogTrigger");
  const handleClick = (e) => {
    ctx.triggerRef.current = e.currentTarget;
    ctx.setOpen(true);
    onClick?.(e);
  };
  if (asChild) {
    const child = React.Children.only(props.children);
    const { children, ...rest } = props;
    return React.cloneElement(child, {
      ...rest,
      ref,
      "aria-haspopup": "dialog",
      "aria-expanded": ctx.open,
      onClick: (e) => {
        handleClick(e);
        child.props.onClick?.(e);
      },
    });
  }
  return (
    <button
      ref={ref}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={ctx.open}
      data-slot="dialog-trigger"
      onClick={handleClick}
      {...props}
    />
  );
});

const DialogContent = React.forwardRef(function DialogContent(
  { className, children, showClose = true, ...props },
  ref
) {
  const ctx = useDialog("DialogContent");
  const panelRef = React.useRef(null);
  const titleId = React.useId();

  React.useEffect(() => {
    if (!ctx.open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") ctx.setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      ctx.triggerRef.current?.focus?.();
    };
  }, [ctx.open, ctx]);

  if (!ctx.open) return null;
  return (
    <div
      className="ui-dialog-overlay"
      data-slot="dialog-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) ctx.setOpen(false);
      }}
    >
      <div
        ref={(node) => {
          panelRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn("ui-dialog-content", className)}
        data-slot="dialog-content"
        {...props}
      >
        <DialogContext.Provider value={{ ...ctx, titleId }}>
          {children}
        </DialogContext.Provider>
        {showClose && (
          <button
            type="button"
            className="ui-dialog-close"
            aria-label="Close dialog"
            onClick={() => ctx.setOpen(false)}
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
});

const DialogHeader = React.forwardRef(function DialogHeader({ className, ...props }, ref) {
  return <div ref={ref} className={cn("ui-dialog-header", className)} data-slot="dialog-header" {...props} />;
});

const DialogFooter = React.forwardRef(function DialogFooter({ className, ...props }, ref) {
  return <div ref={ref} className={cn("ui-dialog-footer", className)} data-slot="dialog-footer" {...props} />;
});

const DialogTitle = React.forwardRef(function DialogTitle({ className, ...props }, ref) {
  const ctx = React.useContext(DialogContext);
  return (
    <h2
      ref={ref}
      id={ctx?.titleId}
      className={cn("ui-dialog-title", className)}
      data-slot="dialog-title"
      {...props}
    />
  );
});

const DialogDescription = React.forwardRef(function DialogDescription({ className, ...props }, ref) {
  return <p ref={ref} className={cn("ui-dialog-description", className)} data-slot="dialog-description" {...props} />;
});

const DialogClose = React.forwardRef(function DialogClose({ asChild = false, onClick, ...props }, ref) {
  const ctx = useDialog("DialogClose");
  const handleClick = (e) => {
    ctx.setOpen(false);
    onClick?.(e);
  };
  if (asChild) {
    const child = React.Children.only(props.children);
    const { children, ...rest } = props;
    return React.cloneElement(child, {
      ...rest,
      ref,
      onClick: (e) => {
        handleClick(e);
        child.props.onClick?.(e);
      },
    });
  }
  return <button ref={ref} type="button" data-slot="dialog-close" onClick={handleClick} {...props} />;
});

export {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose,
};
