// Keeps the inputs in this browser. Storage can be blocked, for example in private
// windows; the app then still works but forgets.
const KEY = "bhc1";
const SAVED_ONLINE_KEY = "bhc1-online";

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

/** Whether this browser has ever saved a business online. */
export function hasSavedOnline() {
  try {
    return localStorage.getItem(SAVED_ONLINE_KEY) !== null;
  } catch {
    return false;
  }
}

export function rememberSavedOnline() {
  try {
    localStorage.setItem(SAVED_ONLINE_KEY, "1");
  } catch {
    // Nothing to do: see above.
  }
}
