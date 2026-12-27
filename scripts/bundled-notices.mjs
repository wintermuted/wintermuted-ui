import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";

/** Collect notices from the actual bundle graph, including transitive vendors. */
export function emitBundledNotices(context, destination) {
  const packages = new Map();
  for (const id of context.getModuleIds()) {
    if (!id.includes("node_modules") || id.startsWith("\0")) continue;
    let directory = dirname(id.split("?")[0]);
    while (directory !== dirname(directory)) {
      const path = join(directory, "package.json");
      if (existsSync(path)) {
        const metadata = JSON.parse(readFileSync(path, "utf8"));
        if (metadata.name) {
          packages.set(directory, metadata);
          break;
        }
      }
      directory = dirname(directory);
    }
  }
  const notices = [];
  for (const [directory, metadata] of [...packages].sort(([a], [b]) => a.localeCompare(b))) {
    notices.push(
      `${metadata.name}@${metadata.version}\nLicense: ${metadata.license ?? "see upstream notices"}`,
    );
    for (const filename of readdirSync(directory).filter((name) =>
      /^(license|licence|notice|copying)(\.|$)/i.test(name),
    )) {
      const text = readFileSync(join(directory, filename), "utf8");
      notices.push(`${filename}\n${text}`);
      context.emitFile({
        type: "asset",
        fileName: `${destination}/${metadata.name.replaceAll("/", "-")}-${filename}.txt`,
        source: text,
      });
    }
  }
  if (!notices.length) throw new Error("No bundled vendor license evidence");
  context.emitFile({
    type: "asset",
    fileName: `${destination}/NOTICES.txt`,
    source: notices.join("\n\n"),
  });
}
