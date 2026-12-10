import { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../utils/constants";

export default function LanguageSelector({ selected, onChange }) {
  const [languages, setLanguages] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("loading");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(`${API_BASE_URL}/languages`, {
        withCredentials: true,
        signal: controller.signal,
      })
      .then((response) => {
        setLanguages(response.data.data);
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [retry]);
  const filtered = languages.filter((language) =>
    language.toLowerCase().includes(search.toLowerCase().trim()),
  );
  return (
    <div className="language-selector">
      <p className="text-sm text-base-content/70">
        Choose up to 5 languages · {selected.length}/5 selected
      </p>
      {status === "loading" && <p role="status">Loading languages…</p>}
      {status === "error" && (
        <p role="alert">
          Couldn’t load languages.{" "}
          <button
            type="button"
            className="link link-primary"
            onClick={() => {
              setStatus("loading");
              setRetry((value) => value + 1);
            }}
          >
            Try again
          </button>
        </p>
      )}
      {status === "ready" && (
        <>
          <input
            type="search"
            className="input input-bordered input-sm w-full"
            aria-label="Search languages"
            placeholder="Search languages"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="language-selector__options">
            {filtered.map((language) => (
              <label key={language} className="language-selector__option">
                <span>{language}</span>
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary checkbox-sm"
                  checked={selected.includes(language)}
                  disabled={
                    !selected.includes(language) && selected.length >= 5
                  }
                  onChange={() =>
                    onChange(
                      selected.includes(language)
                        ? selected.filter((item) => item !== language)
                        : [...selected, language],
                    )
                  }
                />
              </label>
            ))}
            {!filtered.length && <p className="text-sm">No languages found.</p>}
          </div>
        </>
      )}
    </div>
  );
}
