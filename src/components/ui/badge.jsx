import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
  { variants: { variant: {
      default: "bg-[#e6f4dc] text-[#2c5233]",
      secondary: "bg-[#eef0e9] text-[#3d4f43]",
      outline: "border border-[#d8ded0] text-[#3d4f43]",
      success: "bg-[#dcf2e3] text-[#166534]",
      warning: "bg-[#fef3c7] text-[#92400e]",
      destructive: "bg-[#fee2e2] text-[#991b1b]",
  } }, defaultVariants: { variant: "default" } }
);
function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
export { Badge, badgeVariants };
