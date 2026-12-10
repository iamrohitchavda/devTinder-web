import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import LanguageSelector from "./LanguageSelector";
import { getErrorMessage } from "../utils/errorMessage";
import { DesktopNavigation } from "./AppNavigation";

export const Navbar = ({
  radius,
  languages,
  includeOthers,
  savePreferences,
}) => {
  const user = useSelector((state) => state.user.data);
  const [open, setOpen] = useState(false);
  const [languagesOpen, setLanguagesOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [draft, setDraft] = useState({ radius, languages, includeOthers });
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
                onClick={() => {
                  if (!open) {
                    setDraft({ radius, languages, includeOthers });
                    setSaveError("");
                  }
                  setOpen(!open);
                }}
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
                        {draft.radius} <small>km</small>
                      </span>
                    </div>
                    <div className="distance-filter__options">
                      {[10, 25, 50, 100, 250, 500].map((distance) => (
                        <label
                          key={distance}
                          className={`distance-filter__option ${draft.radius === String(distance) ? "distance-filter__option--active" : ""}`}
                        >
                          <input
                            type="radio"
                            name="discovery-radius"
                            value={distance}
                            checked={draft.radius === String(distance)}
                            onChange={(event) =>
                              setDraft((current) => ({
                                ...current,
                                radius: event.target.value,
                              }))
                            }
                          />
                          <span>{distance} km</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="language-filter">
                    <button
                      type="button"
                      className="language-filter__heading"
                      aria-expanded={languagesOpen}
                      aria-controls="language-filter-options"
                      onClick={() => setLanguagesOpen(!languagesOpen)}
                    >
                      <span>
                        <strong>Languages they know</strong>
                        <small>
                          {draft.languages.length
                            ? `${draft.languages.length} selected`
                            : "Any language"}
                        </small>
                      </span>
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        style={{
                          transform: languagesOpen
                            ? "rotate(180deg)"
                            : undefined,
                        }}
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                    {languagesOpen && (
                      <div id="language-filter-options">
                        <LanguageSelector
                          selected={draft.languages}
                          onChange={(next) =>
                            setDraft((current) => ({
                              ...current,
                              languages: next,
                            }))
                          }
                        />
                        <label className="language-filter__fallback">
                          <input
                            type="checkbox"
                            className="checkbox checkbox-primary checkbox-sm"
                            checked={draft.includeOthers}
                            onChange={(event) =>
                              setDraft((current) => ({
                                ...current,
                                includeOthers: event.target.checked,
                              }))
                            }
                          />{" "}
                          <span>
                            Show me relevant people outside my selection
                          </span>
                        </label>
                        <p className="text-xs text-base-content/60 mt-2">
                          We compare your selected languages with other people’s
                          preferences. Your distance filter still applies.
                        </p>
                      </div>
                    )}
                  </div>
                  {saveError && (
                    <p role="alert" className="text-error text-sm mt-3">
                      {saveError}
                    </p>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm w-full mt-4"
                    disabled={saving}
                    onClick={async () => {
                      setSaving(true);
                      setSaveError("");
                      try {
                        await savePreferences(draft);
                        setOpen(false);
                        navigate("/");
                      } catch (error) {
                        setSaveError(
                          getErrorMessage(
                            error,
                            "Could not save preferences. Please try again.",
                          ),
                        );
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    {saving ? "Saving…" : "Save preferences"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
