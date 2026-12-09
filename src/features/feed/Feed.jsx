import axios from "axios";
import { addFeed, setError, setLoading } from "../../utils/feedSlice";
import { useDispatch, useSelector } from "react-redux";
import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { API_BASE_URL } from "../../utils/constants";
import UserCard from "../../components/UserCard";
import Loader from "../../components/Loader";

const Feed = () => {
  const { data: feed, loading, error } = useSelector((state) => state.feed);
  const user = useSelector((state) => state.user.data);
  const { locationState, radius } = useOutletContext();
  const [refresh, setRefresh] = useState(0);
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
