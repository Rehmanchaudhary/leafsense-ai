import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Card family. Styling lives in the "shadcn/ui
 * components" section of globals.css (.ui-card*), reusing the app's
 * panel/line variables and the hover spotlight glow, so cards match the
 * existing .panel surfaces instead of introducing a second theme. */
const Card = React.forwardRef(function Card({ className, ...props }, ref) {
  return <div ref={ref} className={cn("ui-card", className)} data-slot="card" {...props} />;
});

const CardHeader = React.forwardRef(function CardHeader({ className, ...props }, ref) {
  return <div ref={ref} className={cn("ui-card-header", className)} data-slot="card-header" {...props} />;
});

const CardTitle = React.forwardRef(function CardTitle({ className, ...props }, ref) {
  return <div ref={ref} className={cn("ui-card-title", className)} data-slot="card-title" {...props} />;
});

const CardDescription = React.forwardRef(function CardDescription({ className, ...props }, ref) {
  return (
    <div ref={ref} className={cn("ui-card-description", className)} data-slot="card-description" {...props} />
  );
});

const CardContent = React.forwardRef(function CardContent({ className, ...props }, ref) {
  return <div ref={ref} className={cn("ui-card-content", className)} data-slot="card-content" {...props} />;
});

const CardFooter = React.forwardRef(function CardFooter({ className, ...props }, ref) {
  return <div ref={ref} className={cn("ui-card-footer", className)} data-slot="card-footer" {...props} />;
});

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
