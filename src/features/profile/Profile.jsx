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
  const activePlan =
    ["gold", "platinum"].includes(user.membershipPlan) &&
    new Date(user.membershipExpiresAt) > new Date()
      ? user.membershipPlan
      : "free";
  const planName =
    activePlan === "free"
      ? "Silver · Free"
      : activePlan === "gold"
        ? "Gold"
        : "Platinum";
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
          title="Profile settings"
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
            {/* Lucide settings icon; see THIRD_PARTY_NOTICES.md. */}
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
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
            <strong>{planName}</strong>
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
        <div className="flex flex-wrap gap-3">
          <Link to="/profile/edit" className="btn btn-outline btn-sm">
            Edit profile
          </Link>
          <Link to="/profile/personality" className="btn btn-outline btn-sm">
            Personality preferences
          </Link>
        </div>
      </div>
    </section>
  );
};
export default Profile;
