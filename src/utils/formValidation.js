const isValidUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const isValidEmail = (value) => /^\S+@\S+\.\S+$/.test(value);

const isStrongPassword = (value) =>
  value.length >= 8 &&
  /[a-z]/.test(value) &&
  /[A-Z]/.test(value) &&
  /\d/.test(value) &&
  /[^A-Za-z0-9]/.test(value);

export const validateLoginForm = ({ email, password }) => {
  if (!isValidEmail(email)) return "Enter a valid email address.";
  if (!password) return "Password is required.";
  return null;
};

export const validateSignUpForm = ({
  firstName,
  lastName,
  email,
  password,
}) => {
  if (!firstName.trim() || !lastName.trim()) {
    return "First name and last name are required.";
  }
  if (firstName.length > 30 || lastName.length > 30) {
    return "Names must be 30 characters or fewer.";
  }
  if (!isValidEmail(email)) return "Enter a valid email address.";
  if (!isStrongPassword(password)) {
    return "Password needs 8+ characters with uppercase, lowercase, number, and symbol.";
  }
  return null;
};

export const validateProfileForm = ({
  firstName,
  lastName,
  age,
  job,
  location = "",
  interests,
  relationshipGoal,
  photoUrl,
  bio,
  skills,
  githubUrl,
  portfolioUrl,
  projects,
  collaborationRoles,
  availability,
  profilePrompts,
}) => {
  if (!firstName.trim() || !lastName.trim()) {
    return "First name and last name are required.";
  }
  if (firstName.length > 30 || lastName.length > 30) {
    return "Names must be 30 characters or fewer.";
  }
  if (
    age &&
    (!Number.isInteger(Number(age)) || Number(age) < 1 || Number(age) > 120)
  ) {
    return "Age must be a whole number between 1 and 120.";
  }
  if (job.length > 80) return "Job must be 80 characters or fewer.";
  if (location.length > 100) return "Location must be 100 characters or fewer.";
  if (
    interests.length > 10 ||
    interests.some((interest) => interest.length > 40)
  )
    return "Add up to 10 interests, each 40 characters or fewer.";
  if (
    new Set(interests.map((interest) => interest.toLowerCase())).size !==
    interests.length
  )
    return "Interests must be unique.";
  if (
    ![
      "",
      "friendship",
      "collaboration",
      "dating",
      "long-term",
      "not-sure",
    ].includes(relationshipGoal)
  )
    return "Choose a valid relationship goal.";
  if (photoUrl && !isValidUrl(photoUrl))
    return "Enter a valid profile photo URL.";
  if (bio.length > 500) return "Bio must be 500 characters or fewer.";
  if (skills.length > 10) return "Add up to 10 skills.";
  if (githubUrl && !isValidUrl(githubUrl)) return "Enter a valid GitHub URL.";
  if (portfolioUrl && !isValidUrl(portfolioUrl))
    return "Enter a valid portfolio URL.";
  if (projects.length > 3) return "Add up to 3 featured projects.";
  if (
    projects.some(
      ({ title, url }) => !title || title.length > 80 || !isValidUrl(url),
    )
  ) {
    return "Each project needs a name and a valid URL.";
  }
  if (collaborationRoles.length > 3)
    return "Choose up to 3 collaboration roles.";
  if (availability.length > 4) return "Choose up to 4 availability options.";
  if (profilePrompts.length > 3) return "Answer up to 3 profile prompts.";
  if (profilePrompts.some(({ answer }) => answer.length > 180)) {
    return "Each build note must be 180 characters or fewer.";
  }
  return null;
};
