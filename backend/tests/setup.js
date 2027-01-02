import { vi } from "vitest";
import { TEST_DB } from "./db-url.js";

process.env.VERCEL = "1"; // export the app without listening
process.env.DATABASE_URL = TEST_DB;
process.env.GROQ_API_KEY = "test-key";
process.env.FIREBASE_PROJECT_ID = "test-project";
process.env.AI_DAILY_LIMIT = "3";

// local PostgreSQL instead of the Neon driver
vi.mock("../src/config/db.config.js", async () => {
  const { PrismaPg } = await import("@prisma/adapter-pg");
  const { default: pkg } = await import("@prisma/client");
  return { default: new pkg.PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) }) };
});

// token "uid:<name>" is a signed-in user, anything else is rejected
vi.mock("../src/config/firebase.config.js", () => ({
  firebaseAuth: {
    verifyIdToken: async (token) => {
      if (token === "uid:noemail") return { uid: "noemail" };
      if (!token.startsWith("uid:")) throw new Error("bad token");
      const [, uid, email] = token.split(":");
      return { uid, email: email || `${uid}@test.local`, name: uid };
    },
  },
}));
