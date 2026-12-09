import axios from "axios";
import { addFeed, setError, setLoading } from "../../utils/feedSlice";
import { useDispatch, useSelector } from "react-redux";
import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { API_BASE_URL } from "../../utils/constants";
import UserCard from "../../components/UserCard";
import Loader from "../../components/Loader";

const Feed = () => {
  const { data: feed, loading, error } = useSelector((state) => state.feed);
  const user = useSelector((state) => state.user.data);
  const { locationState, radius } = useOutletContext();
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
      setFeatureMessage(
        error.response?.data?.message || "Unable to undo this swipe.",
      );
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
          params: radius ? { radius } : {},
          signal: controller.signal,
        });
        dispatch(addFeed(response.data.data));
      } catch (error) {
        if (!controller.signal.aborted)
          dispatch(
            setError(
              error.response?.data?.message || "Unable to load the feed",
            ),
          );
      }
    };
    getFeed();
    return () => controller.abort();
  }, [
    dispatch,
    radius,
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
        className="flex flex-wrap justify-center gap-3 mb-6"
        aria-label="Premium discovery features"
      >
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={undoing}
          onClick={undo}
        >
          Undo last swipe <span className="badge badge-sm">Premium</span>
        </button>
        {isPremium ? (
          <Link to="/matches/history" className="btn btn-outline btn-sm">
            Previous matches
          </Link>
        ) : (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setPremiumFeature("Previous matches")}
          >
            Previous matches <span className="badge badge-sm">Premium</span>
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
        <div
          className="w-full max-w-sm mb-6 rounded-xl border border-primary/30 bg-base-200 p-4"
          role="status"
        >
          <div className="flex justify-between gap-4">
            <h2 className="font-bold">{premiumFeature}</h2>
            <button
              type="button"
              aria-label="Close premium information"
              onClick={() => setPremiumFeature("")}
            >
              ×
            </button>
          </div>
          <p className="mt-2 text-sm text-base-content/75">
            This premium feature is coming soon. Subscriptions and add-ons are
            not available to purchase yet.
          </p>
          <Link to="/premium" className="btn btn-primary btn-sm mt-3">
            Explore plans
          </Link>
        </div>
      )}
      {locationState.status === "loading" ? (
        <p role="status">{locationState.message}</p>
      ) : locationState.status === "error" ? (
        <p>Allow location access to see nearby profiles.</p>
      ) : loading ? (
        <Loader />
      ) : error ? (
        <p role="alert" className="text-error">
          {error}
        </p>
      ) : feed.length ? (
        <UserCard user={feed[0]} />
      ) : (
        <div className="text-center">
          <p>No more profiles found{radius ? " within this distance" : ""}.</p>
          <button
            className="btn btn-outline btn-sm mt-3"
            onClick={() => setRefresh((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
};

export default Feed;
