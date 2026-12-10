import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../utils/constants";
import { createSocketConnection } from "../../utils/socket";
import { formatCallDuration } from "../../utils/callDuration";
import CallPanel from "./CallPanel";
import { CallContext } from "./CallContext";

// STUN helps browsers discover a route. Configure a TURN relay for networks
// where a direct connection is blocked; do not put permanent secrets in Vite.
const DEFAULT_ICE_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];
const request = (socket, event, payload) =>
  new Promise((resolve, reject) => {
    socket.timeout(10000).emit(event, payload, (error, response) => {
      if (error)
        reject(new Error("Call signaling timed out. Please try again."));
      else if (response?.error) reject(new Error(response.error));
      else resolve(response);
    });
  });

export default function VoiceCallProvider({ children }) {
  const [call, setCall] = useState(null);
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [needsPlayback, setNeedsPlayback] = useState(false);
  const active = useRef(null);
  const peer = useRef(null);
  const stream = useRef(null);
  const pendingIce = useRef([]);
  const remoteAudio = useRef(null);
  const remoteVideo = useRef(null);
  const localVideo = useRef(null);
  const remoteStream = useRef(null);
  const timeout = useRef(null);
  const socketRef = useRef(null);
  const iceServers = useRef(DEFAULT_ICE_SERVERS);

  const update = useCallback((next) => {
    active.current = next;
    setCall(next);
  }, []);
  const cleanup = useCallback(() => {
    clearTimeout(timeout.current);
    if (peer.current) {
      peer.current.onconnectionstatechange = null;
      peer.current.onicecandidate = null;
      peer.current.ontrack = null;
      peer.current.close();
      peer.current = null;
    }
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    pendingIce.current = [];
    if (remoteAudio.current) remoteAudio.current.srcObject = null;
    if (remoteVideo.current) remoteVideo.current.srcObject = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    remoteStream.current = null;
    active.current = null;
    setCall(null);
    setMuted(false);
    setCameraOff(false);
    setElapsed(0);
    setNeedsPlayback(false);
  }, []);
  const endCall = useCallback(() => {
    if (active.current?.id)
      socketRef.current?.emit("call:end", { callId: active.current.id });
    cleanup();
  }, [cleanup]);
  const captureMedia = async (type) => {
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection)
      throw new Error(
        "Calls require a supported browser and HTTPS (or localhost).",
      );
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: type === "video",
      });
    } catch {
      throw new Error(
        type === "video"
          ? "Could not access your camera or microphone. Check your browser permissions and try again."
          : "Could not access your microphone. Check your browser permissions and try again.",
      );
    }
  };
  const createPeer = useCallback(
    (callId) => {
      const connection = new RTCPeerConnection({
        iceServers: iceServers.current,
      });
      peer.current = connection;
      stream.current
        .getTracks()
        .forEach((track) => connection.addTrack(track, stream.current));
      connection.onicecandidate = ({ candidate }) => {
        if (candidate && active.current?.id === callId)
          socketRef.current?.emit("call:signal", {
            callId,
            candidate: candidate.toJSON(),
          });
      };
      connection.ontrack = (event) => {
        remoteStream.current =
          event.streams[0] || new MediaStream([event.track]);
        const element =
          active.current?.type === "video"
            ? remoteVideo.current
            : remoteAudio.current;
        if (!element) return;
        element.srcObject = remoteStream.current;
        element.play().catch(() => setNeedsPlayback(true));
      };
      connection.onconnectionstatechange = () => {
        if (active.current?.id !== callId) return;
        if (connection.connectionState === "connected") {
          clearTimeout(timeout.current);
          update({ ...active.current, status: "connected" });
          socketRef.current?.emit("call:connected", { callId });
        }
        if (connection.connectionState === "disconnected") {
          clearTimeout(timeout.current);
          timeout.current = setTimeout(() => {
            if (
              active.current?.id === callId &&
              connection.connectionState !== "connected"
            ) {
              socketRef.current?.emit("call:end", { callId });
              cleanup();
              setError("The call connection was lost.");
            }
          }, 15000);
        }
        if (["failed", "closed"].includes(connection.connectionState)) {
          socketRef.current?.emit("call:end", { callId });
          cleanup();
          setError("The call could not connect or was interrupted.");
        }
      };
      timeout.current = setTimeout(() => {
        if (
          active.current?.id === callId &&
          peer.current?.connectionState !== "connected"
        ) {
          socketRef.current?.emit("call:end", { callId });
          cleanup();
          setError("The call could not connect. Please try again.");
        }
      }, 30000);
      return connection;
    },
    [cleanup, update],
  );
  const loadIceServers = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/calls/ice`, {
        withCredentials: true,
        timeout: 8000,
      });
      iceServers.current = response.data.data.iceServers;
    } catch {
      iceServers.current = DEFAULT_ICE_SERVERS;
    }
  };
  const startCall = useCallback(
    async (receiverId, name, type = "voice", photo = "") => {
      if (active.current) return;
      setError("");
      const current = {
        id: null,
        receiverId,
        name,
        photo,
        type,
        status: "microphone",
        direction: "outgoing",
      };
      update(current);
      try {
        const local = await captureMedia(type);
        if (active.current !== current) {
          local.getTracks().forEach((track) => track.stop());
          return;
        }
        stream.current = local;
        await loadIceServers();
        if (active.current !== current) return;
        const socket = socketRef.current;
        if (!socket?.connected)
          throw new Error("Chat is disconnected. Please try again.");
        const result = await request(socket, "call:start", {
          receiverId,
          type,
        });
        if (active.current !== current) {
          socket.emit("call:end", { callId: result.callId });
          return;
        }
        update({ ...current, id: result.callId, status: "ringing" });
      } catch (err) {
        if (active.current === current) {
          cleanup();
          setError(err.message);
        }
      }
    },
    [cleanup, update],
  );
  const acceptCall = useCallback(async () => {
    const current = active.current;
    if (!current || current.status !== "incoming") return;
    const accepting = { ...current, status: "microphone" };
    update(accepting);
    setError("");
    try {
      const local = await captureMedia(current.type);
      if (active.current !== accepting) {
        local.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = local;
      await loadIceServers();
      if (active.current !== accepting) return;
      // Create the peer before the caller can send an offer or candidates.
      createPeer(current.id);
      update({ ...accepting, status: "connecting" });
      await request(socketRef.current, "call:accept", { callId: current.id });
    } catch (err) {
      if (active.current?.id === current.id) {
        socketRef.current?.emit("call:decline", { callId: current.id });
        socketRef.current?.emit("call:end", { callId: current.id });
        cleanup();
        setError(err.message);
      }
    }
  }, [cleanup, createPeer, update]);
  const declineCall = useCallback(() => {
    if (active.current?.id)
      socketRef.current?.emit("call:decline", { callId: active.current.id });
    cleanup();
  }, [cleanup]);

  useEffect(() => {
    const socket = createSocketConnection();
    socketRef.current = socket;
    const incoming = (data) => {
      if (active.current) return;
      setError("");
      update({
        id: data.callId,
        receiverId: data.callerId,
        name: data.callerName || "Someone",
        photo: data.callerPhoto,
        type: data.type || "voice",
        status: "incoming",
        direction: "incoming",
      });
    };
    const taken = ({ callId }) => {
      if (active.current?.id === callId) cleanup();
    };
    const ended = ({ callId, reason }) => {
      if (active.current?.id !== callId) return;
      cleanup();
      const messages = {
        declined: "The call was declined.",
        unanswered: "The call was not answered.",
        disconnected: "The other person disconnected.",
        unmatched: "This connection is no longer available.",
        ended: "The call ended.",
      };
      setError(messages[reason] || "The call ended.");
    };
    const accepted = async ({ callId }) => {
      if (
        active.current?.id !== callId ||
        active.current.direction !== "outgoing"
      )
        return;
      try {
        update({ ...active.current, status: "connecting" });
        const connection = createPeer(callId);
        await connection.setLocalDescription(await connection.createOffer());
        if (active.current?.id === callId)
          socket.emit("call:signal", {
            callId,
            description: connection.localDescription.toJSON(),
          });
      } catch {
        if (active.current?.id === callId) {
          socket.emit("call:end", { callId });
          cleanup();
          setError("Could not start the call. Please try again.");
        }
      }
    };
    const started = ({ callId, startedAt }) => {
      if (active.current?.id === callId)
        update({ ...active.current, startedAt, clockStart: Date.now() });
    };
    const signal = async ({ callId, description, candidate }) => {
      if (active.current?.id !== callId || !peer.current) return;
      const connection = peer.current;
      try {
        if (description) {
          await connection.setRemoteDescription(description);
          for (const ice of pendingIce.current.splice(0))
            await connection.addIceCandidate(ice);
          if (description.type === "offer") {
            await connection.setLocalDescription(
              await connection.createAnswer(),
            );
            if (active.current?.id === callId)
              socket.emit("call:signal", {
                callId,
                description: connection.localDescription.toJSON(),
              });
          }
        } else if (candidate) {
          if (connection.remoteDescription)
            await connection.addIceCandidate(candidate);
          else pendingIce.current.push(candidate);
        }
      } catch {
        if (active.current?.id === callId) {
          socket.emit("call:end", { callId });
          cleanup();
          setError("Could not connect the call. Please try again.");
        }
      }
    };
    const disconnected = () => {
      if (active.current) {
        cleanup();
        setError("Call ended because the connection was lost.");
      }
    };
    socket.on("call:started", started);
    socket.on("call:incoming", incoming);
    socket.on("call:taken", taken);
    socket.on("call:ended", ended);
    socket.on("call:accepted", accepted);
    socket.on("call:signal", signal);
    socket.on("disconnect", disconnected);
    return () => {
      if (active.current?.id)
        socket.emit(
          active.current.status === "incoming" ? "call:decline" : "call:end",
          { callId: active.current.id },
        );
      socket.off("call:started", started);
      socket.off("call:incoming", incoming);
      socket.off("call:taken", taken);
      socket.off("call:ended", ended);
      socket.off("call:accepted", accepted);
      socket.off("call:signal", signal);
      socket.off("disconnect", disconnected);
      cleanup();
    };
  }, [cleanup, createPeer, update]);

  useEffect(() => {
    if (!call?.clockStart) return;
    const tick = () =>
      setElapsed(
        Math.max(0, Math.floor((Date.now() - call.clockStart) / 1000)),
      );
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [call?.clockStart]);
  useEffect(() => {
    if (call?.type !== "video") return;
    if (localVideo.current && stream.current)
      localVideo.current.srcObject = stream.current;
    if (remoteVideo.current && remoteStream.current)
      remoteVideo.current.srcObject = remoteStream.current;
  }, [call]);
  const duration = formatCallDuration(elapsed);

  return (
    <CallContext.Provider value={{ startCall, call }}>
      {children}
      <audio ref={remoteAudio} autoPlay playsInline />
      <CallPanel
        call={call}
        error={error}
        duration={duration}
        muted={muted}
        cameraOff={cameraOff}
        mediaReady={Boolean(stream.current)}
        needsPlayback={needsPlayback}
        localVideo={localVideo}
        remoteVideo={remoteVideo}
        onAccept={acceptCall}
        onDecline={declineCall}
        onHangup={
          call?.direction === "incoming" && call?.status === "microphone"
            ? declineCall
            : endCall
        }
        onMute={() => {
          const next = !muted;
          stream.current?.getAudioTracks().forEach((track) => {
            track.enabled = !next;
          });
          setMuted(next);
        }}
        onCamera={() => {
          const next = !cameraOff;
          stream.current?.getVideoTracks().forEach((track) => {
            track.enabled = !next;
          });
          setCameraOff(next);
        }}
        onEnableAudio={() =>
          (call?.type === "video" ? remoteVideo.current : remoteAudio.current)
            ?.play()
            .then(() => setNeedsPlayback(false))
            .catch(() => setError("Unable to play call audio."))
        }
        onDismiss={() => setError("")}
      />
    </CallContext.Provider>
  );
}
