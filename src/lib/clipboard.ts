"use client";

// navigator.clipboard is unavailable on insecure origins and can reject when the
// document is not focused; document.execCommand("copy") is the legacy fallback
// and returns false when it is blocked. Both failure modes have to reach the
// caller, otherwise the UI reports "kopyalandı" when nothing was copied.
export async function copyTextToClipboard(value: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // fall through to the legacy path
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  try {
    textarea.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}
