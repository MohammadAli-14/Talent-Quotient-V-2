import crypto from "node:crypto";
import mongoose from "mongoose";
import {
  chatClient,
  isStreamNotFoundError,
  streamClient,
} from "../lib/stream.js";
import { ensureStreamUser } from "../lib/userSync.js";
import Session from "../models/Session.js";

const VALID_DIFFICULTIES = new Set(["easy", "medium", "hard"]);

export async function createSession(req, res) {
  const { problem, difficulty } = req.body ?? {};
  const userId = req.user._id;
  const clerkId = req.user.clerkId;

  if (typeof problem !== "string" || !problem.trim()) {
    return res.status(400).json({ message: "Problem and difficulty are required" });
  }

  if (typeof difficulty !== "string") {
    return res
      .status(400)
      .json({ message: "Difficulty must be easy, medium, or hard" });
  }

  const normalizedDifficulty = difficulty.trim().toLowerCase();
  if (!VALID_DIFFICULTIES.has(normalizedDifficulty)) {
    return res
      .status(400)
      .json({ message: "Difficulty must be easy, medium, or hard" });
  }

  const callId = `session_${crypto.randomUUID()}`;
  const session = new Session({
    problem: problem.trim(),
    difficulty: normalizedDifficulty,
    host: userId,
    callId,
  });

  let videoCreated = false;
  let chatCreated = false;

  try {
    await ensureStreamUser(req.user);

    await streamClient.video.call("default", callId).getOrCreate({
      data: {
        created_by_id: clerkId,
        custom: {
          problem: session.problem,
          difficulty: session.difficulty,
          sessionId: session._id.toString(),
        },
      },
    });
    videoCreated = true;

    const channel = chatClient.channel("messaging", callId, {
      name: `${session.problem} Session`,
      created_by_id: clerkId,
      members: [clerkId],
    });
    await channel.create();
    chatCreated = true;

    await session.save();
    return res.status(201).json({ session });
  } catch (error) {
    if (chatCreated) {
      await chatClient.channel("messaging", callId).delete().catch(() => {});
    }
    if (videoCreated) {
      await streamClient.video
        .call("default", callId)
        .delete({ hard: true })
        .catch(() => {});
    }

    const isStreamStage = !videoCreated || !chatCreated;
    console.error("Error in createSession controller:", {
      stage: !videoCreated
        ? "stream_user_or_video"
        : !chatCreated
          ? "stream_chat"
          : "db_save",
      clerkId,
      sessionId: session._id.toString(),
      callId,
      message: error?.message,
    });

    return res.status(isStreamStage ? 502 : 500).json({
      message: isStreamStage
        ? "Failed to provision session media room"
        : "Internal Server Error",
    });
  }
}

export async function getActiveSessions(_, res) {
  try {
    const sessions = await Session.find({ status: "active" })
      .populate("host", "name profileImage email clerkId")
      .populate("participant", "name profileImage email clerkId")
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({ sessions });
  } catch (error) {
    console.error("Error in getActiveSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getMyRecentSessions(req, res) {
  try {
    const userId = req.user._id;

    // get sessions where user is either host or participant
    const sessions = await Session.find({
      status: "completed",
      $or: [{ host: userId }, { participant: userId }],
    })
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({ sessions });
  } catch (error) {
    console.error("Error in getMyRecentSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getSessionById(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid session ID" });
    }

    const session = await Session.findById(id)
      .populate("host", "name email profileImage clerkId")
      .populate("participant", "name email profileImage clerkId");

    if (!session) return res.status(404).json({ message: "Session not found" });

    res.status(200).json({ session });
  } catch (error) {
    console.error("Error in getSessionById controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

function resolveJoinConflict(existing, userId) {
  if (!existing) {
    return { status: 404, body: { message: "Session not found" } };
  }
  if (existing.status !== "active") {
    return {
      status: 400,
      body: { message: "Cannot join a completed session" },
    };
  }
  if (existing.host.toString() === userId.toString()) {
    return {
      status: 400,
      body: { message: "Host cannot join their own session as participant" },
    };
  }
  if (existing.participant?.toString() === userId.toString()) {
    return { status: 200, body: { session: existing } };
  }
  return { status: 409, body: { message: "Session is full" } };
}

export async function joinSession(req, res) {
  const { id } = req.params;
  const userId = req.user._id;
  const clerkId = req.user.clerkId;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid session ID" });
  }

  let claimedAtomically = false;

  try {
    await ensureStreamUser(req.user);

    const existing = await Session.findById(id);
    if (!existing || existing.status !== "active" || existing.host.toString() === userId.toString()) {
      const outcome = resolveJoinConflict(existing, userId);
      return res.status(outcome.status).json(outcome.body);
    }

    let session;
    if (existing.participant?.toString() === userId.toString()) {
      session = existing;
    } else if (existing.participant) {
      return res.status(409).json({ message: "Session is full" });
    } else {
      session = await Session.findOneAndUpdate(
        {
          _id: id,
          status: "active",
          host: { $ne: userId },
          participant: null,
        },
        { $set: { participant: userId } },
        { new: true }
      );

      if (!session) {
        const latest = await Session.findById(id);
        const outcome = resolveJoinConflict(latest, userId);
        if (outcome.status !== 200) {
          return res.status(outcome.status).json(outcome.body);
        }
        session = outcome.body.session;
      } else {
        claimedAtomically = true;
      }
    }

    const channel = chatClient.channel("messaging", session.callId);
    await channel.addMembers([clerkId]);

    return res.status(200).json({ session });
  } catch (error) {
    if (claimedAtomically) {
      await Session.updateOne(
        { _id: id, participant: userId },
        { $set: { participant: null } }
      ).catch(() => {});
    }

    console.error("Error in joinSession controller:", {
      sessionId: id,
      clerkId,
      message: error?.message,
    });
    return res.status(502).json({
      message: "Failed to join session chat room",
    });
  }
}

export async function endSession(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid session ID" });
    }

    const session = await Session.findById(id);

    if (!session) return res.status(404).json({ message: "Session not found" });

    // check if user is the host
    if (session.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Only the host can end the session" });
    }

    // check if session is already completed
    if (session.status === "completed") {
      return res.status(400).json({ message: "Session is already completed" });
    }

    // delete stream video call (tolerate 404/not-found)
    if (session.callId) {
      try {
        const call = streamClient.video.call("default", session.callId);
        await call.delete({ hard: true });
      } catch (error) {
        if (!isStreamNotFoundError(error)) {
          throw error;
        }
      }

      // delete stream chat channel (tolerate 404/not-found)
      try {
        const channel = chatClient.channel("messaging", session.callId);
        await channel.delete();
      } catch (error) {
        if (!isStreamNotFoundError(error)) {
          throw error;
        }
      }
    }

    session.status = "completed";
    await session.save();

    res.status(200).json({ session, message: "Session ended successfully" });
  } catch (error) {
    console.error("Error in endSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}
