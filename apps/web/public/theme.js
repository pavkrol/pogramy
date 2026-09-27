/* global document */
// Runs before the app renders, so a dark theme does not flash light first.
try {
  if (localStorage.getItem("theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
  }
} catch {
  // Blocked storage: stay light.
}
