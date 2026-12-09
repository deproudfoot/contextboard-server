import assert from "node:assert/strict";
import path from "node:path";
import { safeUploadPath, sqliteFilePath } from "../api/src/localFiles.js";
import { detectDesktopPlatform, threadCaptureSteps } from "../web/src/captureInstructions.js";
import { npmInvocation } from "./windows-npm.mjs";
import { isSupportedWindowsRelease } from "./windows-version.mjs";

const win = path.win32;
const root = "C:\\Users\\Ada\\AppData\\Local\\Contextboard\\uploads";

assert.equal(safeUploadPath(root, "..\\secret.txt", win), null);
assert.equal(safeUploadPath(root, "../secret.txt", win), null);
assert.equal(safeUploadPath(root, "user/../../secret.txt", win), null);
assert.equal(safeUploadPath(root, "user\\..\\..\\secret.txt", win), null);
assert.equal(safeUploadPath(root, "CON", win), null);
assert.equal(safeUploadPath(root, "user/aux.txt", win), null);
assert.equal(safeUploadPath(root, "C:/secret.txt", win), null);
assert.equal(
  safeUploadPath(root, "user/photo.png", win),
  "C:\\Users\\Ada\\AppData\\Local\\Contextboard\\uploads\\user\\photo.png"
);
assert.equal(
  safeUploadPath(root, "user/comment.txt", win),
  "C:\\Users\\Ada\\AppData\\Local\\Contextboard\\uploads\\user\\comment.txt"
);

assert.equal(
  sqliteFilePath("file:C:/Users/Ada/AppData/Local/Contextboard/contextboard.db", win),
  "C:\\Users\\Ada\\AppData\\Local\\Contextboard\\contextboard.db"
);
assert.equal(
  sqliteFilePath("file:///C:/Users/Ada/AppData/Local/Contextboard/contextboard.db", win),
  "C:\\Users\\Ada\\AppData\\Local\\Contextboard\\contextboard.db"
);
assert.equal(
  sqliteFilePath("file:C:/Users/Ada%20Lovelace/AppData/Local/Contextboard/contextboard.db", win),
  "C:\\Users\\Ada Lovelace\\AppData\\Local\\Contextboard\\contextboard.db"
);
assert.equal(
  sqliteFilePath("file:/tmp/contextboard/contextboard.db", path.posix),
  "/tmp/contextboard/contextboard.db"
);

const windowsNav = {
  userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0",
  platform: "Win32",
  userAgentData: { platform: "Windows" }
};
const macNav = {
  userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15",
  platform: "MacIntel"
};
const linuxNav = {
  userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
  platform: "Linux x86_64"
};

assert.equal(detectDesktopPlatform(windowsNav), "windows");
assert.equal(detectDesktopPlatform(macNav), "mac");
assert.equal(detectDesktopPlatform(linuxNav), "linux");

const windowsSteps = threadCaptureSteps("windows").join("\n");
assert.match(windowsSteps, /Ctrl\+Shift\+B/);
assert.match(windowsSteps, /Microsoft Edge or Chrome/);
assert.match(windowsSteps, /F12/);
assert.doesNotMatch(windowsSteps, /On your Mac/);
assert.doesNotMatch(windowsSteps, /Command-Shift-B/);

const macSteps = threadCaptureSteps("mac").join("\n");
assert.match(macSteps, /Command-Shift-B/);
assert.match(macSteps, /On your Mac/);

const linuxSteps = threadCaptureSteps("linux").join("\n");
assert.match(linuxSteps, /Ctrl\+Shift\+B/);
assert.doesNotMatch(linuxSteps, /On your Mac/);

assert.equal(isSupportedWindowsRelease("6.1.7601"), false);
assert.equal(isSupportedWindowsRelease("6.3.9600"), false);
assert.equal(isSupportedWindowsRelease("10.0.10240"), true);
assert.equal(isSupportedWindowsRelease("10.0.19045"), true);
assert.equal(isSupportedWindowsRelease("10.0.22631"), true);
assert.equal(isSupportedWindowsRelease("10.0.10239"), false);

const npmCli = "C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js";
const nodeExe = "C:\\Program Files\\nodejs\\node.exe";
const direct = npmInvocation(["install"], {
  platform: "win32",
  execPath: nodeExe,
  pathApi: win,
  existsSync: (candidate) => candidate === npmCli
});
assert.equal(direct.shell, false);
assert.equal(direct.command, nodeExe);
assert.deepEqual(direct.args, [npmCli, "install"]);
assert.equal(direct.command.endsWith(".cmd"), false);

const throughShell = npmInvocation(["run", "build"], {
  platform: "win32",
  execPath: nodeExe,
  pathApi: win,
  existsSync: () => false
});
assert.equal(throughShell.shell, true);
assert.equal(throughShell.command, "npm.cmd");
assert.deepEqual(throughShell.args, ["run", "build"]);

console.log("windows local checks passed");
