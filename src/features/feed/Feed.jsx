import { getErrorMessage } from "../../utils/errorMessage";
import axios from "axios";
import { addFeed, setError, setLoading } from "../../utils/feedSlice";
import { useDispatch, useSelector } from "react-redux";
import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { API_BASE_URL } from "../../utils/constants";
import UserCard from "../../components/UserCard";
import Loader from "../../components/Loader";
import Modal from "../../components/Modal";

const Feed = () => {
  const { data: feed, loading, error } = useSelector((state) => state.feed);
  const user = useSelector((state) => state.user.data);
  const { locationState, radius, languages, includeOthers } =
    useOutletContext();
  const [hasMore, setHasMore] = useState(false);
  const languageKey = languages.join(",");
  const [refresh, setRefresh] = useState(0);
  const [premiumFeature, setPremiumFeature] = useState("");
  const [featureMessage, setFeatureMessage] = useState("");
  const [undoing, setUndoing] = useState(false);
  const isPremium =
    ["gold", "platinum"].includes(user?.membershipPlan) &&
    new Date(user?.membershipExpiresAt) > new Date();
  const undo = async () => {
    if (!isPremium) {
      setPremiumFeature("Undo last swipe");
      return;
    }
    setUndoing(true);
    setFeatureMessage("");
    try {
      const response = await axios.post(
        `${API_BASE_URL}/swipes/undo`,
        {},
        { withCredentials: true },
      );
      setFeatureMessage(
        `Swipe undone. ${response.data.data.remaining} undo(s) remaining today (UTC).`,
      );
      setRefresh((value) => value + 1);
    } catch (error) {
      setFeatureMessage(getErrorMessage(error, "Unable to undo this swipe."));
    } finally {
      setUndoing(false);
    }
  };
  const dispatch = useDispatch();
  const longitude = user?.geoLocation?.coordinates?.[0];
  const latitude = user?.geoLocation?.coordinates?.[1];

  useEffect(() => {
    if (locationState.status !== "ready") return;
    const controller = new AbortController();
    const getFeed = async () => {
      dispatch(setLoading(true));
      try {
        const response = await axios.get(`${API_BASE_URL}/feed`, {
          withCredentials: true,
          signal: controller.signal,
        });
        setHasMore(response.data.data.length === 10);
        dispatch(addFeed(response.data.data));
      } catch (error) {
        if (!controller.signal.aborted)
          dispatch(setError(getErrorMessage(error, "Unable to load the feed")));
      }
    };
    getFeed();
    return () => controller.abort();
  }, [
    dispatch,
    radius,
    languageKey,
    includeOthers,
    refresh,
    user?._id,
    longitude,
    latitude,
    locationState.status,
  ]);

  return (
    <div className="flex flex-col items-center w-full px-4 my-6 sm:my-10">
      <div className="feed-intro">
        <h1>Find the person your next idea needs.</h1>
        <p>One thoughtful introduction at a time.</p>
      </div>
      <div
        className="flex justify-center gap-3 mb-6"
        aria-label="Premium discovery features"
      >
        <button
          type="button"
          className="btn btn-outline btn-circle"
          disabled={undoing}
          onClick={undo}
          aria-label="Undo last swipe"
          title="Undo last swipe"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10a6 6 0 0 1 0 12h-2" />
          </svg>
        </button>
        {isPremium ? (
          <Link
            to="/matches/history"
            className="btn btn-outline btn-circle"
            aria-label="Previous matches"
            title="Previous matches"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5M12 7v5l3 2" />
            </svg>
          </Link>
        ) : (
          <button
            type="button"
            className="btn btn-outline btn-circle"
            onClick={() => setPremiumFeature("Previous matches")}
            aria-label="Previous matches"
            title="Previous matches"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5M12 7v5l3 2" />
            </svg>
          </button>
        )}
      </div>
      {featureMessage && (
        <div role="status" className="mb-4 text-center text-sm">
          {featureMessage}{" "}
          {user?.membershipPlan === "gold" && (
            <Link to="/premium" className="link link-primary">
              See Platinum
            </Link>
          )}
        </div>
      )}
      {premiumFeature && (
        <Modal title="Upgrade to unlock" onClose={() => setPremiumFeature("")}>
          <p className="mt-4 text-sm leading-relaxed text-base-content/80">
            {premiumFeature} is available with Gold or Platinum. Subscriptions
            and add-ons are coming soon and cannot be purchased yet.
          </p>
          <Link
            to="/premium"
            className="btn btn-primary mt-6 w-full"
            onClick={() => setPremiumFeature("")}
          >
            Explore plans
          </Link>
        </Modal>
      )}
      {locationState.status === "loading" ? (
        <p role="status">{locationState.message}</p>
      ) : locationState.status === "error" ? (
        <p>Allow location access to see nearby profiles.</p>
      ) : loading ? (
        <Loader />
      ) : error ? (
        <div role="alert" className="text-center">
          <p className="text-error">{error}</p>
          <button
            type="button"
            className="btn btn-outline btn-sm mt-3"
            onClick={() => setRefresh((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      ) : feed.length ? (
        <UserCard key={feed[0]._id} user={feed[0]} />
      ) : (
        <div className="text-center">
          <p>
            {hasMore
              ? "Ready to see more profiles?"
              : `No more profiles found${radius ? " within this distance" : ""}.`}
          </p>
          <button
            className="btn btn-outline btn-sm mt-3"
            onClick={() => setRefresh((value) => value + 1)}
          >
            {hasMore ? "Show more profiles" : "Try again"}
          </button>
        </div>
      )}
    </div>
  );
};

export default Feed;
