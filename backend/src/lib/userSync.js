import { clerkClient } from "@clerk/express";
import User from "../models/User.js";
import { upsertStreamUser } from "./stream.js";

const inflightUserSync = new Map();

function extractClerkProfile(clerkId, clerkUser) {
  const emailAddresses = Array.isArray(clerkUser?.emailAddresses)
    ? clerkUser.emailAddresses
    : [];
  const primaryEmailObj =
    emailAddresses.find((entry) => entry.id === clerkUser?.primaryEmailAddressId) ||
    emailAddresses[0];

  const rawEmail =
    typeof primaryEmailObj?.emailAddress === "string"
      ? primaryEmailObj.emailAddress.trim()
      : "";
  const isEmailVerified = primaryEmailObj?.verification?.status === "verified";
  const email = rawEmail || `${clerkId}@clerk.local`;

  const fullName = `${clerkUser?.firstName || ""} ${clerkUser?.lastName || ""}`.trim();
  const username =
    typeof clerkUser?.username === "string" ? clerkUser.username.trim() : "";
  const name = fullName || username || email.split("@")[0] || "User";
  const profileImage =
    typeof clerkUser?.imageUrl === "string" ? clerkUser.imageUrl : "";

  return { email, rawEmail, isEmailVerified, name, profileImage };
}

/**
 * Ensures a MongoDB User document exists for the given Clerk user ID.
 * Coalesces concurrent misses per clerkId and performs atomic upsert / verified-email relinking.
 */
export async function ensureDbUser(clerkId) {
  if (!clerkId || typeof clerkId !== "string") {
    throw new Error("clerkId is required for ensureDbUser");
  }

  const existing = await User.findOne({ clerkId });
  if (existing) {
    return existing;
  }

  if (inflightUserSync.has(clerkId)) {
    return inflightUserSync.get(clerkId);
  }

  const syncPromise = (async () => {
    try {
      const recheck = await User.findOne({ clerkId });
      if (recheck) {
        return recheck;
      }

      const clerkUser = await clerkClient.users.getUser(clerkId);
      const { email, rawEmail, isEmailVerified, name, profileImage } =
        extractClerkProfile(clerkId, clerkUser);

      try {
        return await User.findOneAndUpdate(
          { clerkId },
          {
            $setOnInsert: {
              clerkId,
              email,
              name,
              profileImage,
            },
          },
          { upsert: true, new: true }
        );
      } catch (error) {
        if (error?.code !== 11000) {
          throw error;
        }

        const byClerkId = await User.findOne({ clerkId });
        if (byClerkId) {
          return byClerkId;
        }

        const isEmailConflict = Boolean(
          error?.keyPattern?.email ||
            error?.keyValue?.email ||
            /email/i.test(error?.message || "")
        );

        if (isEmailConflict) {
          if (isEmailVerified && rawEmail) {
            const relinked = await User.findOneAndUpdate(
              { email: rawEmail },
              { $set: { clerkId, name, profileImage } },
              { new: true }
            );
            if (relinked) {
              return relinked;
            }
          }

          const conflictErr = new Error(
            "Email is already associated with another unverified account"
          );
          conflictErr.status = 409;
          throw conflictErr;
        }

        throw error;
      }
    } finally {
      inflightUserSync.delete(clerkId);
    }
  })();

  inflightUserSync.set(clerkId, syncPromise);
  return syncPromise;
}

/**
 * Ensures the given DB user exists in Stream before Video/Chat operations.
 */
export async function ensureStreamUser(user) {
  if (!user?.clerkId) {
    throw new Error("User clerkId is required for Stream provisioning");
  }

  await upsertStreamUser({
    id: user.clerkId.toString(),
    name: user.name?.trim() || "User",
    image: user.profileImage || undefined,
  });
}
