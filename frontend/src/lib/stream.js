import { StreamVideoClient } from "@stream-io/video-react-sdk";
import { StreamChat } from "stream-chat";

const envApiKey = import.meta.env.VITE_STREAM_API_KEY;

let videoClient = null;
let chatClient = null;
let videoQueue = Promise.resolve();
let chatQueue = Promise.resolve();

const enqueueVideo = (fn) => {
  const next = videoQueue.then(fn, fn);
  videoQueue = next.catch(() => {});
  return next;
};

const enqueueChat = (fn) => {
  const next = chatQueue.then(fn, fn);
  chatQueue = next.catch(() => {});
  return next;
};

export const initializeStreamClient = (user, token) =>
  enqueueVideo(async () => {
    // if client exists with same user instead of creating again return it
    if (videoClient && videoClient?.user?.id === user?.id) return videoClient;

    if (videoClient) {
      try {
        await videoClient.disconnectUser();
      } catch (error) {
        console.error("Error disconnecting previous Stream video client:", error);
      } finally {
        videoClient = null;
      }
    }

    if (!envApiKey) throw new Error("Stream API key is not provided.");

    videoClient = new StreamVideoClient({
      apiKey: envApiKey,
      user,
      token,
    });

    return videoClient;
  });

export const disconnectStreamClient = (callToLeave = null) =>
  enqueueVideo(async () => {
    if (callToLeave) {
      try {
        await callToLeave.leave();
      } catch (error) {
        console.error("Error leaving Stream call:", error);
      }
    }

    if (!videoClient) return;

    try {
      await videoClient.disconnectUser();
    } catch (error) {
      console.error("Error disconnecting Stream video client:", error);
    } finally {
      videoClient = null;
    }
  });

export const initializeChatClient = (apiKey, user, token) =>
  enqueueChat(async () => {
    const resolvedApiKey = apiKey || envApiKey;
    if (!resolvedApiKey) throw new Error("Stream API key is not provided.");

    const instance = StreamChat.getInstance(resolvedApiKey);

    if (instance.userID === user?.id) {
      chatClient = instance;
      return chatClient;
    }

    if (instance.userID) {
      try {
        await instance.disconnectUser();
      } catch (error) {
        console.error("Error disconnecting previous Stream chat client:", error);
      }
    }

    await instance.connectUser(user, token);
    chatClient = instance;
    return chatClient;
  });

export const disconnectChatClient = () =>
  enqueueChat(async () => {
    if (!chatClient) return;

    try {
      if (chatClient.userID) {
        await chatClient.disconnectUser();
      }
    } catch (error) {
      console.error("Error disconnecting Stream chat client:", error);
    } finally {
      chatClient = null;
    }
  });
