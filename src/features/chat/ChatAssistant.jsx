import FormattedAiText from "../../components/FormattedAiText";
import { getErrorMessage } from "../../utils/errorMessage";
import { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../../utils/constants";

export default function ChatAssistant({ receiverId, draft }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const suggest = async (type) => {
    setBusy(true);
    setError("");
    setResult("");
    try {
      const response = await axios.post(
        `${API_BASE_URL}/ai/suggestions`,
        { type, receiverId, ...(type === "rephrase" ? { text: draft } : {}) },
        { withCredentials: true },
      );
      setResult(response.data.data.text);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to generate a suggestion."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="shrink-0">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="chat-assistant-panel"
      >
        AI
      </button>
      {open && (
        <div
          id="chat-assistant-panel"
          role="region"
          aria-label="Chat assistant"
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
          className="absolute bottom-full left-4 right-4 sm:left-auto sm:w-[min(24rem,calc(100%-2rem))] mb-3 max-h-[min(60vh,24rem)] overflow-y-auto rounded-xl border border-base-300 bg-base-100 p-4 shadow-xl z-30"
        >
          <div className="flex justify-between">
            <h2 className="font-bold">Chat assistant</h2>
            <button
              type="button"
              aria-label="Close assistant"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>
          <p className="text-xs text-base-content/70 mt-2">
            A request sends the relevant shared traits, interests, or your draft
            to the configured AI provider (Groq or OpenAI). Suggestions may be
            inaccurate and are never sent automatically.
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              type="button"
              className="btn btn-outline btn-xs"
              disabled={busy}
              onClick={() => suggest("icebreaker")}
            >
              Icebreakers
            </button>
            <button
              type="button"
              className="btn btn-outline btn-xs"
              disabled={busy}
              onClick={() => suggest("match")}
            >
              Why we might click
            </button>
            <button
              type="button"
              className="btn btn-outline btn-xs"
              disabled={busy || !draft.trim() || draft.length > 1000}
              onClick={() => suggest("rephrase")}
            >
              Review my draft
            </button>
          </div>
          <p className="text-xs text-base-content/60 mt-2">
            Draft review supports up to 1,000 characters.{" "}
            <Link className="link" to="/profile/personality">
              Personality preferences
            </Link>
          </p>
          {busy && (
            <p className="mt-3 text-sm" role="status">
              Generating…
            </p>
          )}
          {error && (
            <p className="mt-3 text-sm text-error" role="alert">
              {error}
            </p>
          )}
          {result && <FormattedAiText text={result} />}
        </div>
      )}
    </div>
  );
}
