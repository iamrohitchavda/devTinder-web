import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useDispatch } from "react-redux";
import { showToast } from "../../utils/toastSlice";
import { Link, useNavigate, useParams } from "react-router-dom";
import { API_BASE_URL } from "../../utils/constants";
import { getErrorMessage } from "../../utils/errorMessage";
import UserCard from "../../components/UserCard";

export default function EventFeed() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(`${API_BASE_URL}/events/${eventId}/feed`, {
        withCredentials: true,
        signal: controller.signal,
      })
      .then((response) => {
        setData(response.data.data);
        setHasMore(response.data.data.users.length === 10);
        setError("");
        setUnavailable(false);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setUnavailable(
            err.response?.status === 404 || err.response?.status === 403,
          );
          setError(getErrorMessage(err, "Could not load event profiles."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [eventId, refresh]);
  useEffect(() => {
    const controller = new AbortController();
    const checkEvent = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        await axios.get(`${API_BASE_URL}/events/${eventId}/status`, {
          withCredentials: true,
          signal: controller.signal,
        });
      } catch (err) {
        if (
          !controller.signal.aborted &&
          (err.response?.status === 404 || err.response?.status === 403)
        ) {
          dispatch(
            showToast({
              type: "info",
              message: "This event is no longer available.",
            }),
          );
          navigate("/events", { replace: true });
        }
      }
    };
    const timer = setInterval(checkEvent, 15000);
    document.addEventListener("visibilitychange", checkEvent);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", checkEvent);
    };
  }, [eventId, navigate, dispatch]);
  const removeUser = useCallback(
    (userId) =>
      setData(
        (current) =>
          current && {
            ...current,
            users: current.users.filter((user) => user._id !== userId),
          },
      ),
    [],
  );
  const leave = async () => {
    setLeaving(true);
    setError("");
    try {
      await axios.delete(`${API_BASE_URL}/events/${eventId}/join`, {
        withCredentials: true,
      });
      navigate("/events");
    } catch (err) {
      if (err.response?.status === 404) navigate("/events");
      else setError(getErrorMessage(err, "Could not leave this event."));
    } finally {
      setLeaving(false);
    }
  };
  return (
    <div className="flex flex-col items-center w-full px-4 py-8 pb-28">
      <Link
        className="link link-primary text-sm self-start max-w-3xl w-full mx-auto"
        to="/events"
      >
        ← All events
      </Link>
      {data?.event && !unavailable && (
        <div className="text-center my-6">
          <p className="text-sm text-primary font-semibold">EVENT DISCOVERY</p>
          <h1 className="page-heading">{data.event.name}</h1>
          <p className="text-sm text-base-content/70 mt-2">
            {data.event.location} ·{" "}
            {new Date(data.event.startsAt).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
          <button
            type="button"
            className="btn btn-ghost btn-sm mt-2"
            disabled={leaving}
            onClick={leave}
          >
            {leaving ? "Leaving…" : "Leave event"}
          </button>
        </div>
      )}
      {loading ? (
        <p role="status">Loading people…</p>
      ) : error ? (
        <div className="text-center" role="alert">
          <p className="text-error">{error}</p>
          {!unavailable && (
            <button
              type="button"
              className="btn btn-outline btn-sm mt-3"
              onClick={() => {
                setLoading(true);
                setRefresh((value) => value + 1);
              }}
            >
              Try again
            </button>
          )}
        </div>
      ) : data?.users.length ? (
        <UserCard
          key={data.users[0]._id}
          user={data.users[0]}
          eventId={eventId}
          onSwiped={removeUser}
          onEventUnavailable={() => {
            setUnavailable(true);
            setError("This event is no longer available.");
          }}
        />
      ) : (
        <div className="text-center">
          <p>
            {hasMore
              ? "Ready to see more people?"
              : "No one left to discover for this event yet."}
          </p>
          <p className="text-sm text-base-content/60 mt-1">
            {hasMore
              ? "There may be more profiles to see."
              : "Check back later as more people join."}
          </p>
          <button
            type="button"
            className="btn btn-outline btn-sm mt-3"
            onClick={() => {
              setLoading(true);
              setRefresh((value) => value + 1);
            }}
          >
            {hasMore ? "Show more people" : "Check again"}
          </button>
        </div>
      )}
    </div>
  );
}
