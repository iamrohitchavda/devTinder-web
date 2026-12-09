export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Your browser does not support location access."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      (error) =>
        reject(
          new Error(
            error.code === 1
              ? "Allow location access in your browser settings to continue."
              : "Your location could not be determined. Please try again.",
          ),
        ),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 },
    );
  });
}
