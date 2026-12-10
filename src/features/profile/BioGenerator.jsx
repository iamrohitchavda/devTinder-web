import { useEffect, useRef, useState } from "react";
import axios from "axios";
import Modal from "../../components/Modal";
import { API_BASE_URL } from "../../utils/constants";
import { getErrorMessage } from "../../utils/errorMessage";

const QUESTIONS = [
  {
    key: "interests",
    label: "What do you enjoy doing?",
    placeholder: "e.g. weekend hikes, cooking and live music",
  },
  {
    key: "personality",
    label: "How would you describe yourself?",
    placeholder: "e.g. curious, calm and always up for a laugh",
  },
  {
    key: "lookingFor",
    label: "What are you looking for?",
    placeholder: "e.g. a genuine connection and someone to explore with",
  },
];

export default function BioGenerator({ onClose, onUse }) {
  const [answers, setAnswers] = useState({
    interests: "",
    personality: "",
    lookingFor: "",
    tone: "warm",
  });
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const requestRef = useRef(null);
  useEffect(() => () => requestRef.current?.abort(), []);
  const updateAnswer = (key, value) => {
    setAnswers((current) => ({ ...current, [key]: value }));
    setResult("");
    setError("");
  };
  const generate = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (QUESTIONS.some(({ key }) => !answers[key].trim())) {
      setError("Please answer all three questions.");
      return;
    }
    const controller = new AbortController();
    requestRef.current = controller;
    setBusy(true);
    setError("");
    setResult("");
    try {
      const response = await axios.post(
        `${API_BASE_URL}/ai/suggestions`,
        { type: "bio", answers },
        { withCredentials: true, signal: controller.signal },
      );
      if (!controller.signal.aborted) setResult(response.data.data.text);
    } catch (err) {
      if (!controller.signal.aborted)
        setError(
          getErrorMessage(err, "Unable to generate a bio. Please try again."),
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };
  return (
    <Modal title="Write a bio with AI" onClose={onClose}>
      <p className="mt-2 text-sm text-base-content/70">
        Tell us a little about yourself. Your answers are sent to the configured
        AI provider to create a suggestion.
      </p>
      <form onSubmit={generate} className="mt-4 space-y-4">
        {QUESTIONS.map(({ key, label, placeholder }) => (
          <div key={key}>
            <label
              htmlFor={`bio-generator-${key}`}
              className="block text-sm font-semibold mb-1"
            >
              {label}
            </label>
            <textarea
              id={`bio-generator-${key}`}
              className="textarea textarea-bordered w-full min-h-16"
              placeholder={placeholder}
              maxLength={200}
              value={answers[key]}
              disabled={busy}
              onChange={(event) => updateAnswer(key, event.target.value)}
            />
          </div>
        ))}
        <div>
          <label
            htmlFor="bio-generator-tone"
            className="block text-sm font-semibold mb-1"
          >
            Choose a tone
          </label>
          <select
            id="bio-generator-tone"
            className="select select-bordered w-full"
            value={answers.tone}
            disabled={busy}
            onChange={(event) => updateAnswer("tone", event.target.value)}
          >
            <option value="warm">Warm</option>
            <option value="playful">Playful</option>
            <option value="straightforward">Straightforward</option>
          </select>
        </div>
        {error && (
          <p role="alert" className="text-error text-sm">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="btn btn-outline w-full"
        >
          {busy
            ? "Writing your bio…"
            : result
              ? "Generate another"
              : "Generate bio"}
        </button>
      </form>
      {result && (
        <div className="mt-5 border-t border-base-300 pt-4">
          <h3 className="font-semibold">Your suggested bio</h3>
          <p className="mt-2 text-sm whitespace-pre-wrap leading-relaxed">
            {result}
          </p>
          <p className="mt-2 text-xs text-base-content/60">
            Review and edit it before saving your profile.
          </p>
          <button
            type="button"
            className="btn btn-primary mt-4 w-full"
            onClick={() => onUse(result)}
          >
            Use this bio
          </button>
        </div>
      )}
    </Modal>
  );
}
