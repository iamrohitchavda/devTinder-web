import { useEffect } from "react";
import { DEFAULT_PROFILE_PHOTO } from "../utils/constants";
import { PROFILE_PROMPTS } from "../utils/profileCompletion";

const ProfileInspector = ({ user, onClose }) => {
  useEffect(() => {
    const closeOnEscape = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  if (!user) return null;

  const prompts = new Map(
    (user.profilePrompts || []).map(({ promptId, answer }) => [
      promptId,
      answer,
    ]),
  );

  return (
    <div
      className="profile-inspector"
      role="dialog"
      aria-modal="true"
      aria-label="Developer profile"
      onMouseDown={onClose}
      onClick={(event) => event.stopPropagation()}
    >
      <section
        className="profile-inspector__panel"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="profile-inspector__close"
          onClick={onClose}
          aria-label="Close profile"
        >
          ×
        </button>
        <div className="profile-inspector__hero">
          <img
            src={user.photoUrl || DEFAULT_PROFILE_PHOTO}
            alt={`${user.firstName}'s profile`}
          />
          <div>
            <p>DEVELOPER_PROFILE</p>
            <h2>
              {user.firstName} {user.lastName}
            </h2>
            {user.collaborationRoles?.length > 0 && (
              <span>
                {user.collaborationRoles.map((role) => `/${role}`).join(" ")}
              </span>
            )}
          </div>
        </div>

        <div className="profile-inspector__content">
          {(user.age || user.gender || user.availability?.length > 0) && (
            <div className="profile-inspector__facts">
              {user.age && <span>{user.age} years</span>}
              {user.gender && <span>{user.gender}</span>}
              {user.availability?.map((option) => (
                <span key={option}>open:{option}</span>
              ))}
            </div>
          )}

          {user.bio && <p className="profile-inspector__bio">{user.bio}</p>}

          {user.skills?.length > 0 && (
            <div className="profile-inspector__section">
              <span>STACK</span>
              <div className="profile-inspector__chips">
                {user.skills.map((skill) => (
                  <b key={skill}>{skill}</b>
                ))}
              </div>
            </div>
          )}

          {prompts.size > 0 && (
            <div className="profile-inspector__section">
              <span>BUILD_NOTES</span>
              <div className="profile-prompts">
                {PROFILE_PROMPTS.filter(({ id }) => prompts.has(id)).map(
                  ({ id, question }) => (
                    <article key={id}>
                      <p>{question}</p>
                      <strong>{prompts.get(id)}</strong>
                    </article>
                  ),
                )}
              </div>
            </div>
          )}

          {(user.projects?.length > 0 ||
            user.githubUrl ||
            user.portfolioUrl) && (
            <div className="profile-inspector__section">
              <span>PROOF_OF_WORK</span>
              <div className="profile-inspector__links">
                {user.projects?.map((project) => (
                  <a
                    key={project.url}
                    href={project.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    ↗ {project.title}
                  </a>
                ))}
                {user.githubUrl && (
                  <a href={user.githubUrl} target="_blank" rel="noreferrer">
                    GitHub ↗
                  </a>
                )}
                {user.portfolioUrl && (
                  <a href={user.portfolioUrl} target="_blank" rel="noreferrer">
                    Portfolio ↗
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default ProfileInspector;
