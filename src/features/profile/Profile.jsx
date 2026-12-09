import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import Loader from "../../components/Loader";
import { DEFAULT_PROFILE_PHOTO } from "../../utils/constants";
import { PROFILE_PROMPTS } from "../../utils/profileCompletion";

const Profile = () => {
  const { data: user, loading } = useSelector((store) => store.user);
  if (loading)
    return (
      <div className="flex justify-center my-16">
        <Loader />
      </div>
    );
  if (!user) return null;
  return (
    <section className="profile-overview">
      <div className="profile-overview__top">
        <div>
          <p className="profile-overview__eyebrow">YOUR ACCOUNT</p>
          <h1>My profile</h1>
          <p>Your profile is how other developers see you.</p>
        </div>
        <Link
          to="/profile/edit"
          className="profile-overview__settings"
          aria-label="Edit profile settings"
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
            <path d="M12 8a4 4 0 100 8 4 4 0 000-8z" />
            <path
              d="M19.4 15a1.7 1.7 0 00.34 1.88l.06.06-1.8 3.12-.1-.03a1.7 1.7 0 00-1.8.64l-.06.08h-3.6l-.05-.08a1.7 1.7 0 00-1.8-.64l-.1.03-1.8-3.12.06-.06A1.7 1.7 0 009.1 15l-.1-.03v-3.6l.1-.03a1.7 1.7 0 00.34-1.88l-.06-.06 1.8-3.12.1.03a1.7 1.7 0 001.8-.64l.06-.08h3.6l.05.08a1.7 1.7 0 001.8.64l.1-.03 1.8 3.12-.06.06a1.7 1.7 0 00-.34 1.88l.1.03v3.6z"
              transform="translate(-2 -1)"
            />
          </svg>
          <span>Settings</span>
        </Link>
      </div>
      <div className="profile-overview__identity">
        <img src={user.photoUrl || DEFAULT_PROFILE_PHOTO} alt="Your profile" />
        <div>
          <h2>
            {user.firstName} {user.lastName}
            {user.age ? `, ${user.age}` : ""}
          </h2>
          <p>
            {[user.job, user.location].filter(Boolean).join(" · ") ||
              "Add a little about yourself"}
          </p>
        </div>
      </div>
      {user.photoUrls?.length > 1 && (
        <div className="profile-overview__photos">
          {user.photoUrls.slice(1).map((photo, index) => (
            <img
              key={photo}
              src={photo}
              alt={`Your profile photo ${index + 2}`}
            />
          ))}
        </div>
      )}
      <div className="profile-overview__body">
        <div className="profile-overview__plan">
          <div>
            <span>Current plan</span>
            <strong>Silver · Free</strong>
            <p>Explore the available plans and their benefits.</p>
          </div>
          <Link to="/premium" className="btn btn-outline btn-sm">
            View plans
          </Link>
        </div>
        {user.bio && <p className="profile-overview__bio">{user.bio}</p>}
        {user.interests?.length > 0 && (
          <div className="profile-overview__section">
            <h3>Interests</h3>
            <div className="profile-overview__chips">
              {user.interests.map((interest) => (
                <span key={interest}>{interest}</span>
              ))}
            </div>
          </div>
        )}
        {user.skills?.length > 0 && (
          <div className="profile-overview__section">
            <h3>Skills</h3>
            <div className="profile-overview__chips">
              {user.skills.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
          </div>
        )}
        {user.profilePrompts?.length > 0 && (
          <div className="profile-overview__section">
            <h3>More about me</h3>
            {user.profilePrompts.map(({ promptId, answer }) => (
              <div key={promptId} className="profile-overview__prompt">
                <span>
                  {
                    PROFILE_PROMPTS.find((prompt) => prompt.id === promptId)
                      ?.question
                  }
                </span>
                <p>{answer}</p>
              </div>
            ))}
          </div>
        )}
        <Link to="/profile/edit" className="btn btn-outline btn-sm">
          Edit profile
        </Link>
      </div>
    </section>
  );
};
export default Profile;
