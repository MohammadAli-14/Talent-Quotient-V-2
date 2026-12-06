import { chatClient } from "../lib/stream.js";
import { ensureStreamUser } from "../lib/userSync.js";

export async function getStreamToken(req, res) {
  try {
    await ensureStreamUser(req.user);

    // use clerkId for Stream (not mongodb _id)=> it should match the id we have in the stream dashboard
    const token = chatClient.createToken(req.user.clerkId);

    res.status(200).json({
      token,
      userId: req.user.clerkId,
      userName: req.user.name,
      userImage: req.user.profileImage || undefined,
    });
  } catch (error) {
    console.error("Error in getStreamToken controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}
