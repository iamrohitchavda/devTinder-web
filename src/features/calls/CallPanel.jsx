import { DEFAULT_PROFILE_PHOTO } from "../../utils/constants";

const Icon = ({ name }) => {
  const paths = {
    phone: (
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
    ),
    mic: (
      <>
        <rect x="9" y="2" width="6" height="12" rx="3" />
        <path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" />
      </>
    ),
    micOff: (
      <>
        <path d="M9 9v2a3 3 0 0 0 5 2.2M15 9V5a3 3 0 0 0-5.8-1M5 10a7 7 0 0 0 12 4.9M19 10a7 7 0 0 1-.3 2M12 17v5M8 22h8M3 3l18 18" />
      </>
    ),
    camera: (
      <>
        <rect x="3" y="5" width="13" height="14" rx="2" />
        <path d="m16 10 5-3v10l-5-3z" />
      </>
    ),
    cameraOff: (
      <>
        <path d="M3 3l18 18M16 10l5-3v10l-4-2.4M15.7 6.3A2 2 0 0 0 14 5H7M3 8v9a2 2 0 0 0 2 2h9a2 2 0 0 0 1.4-.6" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
};

export default function CallPanel({
  call,
  error,
  duration,
  muted,
  cameraOff,
  mediaReady,
  needsPlayback,
  localVideo,
  remoteVideo,
  onAccept,
  onDecline,
  onHangup,
  onMute,
  onCamera,
  onEnableAudio,
  onDismiss,
}) {
  if (!call && !error) return null;
  if (!call)
    return (
      <div role="alert" className="call-notice">
        <p>{error}</p>
        <button
          type="button"
          aria-label="Dismiss call message"
          onClick={onDismiss}
        >
          ×
        </button>
      </div>
    );
  const incoming = call.status === "incoming";
  const video = call.type === "video";
  const hasVideoStage = video && !incoming;
  const ringing = incoming || call.status === "ringing";
  const status = {
    incoming: "Incoming call",
    microphone: video
      ? "Waiting for camera and microphone"
      : "Waiting for microphone",
    ringing: "Calling…",
    connecting: "Connecting…",
    connected: call.startedAt ? duration : "Connecting audio…",
  }[call.status];
  return (
    <section
      className={`call-panel ${hasVideoStage ? "call-panel--video" : ""}`}
      aria-label={`${incoming ? "Incoming" : "Active"} ${call.type} call`}
    >
      <div className="call-panel__top">
        <span className="call-panel__kind">
          <Icon name={video ? "camera" : "phone"} />
          {video ? "Video call" : "Voice call"}
        </span>
        <span
          className={`call-panel__status ${call.status === "connected" ? "call-panel__status--connected" : ""}`}
          role="status"
        >
          {status}
        </span>
      </div>
      {hasVideoStage ? (
        <div className="call-panel__stage">
          <video
            ref={remoteVideo}
            autoPlay
            playsInline
            className="call-panel__remote"
            aria-label="Remote video"
          />
          {call.status !== "connected" && (
            <div className="call-panel__stage-placeholder">
              <img src={call.photo || DEFAULT_PROFILE_PHOTO} alt="" />
              <span>Connecting with {call.name}…</span>
            </div>
          )}
          <div className="call-panel__self">
            <video
              ref={localVideo}
              autoPlay
              playsInline
              muted
              aria-label="Your camera preview"
            />
            {cameraOff && <span>Camera off</span>}
          </div>
          <div className="call-panel__stage-name">{call.name}</div>
        </div>
      ) : (
        <div className="call-panel__person">
          <div
            className={`call-panel__portrait ${ringing ? "call-panel__portrait--ringing" : ""}`}
          >
            <img src={call.photo || DEFAULT_PROFILE_PHOTO} alt="" />
          </div>
          <h2>{call.name}</h2>
          <p>
            {incoming
              ? `Would like to start a ${call.type} call`
              : call.status === "connected"
                ? "You're connected"
                : "Waiting to connect"}
          </p>
        </div>
      )}
      {error && (
        <p className="call-panel__error" role="alert">
          {error}
        </p>
      )}
      <div className="call-panel__actions">
        {incoming ? (
          <>
            <button
              type="button"
              className="call-action call-action--decline"
              onClick={onDecline}
            >
              <span>
                <Icon name="phone" />
              </span>
              Decline
            </button>
            <button
              type="button"
              className="call-action call-action--accept"
              onClick={onAccept}
            >
              <span>
                <Icon name="phone" />
              </span>
              Accept
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={`call-action ${muted ? "call-action--selected" : ""}`}
              disabled={!mediaReady}
              onClick={onMute}
            >
              <span>
                <Icon name={muted ? "micOff" : "mic"} />
              </span>
              {muted ? "Unmute" : "Mute"}
            </button>
            {video && (
              <button
                type="button"
                className={`call-action ${cameraOff ? "call-action--selected" : ""}`}
                disabled={!mediaReady}
                onClick={onCamera}
              >
                <span>
                  <Icon name={cameraOff ? "cameraOff" : "camera"} />
                </span>
                {cameraOff ? "Camera on" : "Camera off"}
              </button>
            )}
            <button
              type="button"
              className="call-action call-action--decline"
              onClick={onHangup}
            >
              <span>
                <Icon name="phone" />
              </span>
              End call
            </button>
          </>
        )}
      </div>
      {needsPlayback && (
        <button
          type="button"
          className="call-panel__audio"
          onClick={onEnableAudio}
        >
          Tap to enable audio
        </button>
      )}
    </section>
  );
}
