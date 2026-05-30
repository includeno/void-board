import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const distDir = join(root, "dist");
const assetsDir = join(distDir, "assets");
const publicDir = join(root, "public");

export async function buildWeb() {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(assetsDir, { recursive: true });

  const result = await Bun.build({
    entrypoints: [join(root, "src/main.tsx")],
    outdir: assetsDir,
    target: "browser",
    format: "esm",
    minify: false,
    sourcemap: "external",
    naming: "[name].[ext]",
  });

  if (!result.success) {
    for (const log of result.logs) console.error(log);
    throw new Error("Web build failed.");
  }

  const index = await readFile(join(root, "index.html"), "utf8");
  await writeFile(
    join(distDir, "index.html"),
    index
      .replace("/src/index.css", "/assets/index.css")
      .replace("/src/main.tsx", "/assets/main.js")
  );
  await cp(join(root, "src/index.css"), join(assetsDir, "index.css"));
  await mkdir(publicDir, { recursive: true });
  for (const entry of await readdir(publicDir)) {
    if (entry === ".gitkeep") continue;
    await cp(join(publicDir, entry), join(distDir, entry), { recursive: true, force: true });
  }

  console.log("Built dist/");
}

if (import.meta.main) {
  await buildWeb();
}
