import * as React from "react";
import { cn } from "@/lib/utils";
const Input = React.forwardRef(({ className, type, ...props }, ref) => (
  <input type={type} ref={ref}
    className={cn("flex h-12 w-full rounded-2xl border border-[#d8ded0] bg-white px-4 py-2 text-[15px] text-[#1c2b21] placeholder:text-[#8fa696] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1b7a3d]/35 focus-visible:border-[#1b7a3d] disabled:cursor-not-allowed disabled:opacity-50", className)}
    {...props} />
));
Input.displayName = "Input";
export { Input };
