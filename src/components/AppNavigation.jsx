import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { API_BASE_URL, DEFAULT_PROFILE_PHOTO } from "../utils/constants";
import { removeUser } from "../utils/userSlice";
import { removeFeed } from "../utils/feedSlice";
import { removeConnections } from "../utils/connectionSlice";
import { hideToast, showToast } from "../utils/toastSlice";
import { getErrorMessage } from "../utils/errorMessage";
import { createSocketConnection } from "../utils/socket";

const ProfileMenu = ({ variant }) => {
  const user = useSelector((state) => state.user.data);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const close = (event) => {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await axios.post(`${API_BASE_URL}/logout`, {}, { withCredentials: true });
      createSocketConnection().disconnect();
    } catch (error) {
      dispatch(
        showToast({
          type: "error",
          message: getErrorMessage(
            error,
            "Unable to log out. Please try again.",
          ),
        }),
      );
      return;
    }
    dispatch(removeUser());
    dispatch(removeFeed());
    dispatch(removeConnections());
    dispatch(hideToast());
    setOpen(false);
    navigate("/login");
  };

  return (
    <div ref={menuRef} className={`${variant}__profile`}>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`${variant}__item ${location.pathname.startsWith("/profile") || location.pathname === "/premium" ? `${variant}__item--active` : ""}`}
      >
        <img
          className="navigation-avatar"
          src={user?.photoUrl || DEFAULT_PROFILE_PHOTO}
          alt=""
        />
        <span>Profile</span>
      </button>
      {open && (
        <div className="profile-menu">
          <Link
            to="/profile"
            onClick={() => setOpen(false)}
            className="profile-menu__link"
          >
            My profile
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="profile-menu__link profile-menu__logout"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
};

const NavigationItems = ({ variant }) => {
  const { pathname } = useLocation();
  return (
    <>
      <ProfileMenu variant={variant} />
      <NavLink
        to="/events"
        className={({ isActive }) =>
          `${variant}__item ${isActive ? `${variant}__item--active` : ""}`
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 18h2" />
        </svg>
        <span>Events</span>
      </NavLink>
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          `${variant}__item ${isActive ? `${variant}__item--active` : ""}`
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2m12-12a4 4 0 11-8 0 4 4 0 018 0zm4 12v-2a4 4 0 00-3-3.87M17 5.13a4 4 0 010 7.75" />
        </svg>
        <span>People</span>
      </NavLink>
      <NavLink
        to="/connections"
        className={({ isActive }) =>
          `${variant}__item ${isActive || pathname.startsWith("/chat/") ? `${variant}__item--active` : ""}`
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M21 11.5a8.4 8.4 0 01-9 8.5 9.2 9.2 0 01-3.6-.75L3 21l1.65-4.3A8.1 8.1 0 013 11.5 8.4 8.4 0 019-8.5 8.4 8.4 0 019 8.5z" />
        </svg>
        <span>Chat</span>
      </NavLink>
    </>
  );
};

export const DesktopNavigation = () => (
  <nav className="desktop-navigation" aria-label="Main navigation">
    <NavigationItems variant="desktop-navigation" />
  </nav>
);
export const MobileNavigation = () => (
  <nav className="mobile-navigation" aria-label="Mobile navigation">
    <NavigationItems variant="mobile-navigation" />
  </nav>
);
