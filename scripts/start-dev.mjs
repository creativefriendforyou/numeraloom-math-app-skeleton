import { spawnSync, spawn } from "node:child_process";

const PORT = process.env.PORT || "51009";
const HOSTNAME = process.env.HOSTNAME || "0.0.0.0";
const projectDir = process.cwd();

function findMatchingNextDevPid() {
  const result = spawnSync("bash", ["-lc", `lsof -ti tcp:${PORT} -sTCP:LISTEN || true`], {
    cwd: projectDir,
    encoding: "utf8",
  });

  const pids = result.stdout
    .split(/\s+/)
    .map((value) => value.trim())
    .filter(Boolean);

  for (const pid of pids) {
    const cmd = spawnSync("ps", ["-p", pid, "-o", "command="], {
      cwd: projectDir,
      encoding: "utf8",
    }).stdout.trim();

    if (cmd.includes("next dev") && cmd.includes(projectDir)) {
      return pid;
    }
  }

  return null;
}

const stalePid = findMatchingNextDevPid();
if (stalePid) {
  console.log(`Stopping existing next dev on port ${PORT} (pid ${stalePid})`);
  spawnSync("kill", [stalePid], { cwd: projectDir, stdio: "inherit" });
}

const child = spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "dev", "--hostname", HOSTNAME, "--port", PORT], {
  cwd: projectDir,
  stdio: "inherit",
  env: {
    ...process.env,
    PORT,
    HOSTNAME,
  },
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
