import fs from "node:fs";
import path from "node:path";

export function npmInvocation(npmArgs, options = {}) {
  const platform = options.platform ?? process.platform;
  const execPath = options.execPath ?? process.execPath;
  const pathApi = options.pathApi ?? path;
  const existsSync = options.existsSync ?? fs.existsSync;
  if (platform !== "win32") {
    return { command: "npm", args: npmArgs, shell: false };
  }
  const npmCli = pathApi.join(pathApi.dirname(execPath), "node_modules", "npm", "bin", "npm-cli.js");
  if (existsSync(npmCli)) {
    return { command: execPath, args: [npmCli, ...npmArgs], shell: false };
  }
  return { command: "npm.cmd", args: npmArgs, shell: true };
}
