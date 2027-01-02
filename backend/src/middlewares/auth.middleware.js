import { firebaseAuth } from "../config/firebase.config.js";
import  prisma  from "../config/db.config.js";
import { HttpError } from "../utils/http-error.js";

const authenticate = (required) => async (req, res, next) => {
  const header = req.headers.authorization;

  // public routes may be visited without a token
  if (!header && !required) return next();
  if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Missing token");

  let token;
  try {
    token = await firebaseAuth.verifyIdToken(header.slice(7));
  } catch {
    throw new HttpError(401, "Invalid or expired token");
  }

  if (!token.email) throw new HttpError(403, "An email address is required");

  // find the user, or create them on first login
  const where = { firebaseUid: token.uid };
  try {
    res.locals.user = await prisma.user.upsert({
      where,
      update: {},
      create: {
        firebaseUid: token.uid,
        email: token.email,
        fullName: token.name,
        photoUrl: token.picture,
      },
    });
  } catch (error) {
    if (error.code !== "P2002") throw error;
    // a parallel request created this user first
    const user = await prisma.user.findUnique({ where });
    if (!user) throw error;
    res.locals.user = user;
  }

  next();
};

export const requireAuth = authenticate(true);
export const optionalAuth = authenticate(false);