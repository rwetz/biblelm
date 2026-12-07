// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

use objc2::sel;
use objc2_app_kit::{NSPaperOrientation, NSPrintInfo, NSWindow};
use objc2_foundation::{NSCopying, NSObjectProtocol, NSSize};
use objc2_web_kit::WKWebView;
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Paper {
    Letter,
    A4,
}

#[tauri::command]
pub async fn print_study_sheet(window: tauri::WebviewWindow, paper: Paper) -> Result<(), String> {
    // WKWebView's native dialog uses AppKit's paper size ahead of CSS @page.
    let size = match paper {
        Paper::Letter => NSSize::new(612.0, 792.0),
        Paper::A4 => NSSize::new(210.0 * 72.0 / 25.4, 297.0 * 72.0 / 25.4),
    };
    let (answer, result) = tokio::sync::oneshot::channel();
    window
        .with_webview(move |platform| {
            let view = platform.inner().cast::<WKWebView>();
            let host = platform.ns_window().cast::<NSWindow>();
            if view.is_null() || host.is_null() {
                let _ = answer.send(Err("The print window is no longer available.".into()));
                return;
            }
            // SAFETY: Tauri runs the closure on the main thread and supplies
            // live Cocoa handles for this webview and its window.
            let (view, host) = unsafe { (&*view, &*host) };
            if !view.respondsToSelector(sel!(printOperationWithPrintInfo:)) {
                let _ = answer.send(Err("Printing requires macOS 11 or later.".into()));
                return;
            }
            let info = NSPrintInfo::sharedPrintInfo().copy();
            info.setOrientation(NSPaperOrientation::Portrait);
            info.setPaperSize(size);
            info.setLeftMargin(0.0);
            info.setRightMargin(0.0);
            info.setTopMargin(0.0);
            info.setBottomMargin(0.0);
            info.setScalingFactor(1.0);
            info.setHorizontallyCentered(false);
            info.setVerticallyCentered(false);
            // SAFETY: The selector is available on this webview. The modal
            // sheet needs no delegate or context pointer.
            unsafe {
                let operation = view.printOperationWithPrintInfo(&info);
                operation.setCanSpawnSeparateThread(true);
                operation.runOperationModalForWindow_delegate_didRunSelector_contextInfo(
                    host,
                    None,
                    None,
                    std::ptr::null_mut(),
                );
            }
            let _ = answer.send(Ok(()));
        })
        .map_err(|error| error.to_string())?;
    result.await.map_err(|error| error.to_string())?
}
