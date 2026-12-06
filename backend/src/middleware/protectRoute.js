import { getAuth } from "@clerk/express";
import { ensureDbUser } from "../lib/userSync.js";

export const protectRoute = async (req, res, next) => {
  try {
    const { userId: clerkId } = getAuth(req);

    if (!clerkId) {
      return res
        .status(401)
        .json({ message: "Unauthorized - invalid or missing token" });
    }

    const user = await ensureDbUser(clerkId);
    req.user = user;

    return next();
  } catch (error) {
    const statusCode = Number.isInteger(error?.status) ? error.status : 500;
    console.error("Error in protectRoute middleware:", {
      statusCode,
      message: error?.message,
    });
    return res.status(statusCode).json({
      message: statusCode === 409 ? error.message : "Internal Server Error",
    });
  }
};