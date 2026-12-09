import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { DesktopNavigation } from "./AppNavigation";

export const Navbar = ({ radius, setRadius }) => {
  const user = useSelector((state) => state.user.data);
  const [open, setOpen] = useState(false);
  const filterRef = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    const close = (event) => {
      if (!filterRef.current?.contains(event.target)) setOpen(false);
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
  return (
    <div className="navbar glass-nav sticky top-0 z-50 px-2 sm:px-6 shadow-sm text-base-content">
      <div className="flex-1">
        <Link
          to={user ? "/" : "/login"}
          className="btn btn-ghost text-xl font-extrabold tracking-[-0.06em]"
        >
          DevTinder<span className="text-primary">·</span>
        </Link>
      </div>
      {user && (
        <>
          <DesktopNavigation />
          <div className="flex-1 flex justify-end">
            <div className="filter-anchor" ref={filterRef}>
              <button
                type="button"
                className="btn btn-ghost btn-circle"
                aria-label="Discovery filters"
                aria-expanded={open}
                aria-controls="discovery-filters"
                onClick={() => setOpen(!open)}
              >
                <svg
                  width="23"
                  height="23"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h10m4 0h2M4 17h2m4 0h10" />
                  <circle cx="16" cy="7" r="2" />
                  <circle cx="8" cy="17" r="2" />
                </svg>
              </button>
              {open && (
                <div id="discovery-filters" className="filter-popover">
                  <fieldset aria-label="Discovery distance">
                    <div className="distance-filter__heading">
                      <div>
                        <p className="distance-filter__title">
                          Discovery distance
                        </p>
                        <p>From your current location</p>
                      </div>
                      <span className="distance-filter__value">
                        {radius} <small>km</small>
                      </span>
                    </div>
                    <div className="distance-filter__options">
                      {[10, 25, 50, 100, 250, 500].map((distance) => (
                        <label
                          key={distance}
                          className={`distance-filter__option ${radius === String(distance) ? "distance-filter__option--active" : ""}`}
                        >
                          <input
                            type="radio"
                            name="discovery-radius"
                            value={distance}
                            checked={radius === String(distance)}
                            onChange={(event) => {
                              setRadius(event.target.value);
                              navigate("/");
                            }}
                          />
                          <span>{distance} km</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
