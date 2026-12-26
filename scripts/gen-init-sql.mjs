// Generates src/db/init-sql.ts from drizzle/*.sql so first-boot schema
// creation works in serverless runtimes where the drizzle/ directory is
// not traced into the function output. Runs via the `prebuild` npm hook.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "drizzle");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

const statements = [];
for (const file of files) {
  const text = readFileSync(path.join(dir, file), "utf8");
  for (const part of text.split("--> statement-breakpoint")) {
    const statement = part.trim();
    if (statement) statements.push(statement);
  }
}

const out = `// AUTO-GENERATED from drizzle/*.sql by scripts/gen-init-sql.mjs — do not edit by hand.
// Embedded so first-boot schema creation works in serverless runtimes
// where the drizzle/ directory is not traced into the function output.
export const INIT_STATEMENTS: string[] = ${JSON.stringify(statements, null, 2)};
`;

writeFileSync(path.join(root, "src/db/init-sql.ts"), out);
console.log(`gen-init-sql: ${statements.length} statements from ${files.length} file(s)`);
