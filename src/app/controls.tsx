// The app's own small controls, so every search box and every dropdown looks
// and moves alike. A SearchField has no glow ring when focused: a line of ink
// dots under it drifts while you type (the same cue as the command palette,
// .search-field in styles.css). A Choice is a Radix select dressed to match,
// in place of the browser's native dropdown.

import type { ComponentProps, ReactNode, Ref } from "react";
import { Icon, Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue, cn } from "@nexis/design";

export function SearchField({
  className,
  inputClassName,
  ref,
  icon = true,
  size = "md",
  end,
  ...props
}: Omit<ComponentProps<"input">, "size"> & {
  /** On the wrapper: width and placement. */
  className?: string;
  inputClassName?: string;
  ref?: Ref<HTMLInputElement>;
  icon?: boolean;
  size?: "sm" | "md" | "lg";
  /** Something at the end of the box (a button, a count). */
  end?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "search-field relative flex items-center gap-2 rounded-xl bg-muted/55 px-3 transition-colors focus-within:bg-muted/80 hover:bg-muted/70",
        size === "sm" ? "h-8" : size === "lg" ? "h-12" : "h-10",
        className,
      )}
    >
      {icon && <Icon name="search" size={size === "lg" ? "md" : "sm"} className="shrink-0 text-muted-foreground" />}
      <input
        ref={ref}
        type="text"
        {...props}
        className={cn(
          "min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground",
          size === "sm" ? "text-body" : size === "lg" ? "text-base" : "text-sm",
          inputClassName,
        )}
      />
      {end}
    </div>
  );
}

/** An option; `group` sets it under a heading, `disabled` shows it without letting it be chosen. */
export type ChoiceOption = { value: string; label: string; group?: string; disabled?: boolean };

export function Choice({
  value,
  onChange,
  options,
  label,
  placeholder,
  className,
  size = "md",
  id,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly ChoiceOption[];
  id?: string;
  /** Accessible name. */
  label: string;
  placeholder?: string;
  className?: string;
  size?: "sm" | "md";
  disabled?: boolean;
}) {
  // Radix reserves "" for "nothing chosen" (the placeholder shows); an option
  // whose value is "" maps to a sentinel and back.
  const EMPTY = "__none__";
  const chosen = value || (options.some((o) => !o.value) ? EMPTY : "");
  return (
    <Select value={chosen} onValueChange={(v) => onChange(v === EMPTY ? "" : v)} disabled={disabled}>
      <SelectTrigger
        id={id}
        aria-label={label}
        className={cn(
          "rounded-xl border-none bg-muted/55 shadow-none transition-colors hover:bg-muted/70 focus-visible:ring-0 data-[state=open]:bg-muted/80",
          size === "sm" ? "h-8 text-body" : "h-10 text-sm",
          className,
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="max-h-80">
        {groups(options).map(([group, items]) => {
          const list = items.map((o) => (
            <SelectItem key={o.value || EMPTY} value={o.value || EMPTY} disabled={o.disabled}>
              {o.label}
            </SelectItem>
          ));
          return group ? (
            <SelectGroup key={group}>
              <SelectLabel>{group}</SelectLabel>
              {list}
            </SelectGroup>
          ) : list;
        })}
      </SelectContent>
    </Select>
  );
}

/** Options in runs of the same group, in their order. */
function groups(options: readonly ChoiceOption[]): [string | undefined, ChoiceOption[]][] {
  const out: [string | undefined, ChoiceOption[]][] = [];
  for (const o of options) {
    const last = out[out.length - 1];
    if (last && last[0] === o.group) last[1].push(o);
    else out.push([o.group, [o]]);
  }
  return out;
}

/**
 * A build command for a missing data file, shown only in development. A
 * released copy ships its data; a reader there never sees `pnpm`.
 */
export function DevHint({ cmd }: { cmd: string }) {
  if (!import.meta.env.DEV) return null;
  return <> (<code className="font-mono">pnpm {cmd}</code>)</>;
}
