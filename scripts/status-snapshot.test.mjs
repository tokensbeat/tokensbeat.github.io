// @vitest-environment node
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import { writeStatusSnapshot } from "./status-snapshot.mjs";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("the snapshot names the commit the site was built from, and none where nobody says it", async () => {
  const dist = await mkdtemp(path.join(tmpdir(), "status-"));
  vi.stubGlobal("fetch", async () => new Response("{}"));
  try {
    /** @param {string | undefined} commit */
    const written = async (commit) => {
      vi.stubEnv("GITHUB_SHA", commit);
      await writeStatusSnapshot(dist);
      return JSON.parse(await readFile(path.join(dist, "status.json"), "utf8"));
    };
    expect(await written("a".repeat(40))).toMatchObject({ version: 1, commit: "a".repeat(40), probes: { api: { ok: true }, aha: { ok: true } } });
    expect(await written(undefined)).not.toHaveProperty("commit");
  } finally {
    await rm(dist, { recursive: true, force: true });
  }
});
