import * as React from "react";
import { cn } from "@/lib/utils";

/* shadcn/ui-style Button (no Tailwind/Radix in this app — variants map to
 * the .ui-btn classes in the "shadcn/ui components" section of
 * globals.css, which reuse the app's CSS variables).
 *
 * variant: default | secondary | outline | ghost | destructive | link
 * size:    sm | default | lg | icon
 * asChild: render the single child element (e.g. a Next <Link>) with the
 *          button classes merged in, instead of a <button>. */
const buttonVariants = {
  variant: {
    default: "ui-btn--default",
    secondary: "ui-btn--secondary",
    outline: "ui-btn--outline",
    ghost: "ui-btn--ghost",
    destructive: "ui-btn--destructive",
    link: "ui-btn--link",
  },
  size: {
    sm: "ui-btn--sm",
    default: "ui-btn--default-size",
    lg: "ui-btn--lg",
    icon: "ui-btn--icon",
  },
};

const Button = React.forwardRef(function Button(
  { className, variant = "default", size = "default", asChild = false, type, ...props },
  ref
) {
  const classes = cn(
    "ui-btn",
    buttonVariants.variant[variant] ?? buttonVariants.variant.default,
    buttonVariants.size[size] ?? buttonVariants.size.default,
    className
  );
  if (asChild) {
    const child = React.Children.only(props.children);
    const { children, ...rest } = props;
    return React.cloneElement(child, {
      ...rest,
      ref,
      className: cn(classes, child.props.className),
    });
  }
  return <button ref={ref} type={type ?? "button"} className={classes} data-slot="button" {...props} />;
});

export { Button, buttonVariants };
