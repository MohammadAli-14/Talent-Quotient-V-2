import { StreamChat } from "stream-chat";
import { StreamClient } from "@stream-io/node-sdk";
import { ENV } from "./env.js";

const apiKey = ENV.STREAM_API_KEY;
const apiSecret = ENV.STREAM_API_SECRET;

if (!apiKey || !apiSecret) {
  console.error("STREAM_API_KEY or STREAM_API_SECRET is missing");
  throw new Error("Stream credentials missing");
}

const STREAM_TIMEOUT_MS = 15000;

export const chatClient = StreamChat.getInstance(apiKey, apiSecret, {
  timeout: STREAM_TIMEOUT_MS,
});
export const streamClient = new StreamClient(apiKey, apiSecret, {
  timeout: STREAM_TIMEOUT_MS,
});

/**
 * Returns true when a Stream Video or Chat API error indicates the resource does not exist.
 */
export function isStreamNotFoundError(error) {
  const status = error?.status ?? error?.response?.status ?? error?.statusCode;
  const code = error?.code;
  const message = typeof error?.message === "string" ? error.message : "";
  return (
    status === 404 ||
    code === 16 ||
    /not found|does not exist|can't find/i.test(message)
  );
}

/**
 * Upserts a user in Stream Chat after validating ID and sanitizing display fields.
 * Rethrows failures so callers never proceed with an unsynced Stream user.
 */
export const upsertStreamUser = async (userData) => {
  if (!userData?.id || !String(userData.id).trim()) {
    throw new Error("Stream user id is required");
  }

  const sanitizedUser = {
    ...userData,
    id: String(userData.id).trim(),
    name:
      typeof userData.name === "string" && userData.name.trim()
        ? userData.name.trim()
        : "User",
    image:
      typeof userData.image === "string" && userData.image.trim()
        ? userData.image.trim()
        : undefined,
  };

  try {
    await chatClient.upsertUser(sanitizedUser);
  } catch (error) {
    console.error("Error upserting Stream user:", {
      userId: sanitizedUser.id,
      message: error?.message,
    });
    throw error;
  }
};

/**
 * Deletes a user from Stream Chat, ignoring 404/not-found errors.
 */
export const deleteStreamUser = async (userId) => {
  if (!userId) return;

  try {
    await chatClient.deleteUser(String(userId));
  } catch (error) {
    if (isStreamNotFoundError(error)) {
      return;
    }
    console.error("Error deleting Stream user:", {
      userId: String(userId),
      message: error?.message,
    });
    throw error;
  }
};