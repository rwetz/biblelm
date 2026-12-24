// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { act, cleanup, render, screen } from "@testing-library/react";
import { Suspense, useState } from "react";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("@/art/Art", () => ({ CrossLoader: () => null }));
import { lazyPage } from "./lazyPage";

afterEach(cleanup);

let mounts = 0;
function View() {
  useState(() => mounts++);
  return <p>the page</p>;
}

it("draws a page already fetched at once, with no fallback", async () => {
  const page = lazyPage(async () => ({ View }), (m) => m.View);
  await page.preload();
  render(<Suspense fallback={<p>loading</p>}>{page()}</Suspense>);
  expect(screen.queryByText("loading")).toBeNull();
  expect(screen.getByText("the page")).toBeTruthy();
});

it("shows the fallback while a page is fetched, and keeps it mounted afterwards", async () => {
  let land!: (m: { View: typeof View }) => void;
  const page = lazyPage(() => new Promise<{ View: typeof View }>((r) => (land = r)), (m) => m.View);
  const ui = () => <Suspense fallback={<p>loading</p>}>{page()}</Suspense>;
  const { rerender } = render(ui());
  expect(screen.getByText("loading")).toBeTruthy();
  await act(async () => land({ View }));
  await screen.findByText("the page");
  const before = mounts;
  rerender(ui());
  expect(mounts).toBe(before);
});
