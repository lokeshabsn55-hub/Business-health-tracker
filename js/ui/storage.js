// Keeps the inputs in this browser. Storage can be blocked, for example in private
// windows; the app then still works but forgets.
const KEY = "bhc1";

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Nothing to do: see above.
  }
}

export function loadState() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}
