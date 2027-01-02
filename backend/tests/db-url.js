export const TEST_DB = process.env.TEST_DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/pathly_test";

// the tests wipe the database, so refuse anything that is not clearly a local test one
const url = new URL(TEST_DB);
if (!["localhost", "127.0.0.1"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
  throw new Error("TEST_DATABASE_URL must be a local database whose name ends in _test");
}
