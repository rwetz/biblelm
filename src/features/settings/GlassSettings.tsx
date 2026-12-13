// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Settings' Glass and Effects. Glass: a small window of the chosen glass over
// a cross (hover a preset to see it before choosing), the five presets,
// Tinted's colour, what the glass is over (your own picture among them) and
// the rib and block size. Effects: place by place, glass or not, and which
// effect. The window itself is drawn by src/app/GlassRegions.tsx and styles.css.

import { useRef, useState } from "react";
import { Button, cn, type GlassChrome, Icon, Input, Segmented, Switch, TexturedGlass } from "@nexis/design";
import { effectOf, EFFECTS, GLASS_PRESETS, type GlassBehind, type GlassEffect, type GlassPlace, type GlassSize, PITCH, PLACES, TINTS, useGlass, useGlassSetups } from "@/app/glass";
import { clearGlassImage, loadGlassImage, saveGlassImage } from "@/lib/glassImage";
import { useStudy } from "@/store/study";
import { Group, Row } from "./SettingsView";

/** What the preview's glass is over: a cross, its light, and a little colour. */
function Cross() {
  return (
    <svg aria-hidden viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
      <defs>
        <radialGradient id="glass-preview-light" cx="50%" cy="42%" r="60%">
          <stop offset="0" stopColor="var(--brand)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="220" fill="var(--muted)" />
      <rect width="400" height="220" fill="url(#glass-preview-light)" />
      <g stroke="var(--foreground)" strokeOpacity="0.35" strokeWidth="2">
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return <line key={i} x1={200 + Math.cos(a) * 40} y1={92 + Math.sin(a) * 40} x2={200 + Math.cos(a) * 260} y2={92 + Math.sin(a) * 260} />;
        })}
      </g>
      <circle cx="70" cy="170" r="38" fill="var(--sidebar-primary)" fillOpacity="0.5" />
      <circle cx="340" cy="50" r="30" fill="var(--foreground)" fillOpacity="0.3" />
      <g fill="var(--foreground)">
        <rect x="186" y="14" width="28" height="196" rx="2" />
        <rect x="134" y="58" width="132" height="28" rx="2" />
      </g>
      <rect x="192" y="20" width="6" height="184" fill="var(--background)" fillOpacity="0.35" />
    </svg>
  );
}

/** How opaque a pane's fill is under each preset, in the preview. */
const FILL: Record<GlassChrome, number> = { off: 1, clear: 0.28, regular: 0.55, frosted: 0.6, tinted: 0.8 };
const BLUR: Record<GlassChrome, string | undefined> = { off: undefined, clear: "blur(2px) saturate(1.3)", regular: "blur(8px) saturate(1.5)", frosted: "blur(12px)", tinted: "blur(12px) saturate(1.3)" };

type PaneLook = { preset: GlassChrome; glass: boolean; effect: Exclude<GlassEffect, "preset">; size: GlassSize; tint: string | null };

function Pane({ preset, glass, effect, size, tint, ground, className, children }: PaneLook & { ground: "--background" | "--sidebar" | "--card"; className?: string; children?: React.ReactNode }) {
  const solid = !glass || preset === "off";
  const base = preset === "tinted" && tint ? `color-mix(in oklab, var(${ground}) 55%, ${tint})` : `var(${ground})`;
  const fill = solid ? `var(${ground})` : `color-mix(in oklab, ${base} ${FILL[preset] * 100}%, transparent)`;
  if (!solid && effect !== "none") {
    return (
      <TexturedGlass
        key={`${effect}-${size}`}
        texture={effect}
        {...(effect === "frosted" ? { frost: 10 } : { pitch: Math.round(PITCH[size][effect] * 0.6) })}
        className={cn("rounded-none shadow-none", className)}
        style={{ backgroundColor: fill }}
      >
        {children}
      </TexturedGlass>
    );
  }
  const blur = solid ? undefined : BLUR[preset];
  return (
    <div className={cn("relative", className)} style={{ backgroundColor: fill, backdropFilter: blur, WebkitBackdropFilter: blur }}>
      {children}
    </div>
  );
}

const Lines = ({ n, w = "w-3/4" }: { n: number; w?: string }) => (
  <span className="flex flex-col gap-1.5">
    {Array.from({ length: n }, (_, i) => (
      <span key={i} className={cn("h-1 rounded-full bg-foreground/45", i === 0 ? "w-1/2 bg-foreground/70" : w)} />
    ))}
  </span>
);

/** A small window over a cross: the bars, sidebar, page, a field, a button and a card, each as the settings draw it. */
export function GlassPreview({ preset, className }: { preset: GlassChrome; className?: string }) {
  const { glassPlaces, glassSize, glassTintColor } = useStudy();
  const at = (place: GlassPlace): PaneLook => ({ preset, glass: glassPlaces[place].glass, effect: effectOf(glassPlaces[place], preset), size: glassSize, tint: glassTintColor });
  return (
    <div className={cn("relative isolate h-60 overflow-hidden rounded-xl ring-1 ring-border", className)}>
      <Cross />
      <div className="absolute inset-4 flex flex-col overflow-hidden rounded-lg shadow-lg ring-1 ring-foreground/15">
        <Pane {...at("bars")} ground="--sidebar" className="flex h-6 shrink-0 items-center gap-1.5 px-2">
          <span className="size-1.5 rounded-full bg-brand" />
          <span className="h-1 w-10 rounded-full bg-foreground/50" />
        </Pane>
        <div className="flex min-h-0 flex-1">
          <Pane {...at("side")} ground="--sidebar" className="w-1/4 shrink-0 p-2.5">
            <Lines n={5} w="w-4/5" />
          </Pane>
          <Pane {...at("main")} ground="--background" className="flex flex-1 gap-3 p-4">
            <span className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="block font-blackletter text-xl leading-none text-foreground">Genesis</span>
              <Pane {...at("fields")} ground="--background" className="flex h-6 items-center rounded-full px-2 ring-1 ring-foreground/15">
                <span className="h-1 w-16 rounded-full bg-foreground/40" />
              </Pane>
              <Lines n={3} />
              <Pane {...at("buttons")} ground="--sidebar" className="mt-auto flex h-6 w-20 items-center justify-center rounded-md ring-1 ring-foreground/15">
                <span className="h-1 w-10 rounded-full bg-foreground/60" />
              </Pane>
            </span>
            <Pane {...at("cards")} ground="--card" className="w-1/3 rounded-lg p-2 ring-1 ring-foreground/15">
              <Lines n={4} w="w-4/5" />
            </Pane>
          </Pane>
        </div>
        <Pane {...at("bars")} ground="--sidebar" className="flex h-5 shrink-0 items-center justify-end px-2">
          <span className="h-1 w-14 rounded-full bg-foreground/45" />
        </Pane>
      </div>
    </div>
  );
}

function TintPicker() {
  const { glassTintColor, set } = useStudy();
  return (
    <Row id="Tint colour" description="The colour Tinted glass is coloured through.">
      <div role="group" aria-label="Tint colour" className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-pressed={!glassTintColor}
          onClick={() => set({ glassTintColor: null })}
          className={cn("h-7 rounded-full px-2.5 text-xs outline-none ring-1 focus-visible:ring-2 focus-visible:ring-ring", !glassTintColor ? "ring-2 ring-brand" : "text-muted-foreground ring-border hover:text-foreground")}
        >
          The page's own
        </button>
        {TINTS.map(({ color, name }) => (
          <button
            key={color}
            type="button"
            aria-label={name}
            title={name}
            aria-pressed={glassTintColor === color}
            onClick={() => set({ glassTintColor: color })}
            className={cn(
              "size-7 rounded-full outline-none ring-1 ring-foreground/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              glassTintColor === color && "ring-2 ring-brand ring-offset-2 ring-offset-background",
            )}
            style={{ background: color }}
          />
        ))}
        <label
          className={cn(
            "relative grid size-7 cursor-pointer place-items-center overflow-hidden rounded-full ring-1 ring-foreground/20 focus-within:ring-2 focus-within:ring-ring",
            !!glassTintColor && !TINTS.some((t) => t.color === glassTintColor) && "ring-2 ring-brand",
          )}
          title="Any colour"
        >
          <Icon name="eyedropper" size="sm" />
          <input
            type="color"
            aria-label="Any colour"
            aria-description={glassTintColor && !TINTS.some((t) => t.color === glassTintColor) ? `Chosen: ${glassTintColor}` : undefined}
            value={glassTintColor ?? "#a3311d"}
            onChange={(e) => set({ glassTintColor: e.target.value })}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
      </div>
    </Row>
  );
}

function Behind() {
  const { glassBehind, glassImageAt, set } = useStudy();
  const file = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const has = glassImageAt > 0 && !!loadGlassImage();
  const pick = async (f?: File) => {
    if (!f) return;
    setError("");
    try {
      await saveGlassImage(f);
      set({ glassBehind: "image", glassImageAt: Date.now() });
    } catch (e) {
      setError(e instanceof Error ? e.message : "That picture could not be read.");
    }
  };
  return (
    <Row id="Behind the glass" align="stretch" description="What the window is glass over: the day's painting, soft light or colour in the scheme's hues, or a picture of your own (kept on this computer).">
      <div className="flex flex-col items-start gap-2">
        <Segmented<GlassBehind>
          label="Behind the glass"
          size="sm"
          value={glassBehind}
          onChange={(b) => (b === "image" && !has ? file.current?.click() : set({ glassBehind: b }))}
          segments={[
            { id: "painting", label: "The painting" },
            { id: "bloom", label: "Light" },
            { id: "mesh", label: "Colour" },
            { id: "image", label: "Your picture" },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => file.current?.click()}>
            <Icon name="image" size="sm" /> {has ? "Choose another picture" : "Choose a picture"}
          </Button>
          {has && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                clearGlassImage();
                set({ glassImageAt: 0, ...(glassBehind === "image" && { glassBehind: "painting" as const }) });
              }}
            >
              Remove it
            </Button>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const input = e.target;
            void pick(input.files?.[0]).finally(() => (input.value = ""));
          }}
        />
      </div>
    </Row>
  );
}

/** Glass setups by name: the app's three and any you save, each applying the preset and every place at once. */
function Setups() {
  const { all, saved, apply, save, forget, same } = useGlassSetups();
  const [name, setName] = useState("");
  const taken = !!name.trim() && all.some((s) => s.name.toLowerCase() === name.trim().toLowerCase() && !saved.includes(s));
  return (
    <Row id="Glass setups" align="stretch" description="Glass and every place's effect under one name. Save the glass you have now, and return to it from here or the palette.">
      <div className="flex flex-col gap-2">
        <ul className="flex flex-wrap gap-1.5" aria-label="Glass setups">
          {all.map((s) => {
            const on = same(s);
            const mine = saved.includes(s);
            return (
              <li key={s.name} className={cn("flex items-center rounded-full ring-1", on ? "ring-2 ring-brand" : "ring-border")}>
                <button type="button" aria-pressed={on} onClick={() => apply(s)} className="h-7 rounded-full px-3 text-xs text-foreground">
                  {s.name}
                </button>
                {mine && (
                  <button type="button" aria-label={`Forget ${s.name}`} onClick={() => forget(s.name)} className="mr-1 grid size-5 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                    <Icon name="close" size="xs" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || taken) return;
            save(name.trim());
            setName("");
          }}
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name the glass you have now" aria-label="Name for this glass setup" aria-invalid={taken || undefined} className="h-8 max-w-64" maxLength={40} />
          <Button type="submit" variant="outline" size="sm" disabled={!name.trim() || taken}>
            Save
          </Button>
        </form>
        {taken && <p className="text-caption text-muted-foreground">That name is one of the app's own.</p>}
      </div>
    </Row>
  );
}

export function GlassSettings() {
  const { active, choose, places } = useGlass();
  const { glassSize, set } = useStudy();
  const [hover, setHover] = useState<GlassChrome | null>(null);
  const shown = hover ?? active;
  const preset = GLASS_PRESETS.find((p) => p.id === shown)!;
  const patterned = PLACES.some((p) => ["reeded", "block"].includes(effectOf(places[p.id], active)));
  return (
    <>
      <div data-setting="Glass" className="flex flex-col gap-3 py-4">
        <GlassPreview preset={shown} />
        <p className="min-h-5 font-garamond text-base leading-snug text-muted-foreground">
          <span className="text-foreground">{preset.label}.</span> {preset.blurb}
        </p>
        <div role="radiogroup" aria-label="Glass" className="grid grid-cols-5 gap-1.5" onMouseLeave={() => setHover(null)}>
          {GLASS_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={p.id === active}
              onClick={() => {
                choose(p.id);
                setHover(null);
              }}
              onMouseEnter={() => setHover(p.id)}
              className={cn(
                "rounded-lg px-2 py-1.5 text-sm outline-none ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                p.id === active ? "bg-secondary text-foreground ring-brand" : "text-muted-foreground ring-border hover:text-foreground",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <Setups />
      {active === "tinted" && <TintPicker />}
      {active !== "off" && <Behind />}
      {active !== "off" && patterned && (
        <Row id="Rib and block size" description="How wide the ribs of reeded glass are, and how big the blocks.">
          <Segmented<GlassSize>
            label="Rib and block size"
            size="sm"
            value={glassSize}
            onChange={(glassSize) => set({ glassSize })}
            segments={[
              { id: "fine", label: "Fine" },
              { id: "medium", label: "Medium" },
              { id: "broad", label: "Broad" },
            ]}
          />
        </Row>
      )}
    </>
  );
}

/** Settings' Effects: place by place, glass or not, and which effect it wears. */
export function EffectsSettings() {
  const { active, choose, places, place } = useGlass();
  const off = active === "off";
  return (
    <Group id="effects" title="Effects">
      {off && (
        <div className="flex items-center gap-4 py-4">
          <p className="min-w-0 flex-1 text-body text-muted-foreground">Effects show while glass is on.</p>
          <Button variant="outline" size="sm" onClick={() => choose("regular")}>
            Turn glass on
          </Button>
        </div>
      )}
      {PLACES.map((p) => (
        <Row key={p.id} id={p.label} align="stretch" description={p.description}>
          <div className={cn("flex flex-wrap items-center gap-3", off && "opacity-50")} inert={off}>
            <Switch aria-label={`${p.label}: glass`} checked={places[p.id].glass} onCheckedChange={(glass) => place(p.id, { glass })} />
            <div className={cn(!places[p.id].glass && "opacity-50")} inert={!places[p.id].glass}>
              <Segmented<GlassEffect> label={`${p.label}: effect`} size="sm" value={places[p.id].effect} onChange={(effect) => place(p.id, { effect })} segments={EFFECTS} />
            </div>
          </div>
        </Row>
      ))}
    </Group>
  );
}
