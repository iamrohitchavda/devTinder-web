import { getErrorMessage } from "../../utils/errorMessage";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../../utils/constants";

const choices = [
  "Strongly disagree",
  "Disagree",
  "Neutral",
  "Agree",
  "Strongly agree",
];
export default function Personality() {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [shareTraits, setShareTraits] = useState(false);
  const [message, setMessage] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(`${API_BASE_URL}/ai/personality`, {
        withCredentials: true,
        signal: controller.signal,
      })
      .then(({ data }) => {
        setQuestions(data.data.questions);
        setAnswers(data.data.answers);
        setShareTraits(data.data.shareTraits);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setMessage("Unable to load the questionnaire.");
      });
    return () => controller.abort();
  }, []);
  const save = async () => {
    setBusy(true);
    setMessage("");
    try {
      await axios.put(
        `${API_BASE_URL}/ai/personality`,
        { answers, shareTraits },
        { withCredentials: true },
      );
      setMessage("Your answers are saved.");
      setSummary("");
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to save your answers."));
    } finally {
      setBusy(false);
    }
  };
  const summarize = async () => {
    setBusy(true);
    setMessage("");
    try {
      const response = await axios.post(
        `${API_BASE_URL}/ai/suggestions`,
        { type: "summary" },
        { withCredentials: true },
      );
      setSummary(response.data.data.text);
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to generate a summary."));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!window.confirm("Delete your personality answers?")) return;
    setBusy(true);
    try {
      await axios.delete(`${API_BASE_URL}/ai/personality`, {
        withCredentials: true,
      });
      setAnswers([]);
      setShareTraits(false);
      setSummary("");
      setMessage("Your answers have been deleted.");
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to delete your answers."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="container max-w-2xl mx-auto px-4 py-10 mb-20">
      <Link to="/profile" className="link link-primary text-sm">
        ← My profile
      </Link>
      <h1 className="text-3xl font-bold mt-5">Personality preferences</h1>
      <p className="mt-3 text-base-content/75">
        An optional reflection on your preferences, not a personality diagnosis
        or compatibility score. Your answers stay private.
      </p>
      <div className="mt-8 space-y-6">
        {questions.map((question, index) => (
          <fieldset
            key={question}
            className="rounded-xl border border-base-300 p-4"
          >
            <legend className="font-semibold px-1">
              {index + 1}. {question}
            </legend>
            <div className="flex flex-wrap gap-2 mt-2">
              {choices.map((choice, value) => (
                <label
                  key={choice}
                  className={`btn btn-sm ${answers[index] === value + 1 ? "btn-primary" : "btn-outline"}`}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name={`question-${index}`}
                    checked={answers[index] === value + 1}
                    onChange={() =>
                      setAnswers((current) => {
                        const next = [...current];
                        next[index] = value + 1;
                        return next;
                      })
                    }
                  />
                  {choice}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <label className="flex items-start gap-3 mt-6">
        <input
          type="checkbox"
          className="checkbox checkbox-primary"
          checked={shareTraits}
          onChange={(event) => setShareTraits(event.target.checked)}
        />
        <span>
          Allow people who can discover me and my matches to use my derived
          traits to be sent to the configured AI provider (Groq or OpenAI) for
          an AI explanation when they request one. My individual answers remain
          private.
        </span>
      </label>
      <p className="text-sm text-base-content/65 mt-4">
        Save your answers before requesting a summary. When you request an AI
        summary, your derived traits are sent to the configured AI provider
        (Groq or OpenAI). Suggestions may be inaccurate and are never sent to a
        match automatically.
      </p>
      {message && (
        <p role="status" className="mt-4">
          {message}
        </p>
      )}
      {summary && (
        <div className="mt-4 rounded-xl bg-base-200 p-4 whitespace-pre-wrap">
          {summary}
        </div>
      )}
      <div className="flex flex-wrap gap-3 mt-6">
        <button
          type="button"
          className="btn btn-primary"
          disabled={
            busy ||
            questions.length !== 8 ||
            answers.filter(Number.isInteger).length !== 8
          }
          onClick={save}
        >
          Save answers
        </button>
        <button
          type="button"
          className="btn btn-outline"
          disabled={busy}
          onClick={summarize}
        >
          Generate AI summary
        </button>
        <button
          type="button"
          className="btn btn-ghost text-error"
          disabled={busy || !answers.length}
          onClick={remove}
        >
          Delete answers
        </button>
      </div>
    </section>
  );
}
