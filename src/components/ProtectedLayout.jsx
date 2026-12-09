import { Outlet, useNavigate } from "react-router-dom";
import { Navbar } from "./Navbar";
import Footer from "./Footer";
import axios from "axios";
import { API_BASE_URL } from "../utils/constants";
import { useDispatch, useSelector } from "react-redux";
import { addUser, setLoading, setError } from "../utils/userSlice";
import { useEffect, useState } from "react";
import Toast from "./Toast";
import Loader from "./Loader";

import { createSocketConnection } from "../utils/socket";
import MatchCelebration from "./MatchCelebration";
import { hideMatch, showMatch } from "../utils/matchSlice";
import { MobileNavigation } from "./AppNavigation";

const ProtectedLayout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { data: userData, loading } = useSelector((store) => store.user);
  const match = useSelector((store) => store.match.data);
  const [locationState, setLocationState] = useState({
    status: "loading",
    message: "Finding your current location…",
  });
  const [locationRetry, setLocationRetry] = useState(0);
  const [radius, setRadius] = useState("50");

  useEffect(() => {
    const fetchUser = async () => {
      if (userData) {
        dispatch(setLoading(false));
        return;
      }

      try {
        const res = await axios.get(API_BASE_URL + "/profile/view", {
          withCredentials: true,
        });
        dispatch(addUser(res.data.data));
      } catch (error) {
        const message =
          error.response?.data?.message || "Unable to load your session";
        dispatch(setError(message));
        if (error.response?.status === 401) navigate("/login");
      }
    };

    fetchUser();
  }, [dispatch, navigate, userData]);

  useEffect(() => {
    if (!userData) return;

    const socket = createSocketConnection();
    socket.emit("goOnline");
    const handleMatchCreated = (matchData) => dispatch(showMatch(matchData));
    socket.on("match-created", handleMatchCreated);

    return () => socket.off("match-created", handleMatchCreated);
  }, [dispatch, userData]);

  useEffect(() => {
    if (!userData?._id) return;
    if (!navigator.geolocation) {
      setLocationState({
        status: "error",
        message: "Your browser does not support location access.",
      });
      return;
    }
    let active = true;
    let inFlight = false;
    let pending = null;
    const update = async ({ coords }) => {
      if (!active) return;
      if (inFlight) {
        pending = { coords };
        return;
      }
      inFlight = true;
      try {
        const response = await axios.patch(
          `${API_BASE_URL}/profile/location`,
          { latitude: coords.latitude, longitude: coords.longitude },
          { withCredentials: true },
        );
        if (active) {
          dispatch(addUser(response.data.data));
          setLocationState({ status: "ready", message: "" });
        }
      } catch (error) {
        if (active)
          setLocationState({
            status: "error",
            message:
              error.response?.data?.message ||
              "Could not update your location. Please try again.",
          });
      } finally {
        inFlight = false;
        if (active && pending) {
          const next = pending;
          pending = null;
          update(next);
        }
      }
    };
    setLocationState({
      status: "loading",
      message: "Finding your current location…",
    });
    const watch = navigator.geolocation.watchPosition(
      update,
      (error) => {
        if (active)
          setLocationState({
            status: "error",
            message:
              error.code === 1
                ? "Allow location access in your browser settings to find nearby developers."
                : "Unable to get your current location. Please try again.",
          });
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 },
    );
    const refresh = () => {
      if (document.visibilityState === "visible")
        navigator.geolocation.getCurrentPosition(update, () => {}, {
          timeout: 15000,
          maximumAge: 0,
        });
    };
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      navigator.geolocation.clearWatch(watch);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [dispatch, userData?._id, locationRetry]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader />
      </div>
    );
  }

  return (
    <div className="app-shell flex flex-col min-h-screen">
      <Navbar radius={radius} setRadius={setRadius} />
      <main className="app-main grow flex flex-col">
        {locationState.status === "error" && (
          <div
            role="alert"
            className="mx-auto mt-4 rounded-lg bg-warning/15 p-3 text-sm"
          >
            {locationState.message}{" "}
            <button
              type="button"
              className="link link-primary ml-2"
              onClick={() => setLocationRetry((value) => value + 1)}
            >
              Try again
            </button>
          </div>
        )}
        <Outlet context={{ locationState, radius }} />
      </main>
      <Footer />
      <MobileNavigation />
      <Toast />
      <MatchCelebration match={match} onClose={() => dispatch(hideMatch())} />
    </div>
  );
};

export default ProtectedLayout;
