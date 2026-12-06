import { Inngest } from "inngest";
import { connectDB } from "./db.js";
import User from "../models/User.js";
import { deleteStreamUser, upsertStreamUser } from "./stream.js";

export const inngest = new Inngest({ id: "talent-iq" });

function extractWebhookUserFields(data) {
  const {
    id,
    email_addresses,
    primary_email_address_id,
    first_name,
    last_name,
    username,
    image_url,
  } = data;

  const addresses = Array.isArray(email_addresses) ? email_addresses : [];
  const primaryEmail =
    addresses.find((entry) => entry.id === primary_email_address_id) ||
    addresses[0];
  const rawEmail =
    typeof primaryEmail?.email_address === "string"
      ? primaryEmail.email_address.trim()
      : "";
  const email = rawEmail || `${id}@clerk.local`;

  const fullName = `${first_name || ""} ${last_name || ""}`.trim();
  const safeUsername = typeof username === "string" ? username.trim() : "";
  const name = fullName || safeUsername || email.split("@")[0] || "User";
  const profileImage = typeof image_url === "string" ? image_url : "";

  return { clerkId: id, email, name, profileImage };
}

async function upsertUserAndStream(data) {
  await connectDB();

  const { clerkId, email, name, profileImage } = extractWebhookUserFields(data);

  const user = await User.findOneAndUpdate(
    { clerkId },
    { $set: { email, name, profileImage } },
    { upsert: true, new: true }
  );

  await upsertStreamUser({
    id: user.clerkId.toString(),
    name: user.name,
    image: user.profileImage || undefined,
  });

  return user;
}

const syncUser = inngest.createFunction(
  { id: "sync-user" },
  { event: "clerk/user.created" },
  async ({ event }) => {
    await upsertUserAndStream(event.data);
  }
);

const updateUser = inngest.createFunction(
  { id: "update-user" },
  { event: "clerk/user.updated" },
  async ({ event }) => {
    await upsertUserAndStream(event.data);
  }
);

const deleteUserFromDB = inngest.createFunction(
  { id: "delete-user-from-db" },
  { event: "clerk/user.deleted" },
  async ({ event }) => {
    await connectDB();

    const { id } = event.data;
    await User.deleteOne({ clerkId: id });

    await deleteStreamUser(id.toString());
  }
);

export const functions = [syncUser, updateUser, deleteUserFromDB];
