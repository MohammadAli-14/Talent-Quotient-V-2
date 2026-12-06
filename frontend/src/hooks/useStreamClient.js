import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
  disconnectChatClient,
  disconnectStreamClient,
  initializeChatClient,
  initializeStreamClient,
} from "../lib/stream";
import { sessionApi } from "../api/sessions";

function useStreamClient(session, loadingSession, isHost, isParticipant) {
  const [streamClient, setStreamClient] = useState(null);
  const [call, setCall] = useState(null);
  const [chatClient, setChatClient] = useState(null);
  const [channel, setChannel] = useState(null);
  const [isInitializingCall, setIsInitializingCall] = useState(true);

  const sessionId = session?._id;
  const callId = session?.callId;
  const sessionStatus = session?.status;

  useEffect(() => {
    let cancelled = false;
    let videoCall = null;

    if (loadingSession) {
      setIsInitializingCall(true);
      return () => {
        cancelled = true;
      };
    }

    if (!callId || (!isHost && !isParticipant) || sessionStatus === "completed") {
      setIsInitializingCall(false);
      return () => {
        cancelled = true;
      };
    }

    const initCall = async () => {
      setIsInitializingCall(true);

      try {
        const { token, userId, userName, userImage } = await sessionApi.getStreamToken();
        if (cancelled) return;

        const streamUser = {
          id: userId,
          name: userName,
          image: userImage,
        };

        const client = await initializeStreamClient(streamUser, token);
        if (cancelled) return;
        setStreamClient(client);

        videoCall = client.call("default", callId);
        await videoCall.join({ create: true });
        if (cancelled) return;
        setCall(videoCall);

        const apiKey = import.meta.env.VITE_STREAM_API_KEY;
        const chatClientInstance = await initializeChatClient(apiKey, streamUser, token);
        if (cancelled) return;
        setChatClient(chatClientInstance);

        const chatChannel = chatClientInstance.channel("messaging", callId);
        await chatChannel.watch();
        if (cancelled) return;
        setChannel(chatChannel);
      } catch (error) {
        if (!cancelled) {
          toast.error("Failed to join video call");
          console.error("Error init call", error);
        }
      } finally {
        if (!cancelled) {
          setIsInitializingCall(false);
        }
      }
    };

    initCall();

    return () => {
      cancelled = true;
      setStreamClient(null);
      setCall(null);
      setChatClient(null);
      setChannel(null);
      disconnectChatClient();
      disconnectStreamClient(videoCall);
    };
  }, [sessionId, callId, sessionStatus, loadingSession, isHost, isParticipant]);

  return {
    streamClient,
    call,
    chatClient,
    channel,
    isInitializingCall,
  };
}

export default useStreamClient;
