import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../utils/constants";
import { getErrorMessage } from "../../utils/errorMessage";

export default function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState("");
  const [retry, setRetry] = useState(0);
  const navigate = useNavigate();
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(`${API_BASE_URL}/events`, {
        withCredentials: true,
        signal: controller.signal,
      })
      .then((response) => {
        setEvents(response.data.data);
        setError("");
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(getErrorMessage(err, "Could not load events."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry]);
  const join = async (event) => {
    if (joining) return;
    setJoining(event._id);
    setError("");
    try {
      await axios.post(
        `${API_BASE_URL}/events/${event._id}/join`,
        {},
        { withCredentials: true },
      );
      navigate(`/events/${event._id}`);
    } catch (err) {
      if (err.response?.status === 404)
        setEvents((current) =>
          current.filter((item) => item._id !== event._id),
        );
      setError(getErrorMessage(err, "Could not join this event."));
    } finally {
      setJoining("");
    }
  };
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 pb-28">
      <div className="mb-8">
        <h1 className="page-heading">Events</h1>
        <p className="page-subheading mt-2">
          Meet people interested in the same events as you.
        </p>
      </div>
      {loading ? (
        <p role="status">Loading events…</p>
      ) : error && !events.length ? (
        <div role="alert">
          <p className="text-error">{error}</p>
          <button
            type="button"
            className="btn btn-outline btn-sm mt-3"
            onClick={() => {
              setLoading(true);
              setRetry((value) => value + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : !events.length ? (
        <p>No events available yet. Check back soon.</p>
      ) : (
        <>
          {error && (
            <p role="alert" className="text-error mb-4">
              {error}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {events.map((event) => (
              <article
                key={event._id}
                className="modern-card p-5 flex flex-col gap-3"
              >
                <div>
                  <p className="text-sm text-primary font-semibold">
                    {new Date(event.startsAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                  <h2 className="text-xl font-bold mt-1">{event.name}</h2>
                  <p className="text-sm text-base-content/70 mt-1">
                    {event.location}
                  </p>
                </div>
                {event.description && (
                  <p className="text-sm text-base-content/80 grow">
                    {event.description}
                  </p>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-sm mt-auto"
                  disabled={Boolean(joining)}
                  onClick={() => join(event)}
                >
                  {joining === event._id
                    ? "Joining…"
                    : event.joined
                      ? "See people"
                      : "Interested · See people"}
                </button>
              </article>
            ))}
          </div>
          <p className="text-sm text-base-content/60 mt-5">
            Joining makes your profile visible to others interested in that
            event. You can leave at any time.
          </p>
        </>
      )}
    </div>
  );
}
