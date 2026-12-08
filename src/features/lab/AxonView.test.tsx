// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { lab, type LabLens } from "@/lib/backend";
import { AxonView } from "./AxonView";

// Radix Select scrolls the chosen option into view; jsdom has no scrolling.
Element.prototype.scrollIntoView ??= () => {};

describe("Axon showcase", () => {
  it("traces the same phrase against the selected checkpoint and the comparison checkpoint", async () => {
    const trace = (guess: string): LabLens => ({
      chars: ["I", "n"], heads: 1, layers: 1,
      attention: [[[[1, 0], [0.25, 0.75]]]],
      lens: [[[[guess, 1]], [[guess, 1]]]],
      loss: [null, 0.2],
    });
    const inspect = vi.spyOn(lab, "inspect")
      .mockResolvedValueOnce(trace("a"))
      .mockResolvedValueOnce(trace("b"));
    const progress = vi.spyOn(lab, "progress").mockResolvedValue({ run: "example", status: "Completed", loss: [2, 1] });
    try {
      render(<AxonView
        run={{ id: "example", engine: "axon", architecture: { d_model: 8, context_len: 8, n_heads: 1, n_layers: 1 }, epochs: [1, 2] }}
        runRef={{ selectedRun: "example", checkpoint: "best" }}
        available
        onTrain={() => {}}
        onImport={() => {}}
      />);
      fireEvent.change(screen.getByLabelText("Phrase to trace"), { target: { value: "In" } });
      // The themed picker (Choice) opens from the keyboard and takes Enter on an option.
      fireEvent.keyDown(screen.getByRole("combobox", { name: "Compare with" }), { key: "ArrowDown" });
      fireEvent.keyDown(await screen.findByRole("option", { name: "Epoch 1" }), { key: "Enter" });
      fireEvent.click(screen.getByRole("button", { name: "Trace phrase" }));
      await screen.findByText("Epoch 1 predictions");
      expect(inspect.mock.calls).toEqual([
        [{ selectedRun: "example", checkpoint: "best" }, "In"],
        [{ selectedRun: "example", checkpoint: "epoch-1" }, "In"],
      ]);
      expect(screen.getByRole("button", { name: "Character 2: n" }).getAttribute("aria-pressed")).toBe("true");
      fireEvent.click(screen.getByRole("button", { name: "Character 1: I" }));
      await waitFor(() => expect(screen.getByRole("button", { name: "Character 1: I" }).getAttribute("aria-pressed")).toBe("true"));
    } finally {
      inspect.mockRestore();
      progress.mockRestore();
    }
  });
});
