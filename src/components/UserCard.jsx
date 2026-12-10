import FormattedAiText from "./FormattedAiText";
import axios from "axios";
import { useDispatch } from "react-redux";
import { removeFeed } from "../utils/feedSlice";
import { API_BASE_URL } from "../utils/constants";
import { useRef, useState } from "react";
import { showToast } from "../utils/toastSlice";
import { getErrorMessage } from "../utils/errorMessage";
import { Link } from "react-router-dom";
import { showMatch } from "../utils/matchSlice";
import ProfileInspector from "./ProfileInspector";

const UserCard = ({
  user,
  compact = false,
  showActions = true,
  eventId,
  onSwiped,
  onEventUnavailable,
}) => {
  const {
    _id,
    firstName,
    lastName,
    photoUrl,
    age,
    gender,
    bio,
    githubUrl,
    portfolioUrl,
    projects = [],
    collaborationRoles = [],
    availability = [],
  } = user || {};
  const dispatch = useDispatch();
  const [swiping, setSwiping] = useState(false);
  const swipeInProgress = useRef(false);
  const [animationClass, setAnimationClass] = useState("animate-slide-up");
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [showMatchHint, setShowMatchHint] = useState(false);
  const [hint, setHint] = useState("");
  const [hintError, setHintError] = useState("");
  const [hintLoading, setHintLoading] = useState(false);
  const explainMatch = async () => {
    setHintLoading(true);
    setHintError("");
    try {
      const response = await axios.post(
        `${API_BASE_URL}/ai/suggestions`,
        { type: "match", receiverId: _id },
        { withCredentials: true },
      );
      setHint(response.data.data.text);
    } catch (error) {
      setHintError(
        getErrorMessage(error, "Unable to generate an explanation."),
      );
    } finally {
      setHintLoading(false);
    }
  };
  const imageHeight = compact ? "h-64 sm:h-72" : "h-[360px] sm:h-[420px]";

  const handleSendRequest = async (status, userId) => {
    if (swipeInProgress.current) return;
    swipeInProgress.current = true;
    setSwiping(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/swipes/${status}/${userId}`,
        eventId ? { eventId } : {},
        { withCredentials: true },
      );
      setAnimationClass(
        status === "interested" ? "animate-swipe-right" : "animate-swipe-left",
      );
      if (response.data.data?.isMatch) dispatch(showMatch(response.data.data));
      setTimeout(
        () => (onSwiped ? onSwiped(userId) : dispatch(removeFeed(userId))),
        350,
      );
    } catch (error) {
      if (
        error.response?.status === 409 &&
        error.response?.data?.message ===
          "You have already swiped on this developer"
      ) {
        if (onSwiped) onSwiped(userId);
        else dispatch(removeFeed(userId));
      }
      if (
        eventId &&
        error.response?.status === 403 &&
        error.response?.data?.message === "Both people must join this event"
      )
        onSwiped?.(userId);
      if (
        eventId &&
        error.response?.status === 404 &&
        error.response?.data?.message === "This event is no longer available"
      )
        onEventUnavailable?.();
      dispatch(
        showToast({
          type: "error",
          message: getErrorMessage(
            error,
            "Unable to save your swipe. Please try again.",
          ),
        }),
      );
      swipeInProgress.current = false;
      setSwiping(false);
    }
  };

  return user ? (
    <div
      className={`modern-card card--interactive w-full max-w-sm mx-auto sm:w-96 group relative ${animationClass}`}
      onClick={() => !compact && setIsInspectorOpen(true)}
    >
      <figure
        className={`relative ${imageHeight} w-full overflow-hidden bg-base-300`}
      >
        <img
          src={
            photoUrl ||
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80"
          }
          alt="User profile"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
        />
        {/* Gradient overlay to make text readable */}
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-transparent pointer-events-none"></div>

        <div className="absolute bottom-0 left-0 right-0 p-6 text-white drop-shadow-md">
          <h2 className="text-3xl font-extrabold flex items-baseline gap-2 mb-1">
            {firstName} {lastName}
            {age && (
              <span className="text-2xl font-normal opacity-90">{age}</span>
            )}
          </h2>
          {gender && (
            <p className="opacity-90 capitalize font-medium text-lg tracking-wide">
              {gender}
            </p>
          )}
        </div>
      </figure>

      <div
        className={`${compact ? "p-4 gap-3" : "p-6 gap-4"} bg-base-100 flex flex-col relative z-10 border-t border-base-200/50`}
      >
        {bio ? (
          <p className="text-base-content/80 text-sm sm:text-base leading-relaxed overflow-y-auto max-h-24 pr-2">
            {bio}
          </p>
        ) : (
          <p className="text-base-content/40 italic">
            This user hasn't added a bio yet.
          </p>
        )}

        {!compact &&
          (collaborationRoles.length > 0 || availability.length > 0) && (
            <div className="profile-signal">
              {collaborationRoles.map((role) => (
                <span key={role}>role/{role}</span>
              ))}
              {availability.map((slot) => (
                <span key={slot}>open:{slot}</span>
              ))}
            </div>
          )}

        {!compact && projects.length > 0 && (
          <div className="project-links">
            {projects.slice(0, 2).map((project) => (
              <a
                key={`${project.title}-${project.url}`}
                href={project.url}
                target="_blank"
                rel="noreferrer"
                onClick={(event) => event.stopPropagation()}
              >
                ↗ {project.title}
              </a>
            ))}
          </div>
        )}

        {!compact && (githubUrl || portfolioUrl) && (
          <div className="profile-links">
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(event) => event.stopPropagation()}
              >
                GitHub
              </a>
            )}
            {portfolioUrl && (
              <a
                href={portfolioUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(event) => event.stopPropagation()}
              >
                Portfolio
              </a>
            )}
          </div>
        )}

        {showActions && (
          <div onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-expanded={showMatchHint}
              onClick={() => setShowMatchHint(!showMatchHint)}
            >
              Why we might click · AI
            </button>
            {showMatchHint && (
              <div className="rounded-xl bg-base-200 p-3 mt-2 text-sm">
                <p>
                  Generate a tentative explanation using your derived traits and
                  this person's traits, if they opted to share. The traits are
                  sent to the configured AI provider (Groq or OpenAI).
                </p>
                <button
                  type="button"
                  className="btn btn-outline btn-sm mt-3"
                  disabled={hintLoading}
                  onClick={explainMatch}
                >
                  {hintLoading ? "Generating…" : "Generate explanation"}
                </button>
                {hintError && (
                  <p className="text-error mt-2" role="alert">
                    {hintError}{" "}
                    <Link to="/profile/personality" className="link">
                      Personality preferences
                    </Link>
                  </p>
                )}
                {hint && <FormattedAiText text={hint} />}
              </div>
            )}
          </div>
        )}
        {showActions && (
          <div className="decision-actions">
            <button
              className="decision-command decision-command--pass"
              disabled={swiping}
              onClick={(event) => {
                event.stopPropagation();
                handleSendRequest("ignored", _id);
              }}
              aria-label="403 Forbidden: pass on this developer"
            >
              <span className="decision-command__mark">×</span>
              <span className="heart-break" aria-hidden="true">
                <i>♥</i>
                <i>♥</i>
              </span>
              <span>
                <b>403</b>
                <small>PASS</small>
              </span>
            </button>

            <button
              className="decision-command decision-command--connect"
              disabled={swiping}
              onClick={(event) => {
                event.stopPropagation();
                handleSendRequest("interested", _id);
              }}
              aria-label="200 OK: connect with this developer"
            >
              <span className="decision-command__mark">↗</span>
              <span className="connect-signal" aria-hidden="true">
                <i>✦</i>
                <i>✦</i>
                <i>✦</i>
              </span>
              <span>
                <b>200</b>
                <small>CONNECT</small>
              </span>
            </button>
          </div>
        )}
        {!compact && (
          <p className="profile-open-hint">
            click anywhere to inspect profile ↗
          </p>
        )}
      </div>
      {isInspectorOpen && (
        <ProfileInspector
          user={user}
          onClose={() => setIsInspectorOpen(false)}
        />
      )}
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center p-12 text-center animate-fade-in bg-base-100 rounded-3xl shadow-lg border border-base-200 max-w-sm mx-auto">
      <div className="w-24 h-24 bg-base-200 rounded-full flex items-center justify-center mb-6 animate-pulse">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-12 w-12 text-base-content/30"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      </div>
      <h3 className="text-2xl font-bold mb-3 text-base-content">
        No More Matches!
      </h3>
      <p className="text-base-content/60 max-w-xs">
        Check back later or expand your preferences to see more developers in
        your area.
      </p>
    </div>
  );
};

export default UserCard;
