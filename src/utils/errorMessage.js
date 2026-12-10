export function getErrorMessage(
  error,
  fallback = "Something went wrong. Please try again.",
) {
  if (
    typeof error.response?.data?.message === "string" &&
    error.response.data.message !== "Internal server error"
  ) {
    return error.response.data.message;
  }
  if (!error.response && error.isAxiosError) {
    return "Cannot reach the server. Check your connection and try again.";
  }
  return fallback;
}
