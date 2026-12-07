// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝


import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button, Icon, toast } from "@nexis/design";
import { dither, loadImage, paint, toneGrid } from "@/art/dither";
import { backend } from "@/lib/backend";
import { ORNAMENTS, ornamentSrc, type OrnamentName } from "@/art/ornaments";
import { paginateSheet, type OrnamentPlacement, type SheetBlock, type SheetPaper, type SheetPart, type SheetTemplate } from "./studySheet";
import "./studySheet.css";

type Sheet = {
  blocks: SheetBlock[];
  title: string;
  reference: string;
  source: string;
  paper: SheetPaper;
  template: SheetTemplate;
  ornament: "vine" | "fleuron";
  placement: OrnamentPlacement;
  symbol: "cross" | "crucifix";
};
type Artwork = { ornament: string; symbol: string };

async function createInk(name: OrnamentName, width: number, height: number) {
  const source = await loadImage(ornamentSrc(name, false));
  const drawing = ORNAMENTS[name];
  const ratio = Math.min(width / drawing.w, height / drawing.h);
  const w = Math.round(drawing.w * ratio);
  const h = Math.round(drawing.h * ratio);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not draw the sheet artwork.");
  const pixels = dither(toneGrid(source, w, h, 50, 50, false), w, h);
  paint(context, context.createImageData(w, h), pixels, w, h, [0, 0, 0], false);
  return canvas.toDataURL();
}

function Block({ block }: { block: SheetBlock }) {
  if (block.kind === "omission") return <p className="study-sheet-omission" aria-label={block.label ?? "Verses omitted"}>{block.label ?? "…"}</p>;
  if (block.kind === "writing") return (
    <section className="study-sheet-writing">
      <h3>{block.heading ?? block.label}</h3>
      {block.heading && <p>{block.label}</p>}
      {Array.from({ length: block.lines }, (_, line) => <div key={line} aria-hidden="true" />)}
    </section>
  );
  return (
    <div className={`study-sheet-${block.kind}`}>
      {block.label && <h3 data-sheet-label>{block.label}</h3>}
      <p>
        {block.number && <sup data-sheet-number>{block.number}</sup>}
        <span data-sheet-text>{block.text}</span>
      </p>
    </div>
  );
}

function Paper({ sheet, art, index, total, children }: { sheet: Sheet; art?: Artwork; index: number; total: number; children?: ReactNode }) {
  const ornament = <div className="study-paper-ornament">{art && <img src={art.ornament} alt="" />}</div>;
  return (
    <article data-ornament-placement={sheet.placement} className={`study-paper study-paper-${sheet.paper} study-paper-${sheet.template}`}>
      {index === 0 ? (
        <header className="study-paper-heading">
          {sheet.placement === "top" && ornament}
          <div className="study-paper-symbol">{art && <img src={art.symbol} alt="" />}</div>
          <h2>{sheet.title}</h2>
          <p>{[sheet.reference, sheet.source].filter(Boolean).join(" · ")}</p>
        </header>
      ) : (
        <header className="study-paper-continuation">{[sheet.reference || sheet.title, sheet.source].join(" · ")}</header>
      )}
      <div className="study-paper-body">
        <div className="study-paper-flow">{children}</div>
      </div>
      {sheet.placement === "bottom" && ornament}
      <footer aria-label={`Page ${index + 1} of ${total}`}>
        {sheet.template === "plate" ? `${index + 1} / ${total}` : `Page ${index + 1} of ${total}`}
      </footer>
    </article>
  );
}

function measurePages(root: HTMLElement, blocks: SheetBlock[]) {
  const [first, later, sample] = root.querySelectorAll<HTMLElement>(".study-paper-body");
  const flow = sample.querySelector<HTMLElement>(".study-paper-flow")!;
  const originals = [...flow.children] as HTMLElement[];
  const height = (element: HTMLElement) => Math.ceil(element.getBoundingClientRect().height);
  const heights = originals.map(height);
  return paginateSheet(blocks, first.clientHeight - 2, later.clientHeight - 2, ({ index, block }) => {
    if (blocks[index] === block) return heights[index];
    if (block.kind !== "note" && block.kind !== "verse") return heights[index];
    const clone = originals[index].cloneNode(true) as HTMLElement;
    clone.querySelector<HTMLElement>("[data-sheet-text]")!.textContent = block.text;
    if (!block.label) clone.querySelector("[data-sheet-label]")?.remove();
    if (!block.number) clone.querySelector("[data-sheet-number]")?.remove();
    flow.append(clone);
    const measured = height(clone);
    clone.remove();
    return measured;
  });
}

function Pages({ sheet, art, pages }: { sheet: Sheet; art: Artwork; pages: SheetPart[][] }) {
  return pages.map((parts, index) => (
    <Paper key={index} sheet={sheet} art={art} index={index} total={pages.length}>
      {parts.map(({ index: key, block }) => <Block key={key} block={block} />)}
    </Paper>
  ));
}

export function StudySheetPreview({ blocks, title, reference, source, paper, template, ornament, placement, symbol }: Sheet) {
  const sheet = useMemo(() => ({ blocks, title, reference, source, paper, template, ornament, placement, symbol }), [blocks, title, reference, source, paper, template, ornament, placement, symbol]);
  const [result, setResult] = useState<{ sheet: Sheet; pages: SheetPart[][] } | null>(null);
  const [art, setArt] = useState<{ ornament: Sheet["ornament"]; placement: OrnamentPlacement; symbol: Sheet["symbol"]; image: Artwork } | null>(null);
  const [layoutError, setLayoutError] = useState("");
  const [artError, setArtError] = useState("");
  const [printing, setPrinting] = useState(false);
  const printLock = useRef(false);
  const measure = useRef<HTMLDivElement>(null);
  const printed = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const printPages = result?.sheet === sheet ? result.pages : null;
  const artwork = art?.ornament === ornament && art.placement === placement && art.symbol === symbol ? art.image : null;

  useEffect(() => {
    let cancelled = false;
    setArtError("");
    const below = placement === "bottom";
    const ornamentWidth = ornament === "vine" ? (below ? 376 : 144) : (below ? 72 : 38);
    Promise.all([
      createInk(ornament, ornamentWidth, below ? 48 : 18),
      createInk(symbol, 56, 66),
    ]).then(([ornamentImage, symbolImage]) => {
      if (!cancelled) setArt({ ornament, placement, symbol, image: { ornament: ornamentImage, symbol: symbolImage } });
    }).catch(() => { if (!cancelled) setArtError("The sheet artwork could not be loaded. Try another ornament or symbol."); });
    return () => { cancelled = true; };
  }, [ornament, placement, symbol]);

  useLayoutEffect(() => {
    let cancelled = false;
    setLayoutError("");
    async function paginate() {
      try {
        await Promise.all([
          document.fonts.load('400 16px "EB Garamond Variable"'),
          document.fonts.load('600 16px "EB Garamond Variable"'),
        ]);
        await document.fonts.ready;
        if (!cancelled && measure.current) setResult({ sheet, pages: measurePages(measure.current, sheet.blocks) });
      } catch {
        if (!cancelled) setLayoutError("The pages could not be laid out. Try a shorter question or another paper size.");
      }
    }
    void paginate();
    return () => { cancelled = true; };
  }, [sheet]);

  useLayoutEffect(() => {
    const view = viewport.current;
    if (!view) return;
    const resize = ({ width }: DOMRectReadOnly) => setScale(Math.max(0.2, Math.min(1, (width - 36) / (paper === "letter" ? 816 : 794))));
    const observer = new ResizeObserver(([entry]) => resize(entry.contentRect));
    observer.observe(view);
    return () => observer.disconnect();
  }, [paper]);

  const print = useCallback(async () => {
    if (!printPages || !artwork || !printed.current || printLock.current) return;
    const area = printed.current;
    printLock.current = true;
    setPrinting(true);
    try {
      await document.fonts.ready;
      await Promise.all([...area.querySelectorAll("img")].map((img) => img.decode()));
      if (printed.current === area) await backend.printStudySheet(paper);
    } catch {
      toast.error("Could not open the print dialog. Your sheet is still here.");
    } finally {
      setPrinting(false);
      printLock.current = false;
    }
  }, [printPages, artwork, paper]);

  useEffect(() => {
    window.addEventListener("biblelm:print-study-sheet", print);
    return () => window.removeEventListener("biblelm:print-study-sheet", print);
  }, [print]);

  return (
    <section aria-label="Print preview" className="study-sheet-preview min-h-0 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <span role="status" className="text-sm text-muted-foreground">{(layoutError || artError) || (printPages && artwork ? `${printPages.length} ${printPages.length === 1 ? "page" : "pages"}` : "Preparing preview…")}</span>
        <Button size="sm" disabled={!printPages || !artwork || printing} onClick={print}>
          <Icon name="document" />Print or save as PDF
        </Button>
      </div>
      <div className="study-sheet-viewport" ref={viewport} tabIndex={0}>
        {printPages && artwork && <div className="study-sheet-preview-pages" style={{ zoom: scale }}><Pages sheet={sheet} art={artwork} pages={printPages} /></div>}
      </div>
      <div className="study-sheet-measure" ref={measure} aria-hidden="true">
        <Paper sheet={sheet} index={0} total={1} />
        <Paper sheet={sheet} index={1} total={2} />
        <Paper sheet={sheet} index={1} total={2}>{blocks.map((block, index) => <Block key={index} block={block} />)}</Paper>
      </div>
      {printPages && artwork && createPortal(
        <div className="study-sheet-print" ref={printed}>
          <style media="print">{`@page { size: ${paper === "letter" ? "letter" : "A4"}; margin: 0; }`}</style>
          <Pages sheet={sheet} art={artwork} pages={printPages} />
        </div>, document.body,
      )}
    </section>
  );
}
