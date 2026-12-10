import { getErrorMessage } from "../../utils/errorMessage";
import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { API_BASE_URL, DEFAULT_PROFILE_PHOTO } from "../../utils/constants";

export default function FormerMatches() {
  const [matches, setMatches] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(`${API_BASE_URL}/user/former-matches`, {
        params: { page },
        withCredentials: true,
        signal: controller.signal,
      })
      .then(({ data }) => {
        setMatches(data.data.matches);
        setHasMore(data.data.hasMore);
        setError("");
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(getErrorMessage(err, "Unable to load previous matches."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page]);
  return (
    <section className="container max-w-xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold">Previous matches</h1>
      <p className="text-base-content/70 mt-2">
        People you previously matched with and later unmatched.
      </p>
      {loading ? (
        <p className="mt-6">Loading…</p>
      ) : error ? (
        <div className="mt-6" role="alert">
          {error}{" "}
          <Link to="/premium" className="link link-primary">
            Explore plans
          </Link>
        </div>
      ) : matches.length ? (
        <ul className="mt-6 space-y-3">
          {matches.map(({ user, unmatchedAt }) => (
            <li
              key={user._id}
              className="flex items-center gap-4 rounded-xl bg-base-200 p-4"
            >
              <img
                src={user.photoUrl || DEFAULT_PROFILE_PHOTO}
                alt=""
                className="w-12 h-12 rounded-full object-cover"
              />
              <div>
                <strong>
                  {user.firstName} {user.lastName}
                </strong>
                <p className="text-sm text-base-content/70">
                  Unmatched {new Date(unmatchedAt).toLocaleDateString()}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6">You have no previous matches yet.</p>
      )}
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          className="btn btn-sm"
          disabled={page === 1}
          onClick={() => {
            setLoading(true);
            setPage(page - 1);
          }}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-sm"
          disabled={!hasMore}
          onClick={() => {
            setLoading(true);
            setPage(page + 1);
          }}
        >
          Next
        </button>
      </div>
    </section>
  );
}
