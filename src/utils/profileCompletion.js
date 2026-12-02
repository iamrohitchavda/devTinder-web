export const PROFILE_PROMPTS = [
  {
    id: "build",
    question: "The thing I would love to build with someone is...",
  },
  { id: "debug", question: "My favourite debugging ritual is..." },
  { id: "learn", question: "A technology I am learning next is..." },
  { id: "weekend", question: "What’s your ideal weekend?" },
];

export const getProfileCompletion = (profile = {}) => {
  const checks = [
    { label: "Add a profile photo", complete: Boolean(profile.photoUrl) },
    { label: "Write a short bio", complete: Boolean(profile.bio?.trim()) },
    { label: "Add your tech stack", complete: profile.skills?.length > 0 },
    {
      label: "Link GitHub or a portfolio",
      complete: Boolean(profile.githubUrl || profile.portfolioUrl),
    },
    {
      label: "Set collaboration availability",
      complete: profile.availability?.length > 0,
    },
    {
      label: "Answer three prompts",
      complete:
        profile.profilePrompts?.filter(({ answer }) => answer?.trim()).length >=
        3,
    },
  ];

  const completed = checks.filter(({ complete }) => complete).length;
  return {
    percentage: Math.round((completed / checks.length) * 100),
    incomplete: checks.filter(({ complete }) => !complete),
  };
};
