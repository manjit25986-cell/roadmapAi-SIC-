import { ZodError } from "zod";

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) return res.status(400).json({ message: "Invalid input", issues: err.issues });
  // Prisma: unique index hit, or the row vanished between check and write
  if (err.code === "P2002") return res.status(409).json({ message: "Already exists" });
  if (err.code === "P2025" || err.code === "P2003") return res.status(404).json({ message: "Not found" });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? "Something went wrong" : err.message });
}
