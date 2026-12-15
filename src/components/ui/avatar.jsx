"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Avatar. AvatarImage hides itself if the image fails
 * to load, revealing AvatarFallback (initials) underneath.
 * Styling: .ui-avatar* in globals.css. */
const Avatar = React.forwardRef(function Avatar({ className, ...props }, ref) {
  return <span ref={ref} className={cn("ui-avatar", className)} data-slot="avatar" {...props} />;
});

const AvatarImage = React.forwardRef(function AvatarImage(
  { className, alt = "", onError, ...props },
  ref
) {
  const [failed, setFailed] = React.useState(false);
  if (failed) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      alt={alt}
      className={cn("ui-avatar-image", className)}
      data-slot="avatar-image"
      onError={(e) => {
        setFailed(true);
        onError?.(e);
      }}
      {...props}
    />
  );
});

const AvatarFallback = React.forwardRef(function AvatarFallback({ className, ...props }, ref) {
  return (
    <span
      ref={ref}
      className={cn("ui-avatar-fallback", className)}
      data-slot="avatar-fallback"
      aria-hidden="true"
      {...props}
    />
  );
});

export { Avatar, AvatarImage, AvatarFallback };
