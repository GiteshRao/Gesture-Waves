import { spawn, spawnSync, ChildProcess, SpawnOptions } from "child_process";
import fs from "fs";
import path from "path";

/**
 * Resolves and spawns the Python interpreter used by the gesture / voice
 * controllers.
 *
 * The scripts in this repo need Python 3.10 with mediapipe installed (see
 * requirements.txt). Hardcoding `py -3.10` breaks on machines without the py
 * launcher, so the interpreter is probed at runtime instead: an explicit
 * PYTHON_BIN wins, then the portable interpreter shipped in .tools/Python310,
 * then the py launcher, then whatever `python` is on PATH.
 */
export interface PythonRuntime {
  command: string;
  prefixArgs: string[];
  label: string;
}

let cachedRuntime: PythonRuntime | null = null;

function fromProjectRoot(...segments: string[]): string {
  return path.join(process.cwd(), ...segments);
}

function isAvailable(runtime: PythonRuntime): boolean {
  const result = spawnSync(runtime.command, [...runtime.prefixArgs, "--version"], {
    encoding: "utf8",
    timeout: 20000,
    windowsHide: true,
  });
  return !result.error && result.status === 0;
}

function candidates(): PythonRuntime[] {
  const found: PythonRuntime[] = [];

  if (process.env.PYTHON_BIN) {
    found.push({ command: process.env.PYTHON_BIN, prefixArgs: [], label: "PYTHON_BIN" });
  }

  // Portable install created for this repo, documented in requirements.txt
  const bundled = [
    fromProjectRoot(".tools", "Python310", "python.exe"),
    fromProjectRoot(".tools", "Python310", "bin", "python3"),
  ];
  for (const executable of bundled) {
    if (fs.existsSync(executable)) {
      found.push({ command: executable, prefixArgs: [], label: "bundled Python 3.10" });
    }
  }

  if (process.platform === "win32") {
    found.push({ command: "py", prefixArgs: ["-3.10"], label: "py -3.10" });
  }

  found.push({
    command: process.platform === "win32" ? "python" : "python3",
    prefixArgs: [],
    label: "python on PATH",
  });

  return found;
}

export function resolvePythonRuntime(): PythonRuntime {
  if (cachedRuntime) return cachedRuntime;

  const tried: string[] = [];
  for (const runtime of candidates()) {
    tried.push([runtime.command, ...runtime.prefixArgs].join(" "));
    if (isAvailable(runtime)) {
      cachedRuntime = runtime;
      return runtime;
    }
  }

  throw new Error(
    `No working Python interpreter found. Tried: ${tried.join(", ")}. ` +
      "Install Python 3.10, run the requirements install, or set PYTHON_BIN.",
  );
}

/** Spawns Python, resolving once the process has actually started. */
export function spawnPython(args: string[], options: SpawnOptions = {}): Promise<ChildProcess> {
  return new Promise((resolve, reject) => {
    let runtime: PythonRuntime;
    try {
      runtime = resolvePythonRuntime();
    } catch (error) {
      reject(error);
      return;
    }

    const child = spawn(runtime.command, [...runtime.prefixArgs, ...args], {
      cwd: process.cwd(),
      windowsHide: true,
      ...options,
    });

    const onSpawn = () => {
      child.removeListener("error", onError);
      resolve(child);
    };
    const onError = (error: Error) => {
      child.removeListener("spawn", onSpawn);
      reject(error);
    };

    child.once("spawn", onSpawn);
    child.once("error", onError);
  });
}

/** Spawns one of the project's scripts by file name, e.g. "mouse.py". */
export function spawnPythonScript(
  scriptName: string,
  args: string[] = [],
  options: SpawnOptions = {},
): Promise<ChildProcess> {
  const scriptPath = path.isAbsolute(scriptName) ? scriptName : fromProjectRoot(scriptName);
  if (!fs.existsSync(scriptPath)) {
    return Promise.reject(new Error(`Python script not found: ${scriptPath}`));
  }
  return spawnPython([scriptPath, ...args], options);
}
