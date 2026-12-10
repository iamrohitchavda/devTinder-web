import { getErrorMessage } from "../../utils/errorMessage";
import { useRef, useState } from "react";
import axios from "axios";
import { useDispatch } from "react-redux";
import { API_BASE_URL, DEFAULT_PROFILE_PHOTO } from "../../utils/constants";
import { addUser } from "../../utils/userSlice";
import BioGenerator from "./BioGenerator";
import UserCard from "../../components/UserCard";
import { showToast } from "../../utils/toastSlice";
import {
  getProfileCompletion,
  PROFILE_PROMPTS,
} from "../../utils/profileCompletion";
import { validateProfileForm } from "../../utils/formValidation";

const AVAILABILITY_OPTIONS = [
  "hackathon",
  "open-source",
  "mentoring",
  "side-project",
];
const ROLE_OPTIONS = [
  "frontend",
  "backend",
  "fullstack",
  "design",
  "product",
  "mentor",
];

const copyProjects = (projects = []) =>
  projects.map(({ title, url }) => ({ title: title || "", url: url || "" }));

const toPromptAnswers = (prompts = []) =>
  Object.fromEntries(prompts.map(({ promptId, answer }) => [promptId, answer]));

const EditProfile = ({ user }) => {
  const dispatch = useDispatch();

  const [initialData, setInitialData] = useState({
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    photoUrl: user.photoUrl || "",
    photoUrls: user.photoUrls || [],
    bio: user.bio || "",
    skills: user.skills?.join(", ") || "",
    age: user.age || "",
    job: user.job || "",
    interests: user.interests?.join(", ") || "",
    relationshipGoal: user.relationshipGoal || "",
    githubUrl: user.githubUrl || "",
    portfolioUrl: user.portfolioUrl || "",
    projects: copyProjects(user.projects),
    collaborationRoles: user.collaborationRoles || [],
    availability: user.availability || [],
    promptAnswers: toPromptAnswers(user.profilePrompts),
  });

  const [firstName, setFirstName] = useState(user.firstName || "");
  const [lastName, setLastName] = useState(user.lastName || "");
  const [photoUrl, setPhotoUrl] = useState(user.photoUrl || "");
  const [photoUrls, setPhotoUrls] = useState(user.photoUrls || []);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [photoStatus, setPhotoStatus] = useState("");
  const draggedPhoto = useRef(null);
  const [bio, setBio] = useState(user.bio || "");
  const [showBioGenerator, setShowBioGenerator] = useState(false);
  const [skills, setSkills] = useState(user.skills?.join(", ") || "");
  const [age, setAge] = useState(user.age || "");
  const [job, setJob] = useState(user.job || "");
  const [interests, setInterests] = useState(user.interests?.join(", ") || "");
  const [relationshipGoal, setRelationshipGoal] = useState(
    user.relationshipGoal || "",
  );
  const [githubUrl, setGithubUrl] = useState(user.githubUrl || "");
  const [portfolioUrl, setPortfolioUrl] = useState(user.portfolioUrl || "");
  const [projects, setProjects] = useState(copyProjects(user.projects));
  const [collaborationRoles, setCollaborationRoles] = useState(
    user.collaborationRoles || [],
  );
  const [availability, setAvailability] = useState(user.availability || []);
  const [promptAnswers, setPromptAnswers] = useState(
    toPromptAnswers(user.profilePrompts),
  );
  const [error, setError] = useState("");

  const isChanged =
    firstName !== initialData.firstName ||
    lastName !== initialData.lastName ||
    photoUrl !== initialData.photoUrl ||
    JSON.stringify(photoUrls) !== JSON.stringify(initialData.photoUrls) ||
    bio !== initialData.bio ||
    skills !== initialData.skills ||
    age !== initialData.age ||
    job !== initialData.job ||
    interests !== initialData.interests ||
    relationshipGoal !== initialData.relationshipGoal ||
    githubUrl !== initialData.githubUrl ||
    portfolioUrl !== initialData.portfolioUrl ||
    JSON.stringify(projects) !== JSON.stringify(initialData.projects) ||
    JSON.stringify(collaborationRoles) !==
      JSON.stringify(initialData.collaborationRoles) ||
    JSON.stringify(availability) !== JSON.stringify(initialData.availability) ||
    JSON.stringify(promptAnswers) !== JSON.stringify(initialData.promptAnswers);

  const profilePrompts = PROFILE_PROMPTS.map(({ id }) => ({
    promptId: id,
    answer: promptAnswers[id]?.trim() || "",
  })).filter(({ answer }) => answer);
  const profileCompletion = getProfileCompletion({
    photoUrl,
    bio,
    skills: skills.split(",").filter((skill) => skill.trim()),
    githubUrl,
    portfolioUrl,
    availability,
    profilePrompts,
  });

  const toggleValue = (value, values, setValues, limit) => {
    setValues((currentValues) =>
      currentValues.includes(value)
        ? currentValues.filter((currentValue) => currentValue !== value)
        : currentValues.length < limit
          ? [...currentValues, value]
          : currentValues,
    );
  };

  // Photo changes save separately, so refreshing does not discard them.
  const savePhotos = async (nextPhotos) => {
    const nextMain = nextPhotos[0] || DEFAULT_PROFILE_PHOTO;
    const response = await axios.patch(
      `${API_BASE_URL}/profile/edit`,
      { photoUrls: nextPhotos, photoUrl: nextMain },
      { withCredentials: true },
    );
    setPhotoUrls(nextPhotos);
    setPhotoUrl(nextMain);
    setInitialData((previous) => ({
      ...previous,
      photoUrls: nextPhotos,
      photoUrl: nextMain,
    }));
    dispatch(addUser(response.data.data));
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || photoUrls.length >= 3 || uploadingPhoto || savingProfile)
      return;
    if (
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
        file.type,
      ) ||
      file.size > 1500000
    ) {
      setError("Choose a JPEG, PNG, WebP or GIF up to 1.5 MB.");
      return;
    }
    setUploadingPhoto(true);
    setPhotoStatus("Uploading photo…");
    setError("");
    try {
      const response = await axios.post(`${API_BASE_URL}/profile/image`, file, {
        withCredentials: true,
        headers: { "Content-Type": file.type },
      });
      setPhotoStatus("Saving photo to your profile…");
      await savePhotos([...photoUrls, response.data.data.url]);
      setPhotoStatus("Photo saved.");
    } catch (err) {
      setPhotoStatus("");
      setError(getErrorMessage(err, "Unable to save photo. Please try again."));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const updatePhotos = async (nextPhotos) => {
    if (uploadingPhoto || savingProfile) return;
    setUploadingPhoto(true);
    setPhotoStatus("Saving photo order…");
    setError("");
    try {
      await savePhotos(nextPhotos);
      setPhotoStatus("Photos saved.");
    } catch (err) {
      setPhotoStatus("");
      setError(
        getErrorMessage(err, "Unable to save photos. Please try again."),
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const movePhoto = (from, to) => {
    if (
      from === to ||
      from < 0 ||
      to < 0 ||
      from >= photoUrls.length ||
      to >= photoUrls.length
    )
      return;
    const nextPhotos = [...photoUrls];
    const [moved] = nextPhotos.splice(from, 1);
    nextPhotos.splice(to, 0, moved);
    updatePhotos(nextPhotos);
  };

  const handleUpdate = async () => {
    if (savingProfile || uploadingPhoto) return;
    setSavingProfile(true);
    setError("");

    try {
      const skillsArray = skills
        .split(",")
        .map((skill) => skill.trim())
        .filter((skill) => skill);
      const projectList = projects
        .map(({ title, url }) => ({ title: title.trim(), url: url.trim() }))
        .filter(({ title, url }) => title || url);

      const interestList = interests
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      const validationError = validateProfileForm({
        firstName,
        lastName,
        age,
        job,
        interests: interestList,
        relationshipGoal,
        photoUrl,
        bio,
        skills: skillsArray,
        githubUrl,
        portfolioUrl,
        projects: projectList,
        collaborationRoles,
        availability,
        profilePrompts,
      });
      if (validationError) {
        setError(validationError);
        return;
      }

      const res = await axios.patch(
        API_BASE_URL + "/profile/edit",
        {
          firstName,
          lastName,
          photoUrl,
          photoUrls,
          bio,
          skills: skillsArray,
          age: age === "" ? null : Number(age),
          job: job.trim(),
          interests: interestList,
          relationshipGoal,
          githubUrl,
          portfolioUrl,
          projects: projectList,
          collaborationRoles,
          availability,
          profilePrompts,
        },
        { withCredentials: true },
      );
      dispatch(addUser(res.data.data));

      dispatch(
        showToast({
          message: "Profile updated successfully!",
          type: "success",
        }),
      );

      setInitialData({
        firstName,
        lastName,
        photoUrl,
        photoUrls,
        bio,
        skills,
        age,
        job,
        interests,
        relationshipGoal,
        githubUrl,
        portfolioUrl,
        projects,
        collaborationRoles,
        availability,
        promptAnswers,
      });
    } catch (err) {
      const message = getErrorMessage(
        err,
        "Unable to update your profile. Please try again.",
      );
      dispatch(showToast({ message, type: "error" }));
      setError(message);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 animate-fade-in mb-10 w-full overflow-hidden">
      {showBioGenerator && (
        <BioGenerator
          onClose={() => setShowBioGenerator(false)}
          onUse={(suggestion) => {
            setBio(suggestion);
            setShowBioGenerator(false);
          }}
        />
      )}
      <div className="text-center mb-10 animate-slide-up">
        <p className="page-kicker">YOUR SIGNAL</p>
        <h1 className="page-heading mb-2">Your Profile</h1>
        <p className="page-subheading text-lg">
          Update how you appear to other developers on DevTinder.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-12 justify-center items-start w-full max-w-6xl mx-auto">
        {/* Real-time Preview */}
        <div className="w-full lg:w-5/12 pb-10 flex flex-col items-center lg:sticky lg:top-28 z-10 animate-slide-up anim-delay-100">
          <div className="badge badge-primary badge-outline mb-4 px-4 py-3 font-semibold shadow-sm w-fit border-primary/30 bg-primary/5">
            Real-time Preview
          </div>
          <div className="w-full max-w-[380px] pointer-events-none scale-100 xl:scale-105 origin-top transition-all">
            <UserCard
              compact
              showActions={false}
              user={{
                firstName: firstName || "First",
                lastName: lastName || "Last",
                photoUrl:
                  photoUrl ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
                bio:
                  bio ||
                  "This is how your bio will appear. Tell developers what you are building!",
                skills: skills
                  ? skills
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean)
                  : [],
                age,
                gender: user.gender, // Keeping actual gender from user object
              }}
            />
          </div>
        </div>

        {/* Edit Form */}
        <div className="w-full lg:w-7/12 modern-card p-6 sm:p-10 bg-base-100 shadow-2xl animate-fade-in anim-delay-200 border-t-4 border-primary/80 z-20">
          <h2 className="text-2xl font-bold mb-6 text-base-content border-b border-base-200 pb-3 flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6 text-primary"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
            Edit Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="form-control w-full">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  First Name
                </span>
              </label>
              <input
                type="text"
                className="input input-bordered w-full rounded-xl focus:border-primary transition-colors bg-base-200/30"
                placeholder="John"
                maxLength={30}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>

            <div className="form-control w-full">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  Last Name
                </span>
              </label>
              <input
                type="text"
                className="input input-bordered w-full rounded-xl focus:border-primary transition-colors bg-base-200/30"
                placeholder="Doe"
                maxLength={30}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>

            <div className="form-control w-full sm:col-span-2">
              <label className="label py-1" htmlFor="profile-photos">
                <span className="label-text font-semibold">
                  Profile photos ({photoUrls.length}/3)
                </span>
              </label>
              <p className="text-sm text-base-content/60 mb-3">
                Add up to three photos, 1.5 MB each. Drag to reorder or use the
                move buttons. The first is your main photo. Changes save
                automatically.
              </p>
              <div className="flex flex-wrap gap-3 mb-3">
                {photoUrls.map((url, index) => (
                  <div
                    key={url}
                    className="relative"
                    draggable={!uploadingPhoto && !savingProfile}
                    onDragStart={() => {
                      draggedPhoto.current = index;
                    }}
                    onDragEnd={() => {
                      draggedPhoto.current = null;
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (draggedPhoto.current !== null)
                        movePhoto(draggedPhoto.current, index);
                      draggedPhoto.current = null;
                    }}
                  >
                    <img
                      src={url}
                      alt={`Profile photo ${index + 1}`}
                      className="h-28 w-24 rounded-xl object-cover"
                    />
                    <button
                      type="button"
                      className="btn btn-xs btn-circle absolute top-1 right-1"
                      aria-label={`Remove photo ${index + 1}`}
                      disabled={uploadingPhoto || savingProfile}
                      onClick={() =>
                        updatePhotos(
                          photoUrls.filter(
                            (_, photoIndex) => photoIndex !== index,
                          ),
                        )
                      }
                    >
                      ×
                    </button>
                    {index === 0 && (
                      <span className="badge badge-primary badge-sm absolute bottom-1 left-1">
                        Main
                      </span>
                    )}
                    <div className="mt-1 flex justify-center gap-1">
                      <button
                        type="button"
                        className="btn btn-xs"
                        aria-label={`Move photo ${index + 1} left`}
                        disabled={
                          uploadingPhoto || savingProfile || index === 0
                        }
                        onClick={() => movePhoto(index, index - 1)}
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs"
                        aria-label={`Move photo ${index + 1} right`}
                        disabled={
                          uploadingPhoto ||
                          savingProfile ||
                          index === photoUrls.length - 1
                        }
                        onClick={() => movePhoto(index, index + 1)}
                      >
                        →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <input
                id="profile-photos"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="file-input file-input-bordered w-full"
                onChange={handlePhotoUpload}
                disabled={
                  uploadingPhoto || savingProfile || photoUrls.length >= 3
                }
              />
              {photoStatus && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-3 flex items-center gap-2 text-sm"
                >
                  {uploadingPhoto && (
                    <span
                      className="loading loading-spinner loading-sm"
                      aria-hidden="true"
                    />
                  )}
                  {photoStatus}
                </div>
              )}
            </div>

            <div className="form-control w-full sm:col-span-2">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  About Me (Bio)
                </span>
              </label>
              <textarea
                className="textarea textarea-bordered w-full rounded-xl focus:border-primary transition-colors bg-base-200/30 min-h-[100px] leading-relaxed"
                placeholder="Tell us about your coding journey and interests..."
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowBioGenerator(true)}
                >
                  Write a bio with AI
                </button>
                <span className="text-xs text-base-content/60">
                  {bio.length}/500
                </span>
              </div>
            </div>

            <div className="form-control w-full">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  Age
                </span>
              </label>
              <input
                type="number"
                min="1"
                max="120"
                step="1"
                className="input input-bordered w-full rounded-xl focus:border-primary transition-colors bg-base-200/30"
                placeholder="e.g. 24"
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>

            <div className="form-control w-full">
              <label className="label" htmlFor="profile-job">
                Job or role
              </label>
              <input
                id="profile-job"
                className="input input-bordered w-full rounded-xl"
                value={job}
                maxLength={80}
                onChange={(event) => setJob(event.target.value)}
                placeholder="e.g. Software engineer"
              />
            </div>
            <div className="form-control w-full">
              <span className="label">Current city</span>
              <p className="input input-bordered w-full rounded-xl flex items-center">
                {user.location || "Waiting for location"}
              </p>
              <p className="text-xs mt-1 text-base-content/60">
                Updates automatically when you move. Only your city is shown on
                your profile.
              </p>
            </div>
            <div className="form-control w-full">
              <label className="label" htmlFor="profile-goal">
                Looking for
              </label>
              <select
                id="profile-goal"
                className="select select-bordered w-full rounded-xl"
                value={relationshipGoal}
                onChange={(event) => setRelationshipGoal(event.target.value)}
              >
                <option value="">Prefer not to say</option>
                <option value="friendship">Friendship</option>
                <option value="collaboration">Collaboration</option>
                <option value="dating">Dating</option>
                <option value="long-term">Long-term relationship</option>
                <option value="not-sure">Still figuring it out</option>
              </select>
            </div>
            <div className="form-control w-full sm:col-span-2">
              <label className="label" htmlFor="profile-interests">
                Interests
              </label>
              <input
                id="profile-interests"
                className="input input-bordered w-full rounded-xl"
                value={interests}
                onChange={(event) => setInterests(event.target.value)}
                placeholder="e.g. Hiking, gaming, music"
              />
              <span className="mt-1 text-xs text-base-content/60">
                Separate with commas. Up to 10 interests, 40 characters each.
              </span>
            </div>

            <div className="form-control w-full">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  Skills
                </span>
              </label>
              <input
                type="text"
                className="input input-bordered w-full rounded-xl focus:border-primary transition-colors bg-base-200/30"
                placeholder="React, Java, Node"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
            </div>

            <div className="form-control w-full">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  GitHub URL
                </span>
              </label>
              <input
                type="url"
                className="input input-bordered w-full rounded-xl"
                placeholder="https://github.com/you"
                value={githubUrl}
                onChange={(event) => setGithubUrl(event.target.value)}
              />
            </div>

            <div className="form-control w-full">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  Portfolio URL
                </span>
              </label>
              <input
                type="url"
                className="input input-bordered w-full rounded-xl"
                placeholder="https://yourportfolio.dev"
                value={portfolioUrl}
                onChange={(event) => setPortfolioUrl(event.target.value)}
              />
            </div>

            <div className="form-control w-full sm:col-span-2">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  Featured projects / pinned repositories
                </span>
              </label>
              <p className="text-xs text-base-content/60 mb-3">
                Add up to three projects. Both fields are required for each
                project.
              </p>
              <div className="space-y-3">
                {projects.map((project, index) => (
                  <div
                    key={index}
                    className="flex flex-col sm:flex-row gap-2 items-start sm:items-end"
                  >
                    <div className="w-full">
                      <label
                        className="label py-1"
                        htmlFor={`project-name-${index}`}
                      >
                        Project name
                      </label>
                      <input
                        id={`project-name-${index}`}
                        className="input input-bordered w-full rounded-xl"
                        maxLength={80}
                        placeholder="e.g. DevTinder"
                        value={project.title}
                        onChange={(event) =>
                          setProjects((current) =>
                            current.map((item, i) =>
                              i === index
                                ? { ...item, title: event.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                    </div>
                    <div className="w-full">
                      <label
                        className="label py-1"
                        htmlFor={`project-url-${index}`}
                      >
                        Project URL
                      </label>
                      <input
                        id={`project-url-${index}`}
                        type="url"
                        className="input input-bordered w-full rounded-xl"
                        placeholder="https://github.com/you/project"
                        value={project.url}
                        onChange={(event) =>
                          setProjects((current) =>
                            current.map((item, i) =>
                              i === index
                                ? { ...item, url: event.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm sm:mb-2"
                      aria-label={`Remove project ${index + 1}`}
                      onClick={() =>
                        setProjects((current) =>
                          current.filter((_, i) => i !== index),
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              {projects.length < 3 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm mt-3 self-start"
                  onClick={() =>
                    setProjects((current) => [
                      ...current,
                      { title: "", url: "" },
                    ])
                  }
                >
                  Add project
                </button>
              )}
            </div>

            <div className="form-control w-full sm:col-span-2">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  Preferred collaboration roles
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                {ROLE_OPTIONS.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() =>
                      toggleValue(
                        role,
                        collaborationRoles,
                        setCollaborationRoles,
                        3,
                      )
                    }
                    className={`profile-toggle ${collaborationRoles.includes(role) ? "profile-toggle--selected" : ""}`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-control w-full sm:col-span-2">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  Available for
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABILITY_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() =>
                      toggleValue(option, availability, setAvailability, 4)
                    }
                    className={`profile-toggle ${availability.includes(option) ? "profile-toggle--selected" : ""}`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-control w-full sm:col-span-2">
              <label className="label py-1">
                <span className="label-text font-semibold text-base-content/80">
                  Profile prompts — optional
                </span>
              </label>
              <div className="prompt-editor">
                {PROFILE_PROMPTS.map(({ id, question }) => (
                  <label key={id}>
                    <span>{question}</span>
                    <textarea
                      className="textarea textarea-bordered w-full rounded-xl min-h-20"
                      maxLength={180}
                      value={promptAnswers[id] || ""}
                      onChange={(event) =>
                        setPromptAnswers((current) => ({
                          ...current,
                          [id]: event.target.value,
                        }))
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="profile-compiler">
            <div className="profile-compiler__header">
              <span>PROFILE_COMPILER</span>
              <span>{profileCompletion.percentage}% complete</span>
            </div>
            <div className="profile-compiler__body">
              <div className="profile-compiler__meter">
                <span style={{ width: `${profileCompletion.percentage}%` }} />
              </div>
              {profileCompletion.incomplete.map(({ label }) => (
                <p key={label}>! {label}</p>
              ))}
              {profileCompletion.percentage < 100 && (
                <p className="profile-compiler__suggestion">
                  Complete your signal to improve how often the right
                  collaborators discover you.
                </p>
              )}
              {profileCompletion.percentage === 100 && (
                <p className="profile-compiler__success">
                  ✓ Build passed. Your profile is ready to be discovered.
                </p>
              )}
            </div>
          </div>

          {error && (
            <div className="mt-6 bg-error/15 text-error p-3 rounded-lg border border-error/30 text-sm flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 shrink-0"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              {error}
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-base-200 flex flex-col sm:flex-row gap-4 items-center justify-between">
            <span
              className={`text-sm font-medium ${isChanged ? "text-warning" : "text-success"} flex items-center gap-2`}
            >
              {isChanged ? (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>{" "}
                  Unsaved changes
                </>
              ) : (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>{" "}
                  All changes saved
                </>
              )}
            </span>
            <button
              className={`btn btn-primary rounded-full px-8 shadow-lg hover:shadow-primary/40 transition-all font-bold tracking-wide w-full sm:w-auto ${
                !isChanged
                  ? "btn-disabled bg-base-200 text-base-content/40 shadow-none border-none"
                  : ""
              }`}
              onClick={handleUpdate}
              disabled={!isChanged || uploadingPhoto || savingProfile}
            >
              Save Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditProfile;
