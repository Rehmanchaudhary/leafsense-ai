/* shadcn/ui-style className helper.
 *
 * The upstream shadcn cn() is clsx + tailwind-merge, which only earns its
 * keep when Tailwind utility classes can conflict. This app styles its
 * components with hand-written CSS in globals.css (no Tailwind — see the
 * "shadcn/ui components" section there and the README), so cn() is a tiny
 * join helper: it accepts strings, arrays and { className: boolean }
 * objects, drops falsy values, and joins the rest. Later classes win in
 * CSS by source order in globals.css, not by merge logic. */
export function cn(...inputs) {
  const classes = [];
  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === "string") {
      classes.push(input);
    } else if (Array.isArray(input)) {
      const nested = cn(...input);
      if (nested) classes.push(nested);
    } else if (typeof input === "object") {
      for (const [key, value] of Object.entries(input)) {
        if (value) classes.push(key);
      }
    }
  }
  return classes.join(" ");
}
