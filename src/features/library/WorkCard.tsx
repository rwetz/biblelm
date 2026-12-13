// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A work on the Library's shelves, on the kit's catalogue card (ProductCard,
// from Vitrine). Where a shop shows a product's picture, a work shows its
// page: a running head with its date, a taste of the text in Garamond
// (shipped in the catalogue, so it reads before installing) and where that
// is from. Under it the byline, the title, and size and licence where a shop
// prints a price. A badge says it is installed, or how far installing has
// gone; the one corner button installs it, or opens its details.
//
// The card opens an installed work in the reader, and shows the details of
// one not yet installed (WorkDetails): what it is, every source, and
// Install, Open and Remove.

import { Button, CardBadge, cn, Icon, PriceTag, ProductCard, PropertyList, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@nexis/design";
import { centuryLabel, centuryOf, paraKind, size, TRADITIONS, wordCount, workByline, type Work } from "@/lib/works";
import { useWorks } from "@/store/works";

/** The preview's paragraphs, set as the reader sets them. */
function Taste({ p, className }: { p: NonNullable<Work["preview"]>; className?: string }) {
  return (
    <div className={className}>
      {p.head && <p className="mb-1.5 italic text-muted-foreground">{p.head}</p>}
      {p.paras.map((para, i) => {
        const { kind, text } = paraKind(para);
        return (
          <p key={i} className={cn("mb-1.5", kind === "question" ? "font-medium" : "text-foreground/85")}>
            {text}
          </p>
        );
      })}
    </div>
  );
}

/** The card's face: a page of the work, its date as the running head. */
function Face({ w }: { w: Work }) {
  return (
    <div className="flex size-full flex-col bg-card px-5 pb-9 pt-4 text-card-foreground">
      <p className="text-center text-[0.625rem] uppercase tracking-[0.18em] text-muted-foreground">{w.written ?? w.year}</p>
      <div aria-hidden className="mx-auto mt-2 h-px w-10 bg-border" />
      {w.preview ? (
        <>
          <div className="relative mt-3 min-h-0 flex-1 overflow-hidden">
            <Taste p={w.preview} className="font-garamond text-[0.875rem] leading-snug" />
            {/* The text runs on, as a page does, into the card's edge. */}
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-card to-transparent" />
          </div>
          <p className="mt-1 truncate text-right font-garamond text-xs italic text-muted-foreground">From {w.preview.from}</p>
        </>
      ) : (
        <p className="mt-6 font-garamond text-[0.9375rem] leading-snug text-foreground/85">{w.gist}</p>
      )}
    </div>
  );
}

export function WorkCard({ w, onOpen, onDetails, className }: { w: Work; onOpen: (w: Work) => void; onDetails: (w: Work) => void; className?: string }) {
  const installed = useWorks((s) => s.installed.includes(w.id));
  const frac = useWorks((s) => s.busy[w.id]);
  const install = useWorks((s) => s.install);
  const busy = frac !== undefined;
  return (
    <ProductCard
      data-work={w.id}
      className={className}
      aspect={0.78}
      tilt
      media={<Face w={w} />}
      eyebrow={<span title={workByline(w)}>{workByline(w)}</span>}
      title={<span className="font-garamond text-lg leading-tight">{w.title}</span>}
      price={<PriceTag price={size(w.bytes)} prefix={w.parts.length > 1 ? `${w.parts.length} parts,` : undefined} />}
      aside={<span className="truncate text-caption text-muted-foreground">{w.licence}</span>}
      badges={
        installed ? (
          <CardBadge className="flex items-center gap-1">
            <Icon name="check" size="xs" /> Installed
          </CardBadge>
        ) : busy ? (
          <CardBadge className="tabular-nums">Installing {Math.round(frac * 100)}%</CardBadge>
        ) : null
      }
      action={
        installed ? (
          <Button size="icon-sm" variant="secondary" className="rounded-full shadow-sm" aria-label={`About ${w.title}`} onClick={() => onDetails(w)}>
            <Icon name="info" />
          </Button>
        ) : (
          <Button size="icon-sm" variant="brand" className="rounded-full shadow-sm" disabled={busy} aria-label={`Install ${w.title}, ${size(w.bytes)}`} onClick={() => void install(w)}>
            <Icon name="download" />
          </Button>
        )
      }
      aria-label={installed ? `Read ${w.title}` : `About ${w.title}`}
      onClick={() => (installed ? onOpen(w) : onDetails(w))}
    />
  );
}

/** One work's details in a side sheet: what it is, its edition and sources, and Install, or Open and Remove. */
export function WorkDetails({ w, onClose, onOpen }: { w: Work | null; onClose: () => void; onOpen: (w: Work) => void }) {
  const installed = useWorks((s) => (w ? s.installed.includes(w.id) : false));
  const frac = useWorks((s) => (w ? s.busy[w.id] : undefined));
  const failed = useWorks((s) => (w && s.failed?.id === w.id ? s.failed.message : null));
  const install = useWorks((s) => s.install);
  const remove = useWorks((s) => s.remove);
  const busy = frac !== undefined;
  return (
    <Sheet open={!!w} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        {w && (
          <>
            <SheetHeader>
              <p className="text-caption uppercase tracking-[0.14em] text-muted-foreground">{TRADITIONS.find((t) => t.id === w.tradition)?.label}</p>
              <SheetTitle className="font-garamond text-2xl font-normal leading-tight">{w.title}</SheetTitle>
              {w.sub && <SheetDescription className="font-garamond text-[0.9375rem] italic">{w.sub}</SheetDescription>}
            </SheetHeader>
            <div className="space-y-5 px-4 pb-8">
              <p className="font-garamond text-[0.9375rem] leading-snug">{w.gist}</p>
              {w.preview && (
                <figure className="border-l-2 border-border pl-4">
                  <Taste p={w.preview} className="font-garamond text-[0.9375rem] leading-snug" />
                  <figcaption className="text-caption text-muted-foreground">From {w.preview.from}</figcaption>
                </figure>
              )}
              <PropertyList
                items={[
                  { label: "Written", value: w.written ?? w.year },
                  ...(w.author ? [{ label: "By", value: w.author }] : []),
                  ...(w.translator ? [{ label: "Translated by", value: w.translator }] : []),
                  { label: "Edition", value: w.year },
                  { label: "Century", value: centuryLabel(centuryOf(w)) },
                  { label: "Size", value: `${size(w.bytes)}, ${wordCount(w.words)}${w.parts.length > 1 ? `, ${w.parts.length} parts` : ""}` },
                  { label: "Licence", value: w.licence },
                ]}
              />
              {w.excerpt && <p className="font-garamond text-sm italic leading-snug text-muted-foreground">{w.excerpt}</p>}
              {w.note && <p className="text-xs text-muted-foreground">{w.note}</p>}
              <div>
                <p className="text-caption uppercase tracking-[0.14em] text-muted-foreground">Sources</p>
                <ul className="mt-1 space-y-1 text-sm">
                  {w.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                {installed ? (
                  <>
                    <Button onClick={() => onOpen(w)}>
                      <Icon name="library" /> Open
                    </Button>
                    <Button variant="ghost" onClick={() => remove(w.id)}>
                      <Icon name="delete" /> Remove
                    </Button>
                  </>
                ) : (
                  <Button variant="brand" disabled={busy} onClick={() => void install(w)}>
                    <Icon name="download" /> {busy ? `Installing ${Math.round((frac ?? 0) * 100)}%` : `Install, ${size(w.bytes)}`}
                  </Button>
                )}
              </div>
              {failed && (
                <p role="alert" className="text-caption text-destructive">
                  Could not install: {failed}. Run pnpm data:works, then try again.
                </p>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
