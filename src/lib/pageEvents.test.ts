// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { describe, expect, it, vi } from "vitest";
import { onPageRequest, sendToPage } from "./pageEvents";

describe("page requests", () => {
  it("reaches a page that mounts after the request was sent", () => {
    sendToPage("test:late", "trails");
    const handle = vi.fn();
    const stop = onPageRequest("test:late", handle);
    expect(handle).toHaveBeenCalledWith("trails");
    stop();
  });

  it("is taken once", () => {
    sendToPage("test:once", 1);
    const first = vi.fn(), second = vi.fn();
    onPageRequest("test:once", first)();
    onPageRequest("test:once", second)();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it("reaches a page already listening, and is not replayed later", () => {
    const handle = vi.fn();
    const stop = onPageRequest("test:live", handle);
    sendToPage("test:live", "inside");
    expect(handle).toHaveBeenCalledWith("inside");
    stop();
    const later = vi.fn();
    onPageRequest("test:live", later)();
    expect(later).not.toHaveBeenCalled();
  });
});
