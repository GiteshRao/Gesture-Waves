import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, it, expect, vi } from "vitest";
const source = (name: string) => readFileSync("extension/" + name, "utf8");
const hosts = JSON.parse(source("manifest.json")).content_scripts[1].matches;

describe("Poki extension with simulated Chrome APIs", () => {
  for (const [index, game] of ["subway-surfers", "temple-run-2"].entries()) {
    it(
      "routes four arrows to the focused " + game + " canvas and releases them",
      async () => {
        const events: any[] = [];
        const canvas = {
          clientWidth: 500,
          clientHeight: 400,
          dispatchEvent: (e: any) => events.push(e),
        };
        let focused = true;
        const listeners: Function[] = [];
        const store: Record<string, unknown> = {};
        const create = vi.fn(async () => ({ id: 9 }));
        const chrome = {
          runtime: {
            onMessage: { addListener: (fn: Function) => listeners.push(fn) },
          },
          storage: {
            session: {
              set: (o: object) => Object.assign(store, o),
              get: () => store,
              remove: (k: string) => delete store[k],
            },
          },
          tabs: {
            onRemoved: { addListener: vi.fn() },
            create,
            get: () => ({ active: true }),
            sendMessage: (id: number, msg: unknown) => {
              expect(id).toBe(9);
              return new Promise((resolve) => listeners[0](msg, {}, resolve));
            },
          },
        };
        runInNewContext(source("player.js"), {
          chrome,
          location: {
            hostname: new URL(hosts[index]).hostname,
            ancestorOrigins: ["https://games.poki.com", "https://poki.com"],
          },
          document: {
            hasFocus: () => focused,
            querySelectorAll: () => [canvas],
          },
          window: { addEventListener: vi.fn() },
          top: {},
          KeyboardEvent: class {
            constructor(
              public type: string,
              opts: object,
            ) {
              Object.assign(this, opts);
            }
          },
          setTimeout,
          clearTimeout,
        });
        runInNewContext(source("worker.js"), { chrome, URL });
        const send = (
          cmd: string,
          url = "https://gesture-waves-preview.onrender.com/gaming-mode",
        ) =>
          new Promise((resolve) =>
            listeners[1](cmd, { tab: { id: 1 }, frameId: 0, url }, resolve),
          );
        await send(game, "https://example.org/");
        expect(create).not.toHaveBeenCalled();
        await send(game);
        expect(create).toHaveBeenCalledWith({
          url: "https://poki.com/en/g/" + game,
        });
        focused = false;
        await send("up");
        expect(events).toHaveLength(0);
        focused = true;
        for (const direction of ["left", "up", "right", "down"])
          await send(direction);
        await new Promise((resolve) => setTimeout(resolve, 90));
        for (const type of ["keydown", "keyup"])
          expect(
            events.filter((e) => e.type === type).map((e) => e.keyCode),
          ).toEqual([37, 38, 39, 40]);
        await send("stop");
        await send("right");
        expect(events).toHaveLength(8);
      },
    );
  }
});
