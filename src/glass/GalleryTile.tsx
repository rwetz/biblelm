// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Gallery's paintings and its paging (docs/GLASS-PLAN.md, step 4), in two
// versions for comparison (src/compare).
//
// A, GalleryCard and GalleryDots: the kit's glass card, the painting filling
// it, title and artist on its glass foot, the passage as a badge at the top
// and a glass button to look at it whole; the pages as dots.
//
// B, GalleryPlain and GalleryPager: the painting bare to its edges, with a
// clear glass band across its foot only on hover or focus, so the picture is
// all there is until you reach for it; the pages as a small toolbar that
// says where you are in words.

import { cn, GlassBadge, GlassButton, GlassCard, GlassPageControl, GlassToolbar, GlassToolbarButton, LiquidGlass } from "@nexis/design";

export interface TileProps {
  src?: string;
  /** In place of src: a picture drawn some other way (an engraving). */
  media?: React.ReactNode;
  title: string;
  byline: string;
  passage?: string;
  /** Where the light falls, percent: the focus of the crop. */
  focus?: [number, number];
  onLook: () => void;
  className?: string;
}

const Picture = ({ src, focus = [50, 40] }: Pick<TileProps, "src" | "focus">) => (
  <img src={src} alt="" loading="lazy" className="size-full object-cover" style={{ objectPosition: `${focus[0]}% ${focus[1]}%` }} />
);

export function GalleryCard({ src, media, title, byline, passage, focus, onLook, className }: TileProps) {
  return (
    <GlassCard
      className={cn("h-72", className)}
      media={media ?? <Picture src={src!} focus={focus} />}
      title={<span className="line-clamp-2 whitespace-normal font-garamond text-lg leading-tight" title={title}>{title}</span>}
      subtitle={<span className="font-garamond italic">{byline}</span>}
      action={<GlassButton size="sm" icon="expand" aria-label={`Look at ${title}`} onClick={onLook} />}
    >
      {/* The whole picture opens it too, for the pointer; the button on the glass is the one you tab to. */}
      <button type="button" tabIndex={-1} aria-hidden onClick={onLook} className="absolute inset-0 -z-[5] cursor-pointer" />
      {passage && <GlassBadge className="absolute left-3 top-3">{passage}</GlassBadge>}
    </GlassCard>
  );
}

export function GalleryPlain({ src, title, byline, passage, focus, onLook, className }: TileProps) {
  return (
    <button type="button" onClick={onLook} aria-label={`Look at ${title}`} className={cn("group relative h-72 overflow-hidden rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}>
      <Picture src={src!} focus={focus} />
      <LiquidGlass
        variant="clear"
        className="absolute inset-x-2 bottom-2 translate-y-2 rounded-xl px-3 py-2 opacity-0 transition-[opacity,translate] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
      >
        <p className="font-garamond text-lg leading-tight">{title}</p>
        <p className="font-garamond text-sm italic text-foreground/75">
          {byline}
          {passage && <> · {passage}</>}
        </p>
      </LiquidGlass>
    </button>
  );
}

export interface PagingProps {
  page: number;
  pages: number;
  onPage: (p: number) => void;
}

export function GalleryDots({ page, pages, onPage }: PagingProps) {
  return <GlassPageControl count={pages} value={page} onValueChange={onPage} label="Gallery pages" />;
}

export function GalleryPager({ page, pages, onPage }: PagingProps) {
  return (
    <GlassToolbar aria-label="Gallery pages">
      <GlassToolbarButton icon="chevron-left" aria-label="Previous page" disabled={page === 0} onClick={() => onPage(page - 1)} />
      <span className="px-2 text-ui tabular-nums">
        Page {page + 1} of {pages}
      </span>
      <GlassToolbarButton icon="chevron-right" aria-label="Next page" disabled={page === pages - 1} onClick={() => onPage(page + 1)} />
    </GlassToolbar>
  );
}
