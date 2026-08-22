import { expect, test } from "bun:test";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pkg from "../package.json" with { type: "json" };
import { VERSION } from "./version.ts";

test("package is a scoped publishable CLI", () => {
  expect(pkg.name).toBe("@ramarivera/fractalglow");
  expect(pkg.private ?? false).toBe(false);
  expect(pkg.bin.fractalglow).toBe("bin/fractalglow");
  expect(pkg.engines?.bun).toContain("1.3");
  expect(pkg.files).toContain("bin");
  expect(pkg.files).toContain("src");
  expect(pkg.files).toContain("styles");
  expect(VERSION).toBe(pkg.version);
});

test("launcher prints version when bun is on PATH", async () => {
  const proc = Bun.spawn(["bin/fractalglow", "-V"], {
    cwd: join(import.meta.dir, ".."),
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, code] = await Promise.all([new Response(proc.stdout).text(), proc.exited]);
  expect(code).toBe(0);
  expect(stdout.trim()).toBe(`fractalglow ${pkg.version}`);
});

test("launcher errors when bun is missing", async () => {
  const empty = await mkdtemp(join(tmpdir(), "fractalglow-nobun-"));
  const proc = Bun.spawn(["/bin/sh", "bin/fractalglow", "-V"], {
    cwd: join(import.meta.dir, ".."),
    stdout: "pipe",
    stderr: "pipe",
    env: { HOME: empty, PATH: empty },
  });
  const [stderr, code] = await Promise.all([new Response(proc.stderr).text(), proc.exited]);
  expect(code).toBe(1);
  expect(stderr.toLowerCase()).toContain("bun");
});

test("publish workflow is GitHub OIDC trusted publishing", async () => {
  const yml = await Bun.file(join(import.meta.dir, "../.github/workflows/publish.yml")).text();
  expect(yml).toContain("id-token: write");
  expect(yml).toContain("npm publish --provenance");
  expect(yml).not.toContain("NPM_TOKEN");
});

test("pack includes launcher and style, omits tests and openspec", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-pack-"));
  const proc = Bun.spawn(["bun", "pm", "pack", "--dry-run", "--destination", dir], {
    cwd: join(import.meta.dir, ".."),
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  expect(code).toBe(0);
  const listing = `${stdout}\n${stderr}`;
  expect(listing).toContain("bin/fractalglow");
  expect(listing).toContain("src/main.ts");
  expect(listing).toContain("styles/fractalglow.json");
  expect(listing).not.toContain("src/cli.test.ts");
  expect(listing).not.toContain("openspec/");
});
