// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Your own picture behind the window glass (Settings, Glass). Read in the
// webview as an image only (decoded by the browser, never run), drawn down to
// at most 1920 px on its long side as a JPEG, and kept in this browser's
// storage apart from the preferences, so it never leaves the machine.

const KEY = "biblelm:glass-image";
const LONG = 1920;

export function loadGlassImage(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function clearGlassImage() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: nothing kept to clear.
  }
}

/** Saves a picture file as the backdrop. Rejects if it is not a picture or will not fit. */
export async function saveGlassImage(file: File): Promise<void> {
  if (!file.type.startsWith("image/")) throw new Error("That file is not a picture.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, LONG / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const url = canvas.toDataURL("image/jpeg", 0.85);
  try {
    localStorage.setItem(KEY, url);
  } catch {
    throw new Error("That picture is too large to keep. Try a smaller one.");
  }
}
