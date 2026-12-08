// The frame every Lab tab shares: one centred column (so a maximised window
// does not stretch a form across 2,000 pixels) and a quiet section head in
// the reading face instead of a toolbar of small caps.

import { cn } from "@nexis/design";

/** The Lab's column: the same width as the hero's title row above it. */
/** The Lab's column: 72rem, or what a room sets in --lab-col (the working rooms run wider). */
export const LAB_COLUMN = "mx-auto w-full max-w-[var(--lab-col,72rem)] px-(--gutter)";

export function LabSection({
  id,
  title,
  lede,
  actions,
  className,
  children,
}: {
  /** An anchor a palette command can scroll to. */
  id?: string;
  title: string;
  lede: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div id={id} className={cn(LAB_COLUMN, "scroll-mt-6 pt-8 pb-12", className)}>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="max-w-2xl">
          <h2 className="font-garamond text-[1.75rem] leading-tight text-foreground">{title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{lede}</p>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
