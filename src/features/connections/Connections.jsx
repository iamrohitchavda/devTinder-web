import { useEffect, useState } from "react";
import { API_BASE_URL } from "../../utils/constants";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import { addConnections, setError } from "../../utils/connectionSlice";
import { Link } from "react-router-dom";
import Loader from "../../components/Loader";
import ProfileInspector from "../../components/ProfileInspector";
import { showToast } from "../../utils/toastSlice";
import { getErrorMessage } from "../../utils/errorMessage";
import { createSocketConnection } from "../../utils/socket";

const Connections = () => {
  const dispatch = useDispatch();
  const [selectedId, setSelectedId] = useState(null);
  const {
    data: connections,
    loading,
    error,
  } = useSelector((state) => state.connection);

  useEffect(() => {
    let active = true;
    let requestNumber = 0;
    const fetchConnections = async () => {
      const request = ++requestNumber;
      try {
        const res = await axios.get(`${API_BASE_URL}/user/connections`, {
          withCredentials: true,
        });
        if (active && request === requestNumber)
          dispatch(addConnections(res.data.data));
      } catch (error) {
        if (active && request === requestNumber)
          dispatch(
            setError(getErrorMessage(error, "Unable to load connections")),
          );
      }
    };
    const socket = createSocketConnection();
    socket.on("unread-changed", fetchConnections);
    socket.on("connection-unmatched", fetchConnections);
    socket.on("connect", fetchConnections);
    fetchConnections();
    return () => {
      active = false;
      socket.off("unread-changed", fetchConnections);
      socket.off("connection-unmatched", fetchConnections);
      socket.off("connect", fetchConnections);
    };
  }, [dispatch]);

  const unmatch = async (connection) => {
    if (
      !window.confirm(
        `Unmatch ${connection.firstName}? Your chat history will be permanently deleted for both of you.`,
      )
    )
      return;
    try {
      await axios.delete(`${API_BASE_URL}/user/connections/${connection._id}`, {
        withCredentials: true,
      });
      dispatch(
        addConnections(
          connections.filter((item) => item._id !== connection._id),
        ),
      );
    } catch (error) {
      dispatch(
        showToast({
          type: "error",
          message: getErrorMessage(
            error,
            "Unable to unmatch. Please try again.",
          ),
        }),
      );
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader />
      </div>
    );
  }

  if (!connections) {
    return null;
  }

  if (error) {
    return <p className="text-center text-error my-10">{error}</p>;
  }

  if (connections.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center my-20 animate-fade-in px-4 text-center">
        <div className="w-24 h-24 bg-base-200 rounded-full flex items-center justify-center mb-6">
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
        <h1 className="font-extrabold text-3xl mb-2 text-base-content">
          No Connections Yet
        </h1>
        <p className="text-base-content/60">
          Start exploring the feed and making connections!
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-7xl animate-fade-in px-4 py-8">
      <div className="text-center mb-10">
        <p className="page-kicker">YOUR CIRCLE</p>
        <h1 className="page-heading">Your Connections</h1>
        <p className="page-subheading">Developers you've matched with.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {connections.map((connection, index) => {
          const { firstName, lastName, bio, skills, age, gender, photoUrl } =
            connection;

          return (
            <div
              key={connection._id}
              className="modern-card flex flex-col p-6 hover:-translate-y-1 transition-transform animate-slide-up bg-base-100 shadow-xl cursor-pointer"
              style={{ animationDelay: `${index * 50}ms` }}
              onClick={(event) => {
                if (!event.target.closest("a, button"))
                  setSelectedId(connection._id);
              }}
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border-2 border-primary/20 bg-base-200">
                  <img
                    src={
                      photoUrl ||
                      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80"
                    }
                    alt={`${firstName} ${lastName}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h2 className="text-xl font-bold leading-tight">
                    <button
                      type="button"
                      className="text-left hover:underline focus-visible:underline"
                      onClick={() => setSelectedId(connection._id)}
                      aria-label={`View ${firstName} ${lastName || ""}'s profile`}
                    >
                      {firstName} {lastName}
                    </button>
                  </h2>
                  <p className="text-xs text-base-content/60 mt-1">
                    View profile
                  </p>
                  <p className="text-sm text-base-content/60 capitalize mt-0.5">
                    {age ? `${age} yrs` : ""} {gender ? `• ${gender}` : ""}
                  </p>
                </div>
                {connection.unreadCount > 0 && (
                  <span
                    className="badge badge-primary ml-auto shrink-0"
                    aria-label={`${connection.unreadCount} unread messages`}
                  >
                    {connection.unreadCount > 9 ? "9+" : connection.unreadCount}
                  </span>
                )}
              </div>

              {bio && (
                <p className="text-sm text-base-content/80 line-clamp-3 mb-4 grow relative">
                  <span className="absolute -left-1 -top-1 text-2xl text-primary/20 font-serif leading-none">
                    "
                  </span>
                  <span className="pl-4 italic">{bio}</span>
                </p>
              )}

              {skills && skills.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-auto pt-4 border-t border-base-200/50">
                  {skills.slice(0, 3).map((skill, i) => (
                    <span
                      key={i}
                      className="text-xs font-semibold px-2 py-1 bg-base-200 text-base-content rounded-md"
                    >
                      {skill}
                    </span>
                  ))}
                  {skills.length > 3 && (
                    <span className="text-xs font-medium px-2 py-1 bg-base-200/50 text-base-content/60 rounded-md">
                      +{skills.length - 3} more
                    </span>
                  )}
                </div>
              )}

              {(connection.collaborationRoles?.length > 0 ||
                connection.availability?.length > 0) && (
                <div className="profile-signal mt-4">
                  {connection.collaborationRoles?.map((role) => (
                    <span key={role}>role/{role}</span>
                  ))}
                  {connection.availability?.map((option) => (
                    <span key={option}>open:{option}</span>
                  ))}
                </div>
              )}

              {(connection.githubUrl ||
                connection.portfolioUrl ||
                connection.projects?.length > 0) && (
                <div className="project-links mt-4">
                  {connection.projects?.slice(0, 2).map((project) => (
                    <a
                      key={`${project.title}-${project.url}`}
                      href={project.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      ↗ {project.title}
                    </a>
                  ))}
                  {connection.githubUrl && (
                    <a
                      href={connection.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      GitHub
                    </a>
                  )}
                  {connection.portfolioUrl && (
                    <a
                      href={connection.portfolioUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Portfolio
                    </a>
                  )}
                </div>
              )}

              <button
                type="button"
                className="btn btn-ghost btn-sm mt-3 text-error"
                onClick={() => unmatch(connection)}
              >
                Unmatch
              </button>
              <Link
                to={`/chat/${connection._id}`}
                state={{ receiver: connection }}
              >
                <span className="btn btn-outline btn-sm w-full mt-4 rounded-full hover:bg-primary hover:text-white hover:border-primary transition-colors">
                  Open chat
                </span>
              </Link>
            </div>
          );
        })}
      </div>
      {selectedId &&
        connections.some((connection) => connection._id === selectedId) && (
          <ProfileInspector
            user={connections.find(
              (connection) => connection._id === selectedId,
            )}
            onClose={() => setSelectedId(null)}
          />
        )}
    </div>
  );
};

export default Connections;
