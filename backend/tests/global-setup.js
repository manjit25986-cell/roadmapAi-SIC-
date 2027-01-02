import { readdirSync, readFileSync, statSync } from "node:fs";
import pg from "pg";
import { TEST_DB } from "./db-url.js";

// rebuild the schema from the real migrations, which also tests them on an empty database
export default async function () {
  const client = new pg.Client({ connectionString: TEST_DB });
  await client.connect();
  await client.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  for (const dir of readdirSync("prisma/migrations").sort()) {
    const path = `prisma/migrations/${dir}`;
    if (statSync(path).isDirectory()) await client.query(readFileSync(`${path}/migration.sql`, "utf8"));
  }
  await client.end();
}
