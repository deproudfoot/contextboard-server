export function detectDesktopPlatform(nav = globalThis.navigator) {
  const ua = nav?.userAgent || "";
  const platform = nav?.platform || "";
  const uaPlatform = nav?.userAgentData?.platform || "";
  const blob = `${ua} ${platform} ${uaPlatform}`;
  if (/Windows/i.test(blob)) return "windows";
  if (/iPhone|iPad|iPod/i.test(blob)) return "other";
  if (/Mac/i.test(blob)) return "mac";
  if (/Android/i.test(blob)) return "other";
  if (/Linux|X11|CrOS/i.test(blob)) return "linux";
  return "other";
}

const COPY_STEP = "Click Copy bookmark address.";
const PASTE_STEP =
  "Open the Facebook post, expand the comments, then click Capture thread on the bar. Paste the capture here.";

export function threadCaptureSteps(platform) {
  if (platform === "windows") {
    return [
      COPY_STEP,
      "In Microsoft Edge or Chrome, press Ctrl+Shift+B to show the favorites bar.",
      "Right-click that bar and choose Add page. In Edge this can say Add favorite.",
      "Name it Capture thread. Paste into the URL field, then save. Paste into that field, not the address bar.",
      "Open the Facebook post, expand the comments, then click Capture thread on the favorites bar. Paste the capture here. If the bookmark does nothing, use Copy console command, press F12, choose Console, paste, and press Enter."
    ];
  }
  if (platform === "mac") {
    return [
      COPY_STEP,
      "On your Mac, press Command-Shift-B to show the bookmarks bar under the address field.",
      "Control-click that bar, or two-finger click it, and choose Add Page.",
      "Name it Capture thread. Paste into the address field. Click Save.",
      PASTE_STEP
    ];
  }
  return [
    COPY_STEP,
    "Press Ctrl+Shift+B to show the bookmarks bar.",
    "Right-click that bar and choose Add page.",
    "Name it Capture thread. Paste into the URL field. Click Save.",
    PASTE_STEP
  ];
}

export function bookmarkBarName(platform) {
  return platform === "windows" ? "favorites bar" : "bookmarks bar";
}
