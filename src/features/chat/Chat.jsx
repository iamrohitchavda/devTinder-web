import { formatCallDuration } from "../../utils/callDuration";
import { getErrorMessage } from "../../utils/errorMessage";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { createSocketConnection } from "../../utils/socket";
import { useDispatch, useSelector } from "react-redux";
import { showToast } from "../../utils/toastSlice";
import axios from "axios";
import ChatAssistant from "./ChatAssistant";
import { useVoiceCall } from "../calls/CallContext";
import { API_BASE_URL, DEFAULT_PROFILE_PHOTO } from "../../utils/constants";

const QUICK_EMOJIS = ["👍", "❤️", "😂", "🎉", "🚀", "🔥", "👏", "👀"];

const Chat = () => {
  const { toUserId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { startCall, call } = useVoiceCall();
  const location = useLocation();
  const [partner, setPartner] = useState(location.state?.receiver || null);

  const user = useSelector((store) => store.user);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [error, setError] = useState(null);
  const chatContainerRef = useRef(null);
  const photoInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const [isUserActive, setIsUserActive] = useState(false);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const [isGifComposerOpen, setIsGifComposerOpen] = useState(false);
  const [gifUrl, setGifUrl] = useState("");
  const [photo, setPhoto] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const [photoPreview, setPhotoPreview] = useState("");

  const fromUserId = user?.data?._id;
  const receiverName = partner
    ? `${partner.firstName} ${partner.lastName || ""}`.trim()
    : location.state?.receiverName || "Unknown";
  const receiverPhoto = partner?.photoUrl || DEFAULT_PROFILE_PHOTO;
  const currentUserPhoto = user?.data?.photoUrl || DEFAULT_PROFILE_PHOTO;

  useEffect(() => {
    const controller = new AbortController();
    setMessages([]);
    const fetchChatMessages = async () => {
      let chat = {};
      try {
        chat = await axios.get(`${API_BASE_URL}/chat/${toUserId}`, {
          withCredentials: true,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setPartner(chat.data.data.partner);
        setError(null);
        createSocketConnection().emit("markMessagesRead", {
          receiverId: toUserId,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          getErrorMessage(
            err,
            "Unable to load this conversation. Please try again.",
          ),
        );
      }
      if (chat?.data?.data?.messages) {
        const chatMessages = chat.data.data.messages.map((msg) => {
          return {
            _id: msg._id,
            senderId: msg.senderId?._id || msg.senderId,
            senderName: msg.senderId?.firstName
              ? `${msg.senderId.firstName} ${msg.senderId.lastName}`
              : "Unknown",
            text: msg.text,
            mediaUrl: msg.mediaUrl,
            call: msg.call,
            deliveredAt: msg.deliveredAt,
            readAt: msg.readAt,
            createdAt: msg.createdAt,
          };
        });
        setMessages((current) => {
          const loaded = new Set(
            chatMessages.map((message) => String(message._id)),
          );
          return [
            ...chatMessages,
            ...current.filter((message) => !loaded.has(String(message._id))),
          ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        });
      }
    };
    fetchChatMessages();
    return () => controller.abort();
  }, [toUserId]);

  useEffect(() => {
    if (!fromUserId || !toUserId) return;
    const socket = createSocketConnection();
    // As soon as the page loads, the socket connection is made, and joinChat event is emitted

    const handleUnmatch = ({ userId }) => {
      if (userId !== toUserId) return;
      setMessages([]);
      dispatch(
        showToast({
          type: "info",
          message:
            "This connection is no longer available and the chat was deleted.",
        }),
      );
      navigate("/connections", { replace: true });
    };
    socket.on("connection-unmatched", handleUnmatch);
    socket.emit("joinChat", { receiverId: toUserId });

    socket.on(
      "messageReceived",
      ({
        _id,
        text,
        mediaUrl,
        senderId,
        receiverId,
        createdAt,
        senderName,
      }) => {
        setMessages((prevMessages) => [
          ...prevMessages,
          {
            _id,
            text,
            mediaUrl,
            senderId,
            receiverId,
            createdAt,
            senderName,
          },
        ]);

        if (senderId === toUserId) {
          socket.emit("markMessageDelivered", {
            messageId: _id,
            receiverId: toUserId,
          });
        }
      },
    );

    const handleCallHistory = (message) => {
      if (!(
        (message.senderId === fromUserId && message.receiverId === toUserId) ||
        (message.senderId === toUserId && message.receiverId === fromUserId)
      ))
        return;
      setMessages((current) =>
        current.some((item) => item._id === message._id)
          ? current
          : [...current, message],
      );
    };
    socket.on("call:history", handleCallHistory);

    socket.on("messageDelivered", ({ messageId, deliveredAt }) => {
      setMessages((prevMessages) =>
        prevMessages.map((message) =>
          message._id === messageId ? { ...message, deliveredAt } : message,
        ),
      );
    });

    socket.on("messageUnsent", ({ messageId }) => {
      setMessages((prevMessages) =>
        prevMessages.filter((message) => message._id !== messageId),
      );
    });

    socket.on("typingStarted", ({ senderId }) => {
      if (senderId === toUserId) setIsPartnerTyping(true);
    });

    socket.on("typingStopped", ({ senderId }) => {
      if (senderId === toUserId) setIsPartnerTyping(false);
    });

    socket.on("messagesRead", ({ messageIds, readAt }) => {
      setMessages((prevMessages) =>
        prevMessages.map((message) =>
          messageIds.includes(message._id) ? { ...message, readAt } : message,
        ),
      );
    });

    // Listen for other users' status changes
    socket.on("status-changed", ({ userOnlineList }) => {
      if (userOnlineList[toUserId]) {
        setIsUserActive(true);
      } else {
        setIsUserActive(false);
      }
    });

    const handleConnectError = () =>
      setError(
        "Unable to connect to chat. Check your connection and try again.",
      );
    socket.on("connect_error", handleConnectError);
    socket.on("chat-error", ({ message }) => setError(message));

    // When the component unmounts or user navigates away, cleanly remove the listeners
    // instead of destroying the entire physical TCP connection.
    return () => {
      clearTimeout(typingTimeoutRef.current);
      socket.emit("typingStop", { receiverId: toUserId });
      socket.off("connection-unmatched", handleUnmatch);
      socket.off("connect_error", handleConnectError);
      socket.off("messageReceived");
      socket.off("call:history", handleCallHistory);
      socket.off("messageDelivered");
      socket.off("messageUnsent");
      socket.off("typingStarted");
      socket.off("typingStopped");
      socket.off("messagesRead");
      socket.off("status-changed");
      socket.off("chat-error");
    };
  }, [fromUserId, toUserId, dispatch, navigate]);

  useEffect(() => {
    const hasUnreadMessages = messages.some(
      (message) => message.senderId === toUserId && !message.readAt,
    );

    if (hasUnreadMessages) {
      createSocketConnection().emit("markMessagesRead", {
        receiverId: toUserId,
      });
    }
  }, [messages, toUserId]);

  useEffect(() => {
    chatContainerRef.current?.scrollTo({
      top: chatContainerRef.current?.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const socket = createSocketConnection();
    if (!socket.connected) {
      setError("Chat is disconnected. Wait for it to reconnect and try again.");
      return;
    }
    setError(null);
    socket.emit("sendMessage", {
      text: newMessage,
      receiverId: toUserId,
    });

    socket.emit("typingStop", { receiverId: toUserId });
    setNewMessage("");
  };

  const handleMessageChange = (value) => {
    setNewMessage(value);
    const socket = createSocketConnection();

    if (!value.trim()) {
      socket.emit("typingStop", { receiverId: toUserId });
      clearTimeout(typingTimeoutRef.current);
      return;
    }

    socket.emit("typingStart", { receiverId: toUserId });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typingStop", { receiverId: toUserId });
    }, 1200);
  };

  const handleEmojiSelect = (emoji) => {
    handleMessageChange(`${newMessage}${emoji}`);
  };

  const handleSendGif = (event) => {
    event.preventDefault();
    if (!gifUrl.trim()) return;

    try {
      const url = new URL(gifUrl.trim());
      if (!["http:", "https:"].includes(url.protocol)) throw new Error();
    } catch {
      setError("Paste a valid GIF URL.");
      return;
    }

    createSocketConnection().emit("sendMessage", {
      mediaUrl: gifUrl.trim(),
      receiverId: toUserId,
    });
    setGifUrl("");
    setIsGifComposerOpen(false);
  };

  const handlePhotoSelection = (event) => {
    const [file] = event.target.files;
    event.target.value = "";

    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
        file.type,
      ) ||
      file.size > 1500000
    ) {
      setError("Choose a JPEG, PNG, WebP or GIF up to 1.5 MB.");
      return;
    }

    setError(null);
    setPhoto(file);
  };

  const handleSendPhoto = async () => {
    if (!photo || uploading) return;
    setUploading(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/chat/${toUserId}/image`,
        photo,
        {
          withCredentials: true,
          headers: { "Content-Type": photo.type },
        },
      );
      createSocketConnection().emit("sendMessage", {
        mediaUrl: response.data.data.url,
        receiverId: toUserId,
      });
      setPhoto(null);
      setError(null);
    } catch (error) {
      setError(
        getErrorMessage(error, "Unable to upload image. Please try again."),
      );
    } finally {
      setUploading(false);
    }
  };

  const handleClearChat = async () => {
    if (
      !window.confirm(
        "Delete this conversation for you? The other person will still have it.",
      )
    ) {
      return;
    }

    try {
      await axios.delete(`${API_BASE_URL}/chat/${toUserId}`, {
        withCredentials: true,
      });
      setMessages([]);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete this chat."));
    }
  };

  const handleUnsendMessage = async (messageId) => {
    try {
      await axios.delete(
        `${API_BASE_URL}/chat/${toUserId}/messages/${messageId}`,
        {
          withCredentials: true,
        },
      );
      setMessages((prevMessages) =>
        prevMessages.filter((message) => message._id !== messageId),
      );
    } catch (err) {
      setError(getErrorMessage(err, "Unable to unsend this message."));
    }
  };

  return (
    <div className="container mx-auto max-w-5xl px-0 sm:px-4 py-0 sm:py-8 h-[calc(100vh-64px)] sm:h-[calc(100vh-120px)] animate-fade-in flex flex-col">
      <div className="flex-1 flex flex-col modern-card border-x-0 sm:border-x sm:rounded-3xl bg-base-100 shadow-2xl overflow-hidden relative">
        {/* Chat Header */}
        <div className="glass-nav z-10 px-6 py-4 flex items-center justify-between border-b border-base-200 shadow-sm shrink-0">
          <div className="flex items-center gap-4">
            <Link
              to="/connections"
              className="btn btn-ghost btn-circle btn-sm mr-2 hover:bg-base-200"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </Link>
            <div className="relative indicator">
              <span
                className={`indicator-item border-white absolute bottom-1 right-1 ${isUserActive ? "badge badge-success badge-xs" : "badge-error"}`}
              ></span>
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-base-200 bg-base-300">
                <img
                  src={receiverPhoto}
                  alt={receiverName}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="flex flex-col">
              <h2 className="text-xl font-extrabold text-base-content leading-tight">
                {receiverName}
              </h2>
              <span className="text-xs font-semibold text-success tracking-wide">
                {isPartnerTyping
                  ? "typing..."
                  : isUserActive
                    ? "Active now"
                    : "Offline"}
              </span>
            </div>
          </div>

          <div className="flex items-center">
            <button
              type="button"
              className="btn btn-ghost btn-circle text-base-content/70 hover:text-primary"
              aria-label={`Call ${receiverName}`}
              title="Start voice call"
              disabled={Boolean(call) || !partner}
              onClick={() =>
                startCall(toUserId, receiverName, "voice", receiverPhoto)
              }
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.91.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-circle text-base-content/70 hover:text-primary"
              aria-label={`Video call ${receiverName}`}
              title="Start video call"
              disabled={Boolean(call) || !partner}
              onClick={() =>
                startCall(toUserId, receiverName, "video", receiverPhoto)
              }
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="13" height="14" rx="2" />
                <path d="m16 10 5-3v10l-5-3z" />
              </svg>
            </button>
            <div className="dropdown dropdown-end">
              <button
                type="button"
                tabIndex={0}
                aria-label="Chat options"
                className="btn btn-ghost btn-circle text-base-content/70 hover:text-primary"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
                  />
                </svg>
              </button>
              <ul
                tabIndex={0}
                className="dropdown-content menu z-20 mt-3 w-56 rounded-box border border-base-300 bg-base-100 p-2 shadow-xl"
              >
                <li>
                  <button
                    type="button"
                    onClick={handleClearChat}
                    className="text-error"
                  >
                    Delete chat for me
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Chat Messages Area */}
        <div
          ref={chatContainerRef}
          className="flex-1 overflow-y-auto p-4 sm:p-6 bg-base-200/50 space-y-4"
        >
          <div className="text-center my-6">
            <span className="text-xs font-semibold px-3 py-1 bg-base-200 text-base-content/50 rounded-full shadow-sm">
              Today
            </span>
          </div>

          {messages.map((msg) => (
            <div
              key={msg._id}
              className={`chat ${msg.senderId === fromUserId ? "chat-end" : "chat-start"} animate-slide-up`}
            >
              <div className="chat-image avatar hidden sm:block">
                <div className="w-10 rounded-full">
                  <img
                    src={
                      msg.senderId === fromUserId
                        ? currentUserPhoto
                        : receiverPhoto
                    }
                    alt={
                      msg.senderId === fromUserId
                        ? "Your profile"
                        : receiverName
                    }
                  />
                </div>
              </div>
              <div className="chat-header mb-1 text-xs opacity-60">
                {msg.senderId === fromUserId
                  ? "You"
                  : msg.senderName
                    ? msg.senderName
                    : receiverName}
                <time className="text-xs opacity-50 ml-2">
                  {msg.createdAt
                    ? new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : ""}
                </time>
              </div>
              <div
                className={
                  msg.call
                    ? "call-history"
                    : `chat-bubble shadow-sm ${msg.senderId === fromUserId ? "bg-primary text-primary-content" : "bg-base-100 text-base-content border border-base-200"}`
                }
              >
                {msg.call ? (
                  <div>
                    <div className="call-history__heading">
                      <span className="call-history__icon" aria-hidden="true">
                        {msg.call.type === "video" ? (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="3" y="5" width="13" height="14" rx="2" />
                            <path d="m16 10 5-3v10l-5-3z" />
                          </svg>
                        ) : (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
                          </svg>
                        )}
                      </span>
                      <div>
                        <p className="call-history__title">
                          {msg.call.type === "video" ? "Video" : "Voice"} call
                        </p>
                        <p
                          className={`call-history__outcome ${msg.call.status === "completed" ? "call-history__outcome--completed" : ""}`}
                        >
                          {{
                            completed: "Completed",
                            missed: "Missed",
                            declined: "Declined",
                            cancelled: "Cancelled",
                            failed: "Not connected",
                          }[msg.call.status] || "Ended"}
                        </p>
                      </div>
                      {msg.call.startedAt && (
                        <span className="call-history__duration">
                          {formatCallDuration(msg.call.durationSeconds)}
                        </span>
                      )}
                    </div>
                    <dl className="call-history__details">
                      <div>
                        <dt>{msg.call.startedAt ? "Started" : "Called"}</dt>
                        <dd>
                          {new Date(
                            msg.call.startedAt || msg.call.initiatedAt,
                          ).toLocaleString()}
                        </dd>
                      </div>
                      <div>
                        <dt>Ended</dt>
                        <dd>{new Date(msg.call.endedAt).toLocaleString()}</dd>
                      </div>
                    </dl>
                  </div>
                ) : (
                  <>
                    {msg.mediaUrl && (
                      <img
                        src={msg.mediaUrl}
                        alt="Shared in chat"
                        className="mb-2 max-h-72 max-w-full rounded-xl object-cover"
                      />
                    )}
                    {msg.text}
                  </>
                )}
              </div>
              {!msg.call && msg.senderId === fromUserId && (
                <div className="chat-footer mt-1 flex items-center justify-end gap-2 text-xs opacity-60">
                  <span
                    className={`inline-flex items-center tracking-[-0.18em] ${
                      msg.readAt
                        ? "text-info"
                        : msg.deliveredAt
                          ? "text-success"
                          : "text-current"
                    }`}
                    title={
                      msg.readAt
                        ? "Seen"
                        : msg.deliveredAt
                          ? "Delivered"
                          : "Sent"
                    }
                    aria-label={
                      msg.readAt
                        ? "Seen"
                        : msg.deliveredAt
                          ? "Delivered"
                          : "Sent"
                    }
                  >
                    {msg.readAt || msg.deliveredAt ? "✓✓" : "✓"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleUnsendMessage(msg._id)}
                    className="hover:text-error"
                  >
                    Unsend
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Message Input Compositor */}
        <div className="relative bg-base-100 p-4 border-t border-base-200 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)] shrink-0 z-10 flex items-center justify-center min-h-[76px]">
          {photo && (
            <div className="absolute bottom-full left-4 mb-2 rounded-2xl border border-base-300 bg-base-100 p-3 shadow-xl">
              <img
                src={photoPreview}
                alt="Selected image preview"
                className="max-h-40 max-w-48 rounded-lg object-contain"
              />
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={uploading}
                  onClick={() => setPhoto(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={uploading}
                  onClick={handleSendPhoto}
                >
                  {uploading ? "Uploading..." : "Send photo"}
                </button>
              </div>
            </div>
          )}
          {isGifComposerOpen && (
            <form
              onSubmit={handleSendGif}
              className="absolute bottom-full left-4 right-4 mb-2 flex gap-2 rounded-2xl border border-base-300 bg-base-100 p-3 shadow-xl"
            >
              <input
                type="url"
                maxLength={2048}
                autoFocus
                value={gifUrl}
                onChange={(event) => setGifUrl(event.target.value)}
                placeholder="Paste a GIF URL..."
                className="input input-sm input-bordered grow"
              />
              <button type="submit" className="btn btn-sm btn-primary">
                Send GIF
              </button>
            </form>
          )}
          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2 max-w-full w-full"
          >
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handlePhotoSelection}
            />
            <button
              type="button"
              aria-label="Send a photo"
              onClick={() => photoInputRef.current?.click()}
              className="btn btn-circle btn-ghost text-base-content/50 hover:text-primary transition-colors shrink-0"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                />
              </svg>
            </button>
            <div className="dropdown dropdown-top">
              <button
                type="button"
                tabIndex={0}
                aria-label="Choose an emoji"
                className="btn btn-circle btn-ghost text-base-content/50 hover:text-primary"
              >
                ☺
              </button>
              <div
                tabIndex={0}
                className="dropdown-content z-20 mb-3 grid w-56 grid-cols-4 gap-1 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-xl"
              >
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    type="button"
                    key={emoji}
                    onClick={() => handleEmojiSelect(emoji)}
                    className="btn btn-ghost btn-sm text-lg"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsGifComposerOpen((isOpen) => !isOpen)}
              className="btn btn-ghost btn-sm px-2 text-xs font-bold text-base-content/60 hover:text-primary"
            >
              GIF
            </button>
            <ChatAssistant
              key={toUserId}
              receiverId={toUserId}
              draft={newMessage}
            />
            <input
              type="text"
              placeholder="Type your message..."
              maxLength={2000}
              className="input input-bordered w-full rounded-full bg-base-200/50 focus:bg-base-100 focus:border-primary transition-all shadow-inner"
              value={newMessage}
              onChange={(event) => handleMessageChange(event.target.value)}
            />
            <button
              type="submit"
              className="btn btn-circle btn-primary shadow-lg shadow-primary/30 hover:scale-105 transition-transform shrink-0"
              disabled={!newMessage.trim()}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 rotate-90"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
              </svg>
            </button>
          </form>
          {error && (
            <div
              role="alert"
              className="absolute bottom-full left-4 right-4 mb-2 flex items-center justify-between gap-3 rounded-lg border border-error/30 bg-base-100 p-3 text-sm text-error shadow-lg"
            >
              <span>{error}</span>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setError(null)}
              >
                ×
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;
