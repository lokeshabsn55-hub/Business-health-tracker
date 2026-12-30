// The "Saved businesses" panel. Names are typed by people, so they are only ever written
// to the page as text, never as HTML.
import { cloudEnabled, deleteBusiness, listBusinesses, saveBusiness } from "../cloud/businesses.js";
import { CONTROL_IDS } from "../data/fields.js";
import { byId, setText } from "./dom.js";
import { hasSavedOnline, rememberSavedOnline } from "./storage.js";

let businesses = [];
let loaded = false; // whether `businesses` holds everything this browser has saved
let openId = ""; // the business on screen, or "" when the numbers are not saved online
let busy = false;
let confirming = false; // whether the next press of Delete really deletes
let app; // from main.js: readState(), openState(state, id) and changed()

export const openBusinessId = () => openId;
export const openBusiness = () => businesses.find((b) => b.id === openId);

/** Records which business the numbers on screen belong to. */
export function setOpenBusiness(id) {
  openId = id;
  byId("business-name").value = openBusiness()?.name ?? "";
}

export async function startBusinesses(callbacks) {
  app = callbacks;
  if (!cloudEnabled) return;
  byId("businesses").hidden = false;
  byId("business-list").addEventListener("change", ({ target }) => {
    const business = businesses.find((b) => b.id === target.value);
    if (business) app.openState(business.state, business.id);
  });
  byId("business-form").addEventListener("submit", (event) => {
    event.preventDefault();
    save(openBusiness()?.id ?? "");
  });
  byId("business-name").addEventListener("input", renderBusinesses);
  byId("business-copy").addEventListener("click", () => save(""));
  byId("business-delete").addEventListener("click", remove);
  byId("business-delete").addEventListener("blur", () => askToConfirm(false));

  // A browser that has never saved has nothing to load, so it never contacts Firebase.
  if (!hasSavedOnline()) return setOpenBusiness("");
  await run("Loading your saved businesses…", "Could not load your saved businesses.", async () => {
    businesses = await listBusinesses();
    loaded = true;
    setOpenBusiness(openBusiness() ? openId : "");
  });
}

export function renderBusinesses() {
  if (!cloudEnabled || busy) return;
  askToConfirm(false);
  const open = openBusiness();
  const list = byId("business-list");
  const byName = [...businesses].sort((a, b) => a.name.localeCompare(b.name));
  const none = new Option("Choose a business", "");
  none.disabled = true;
  list.replaceChildren(none, ...byName.map((b) => new Option(b.name, b.id)));
  list.value = open ? open.id : "";

  byId("business-open").hidden = businesses.length === 0;
  byId("business-copy").hidden = !open;
  byId("business-delete").hidden = !open;
  setText("business-status", open ? (hasChanges(open) ? "Unsaved changes" : "Saved online") : "");
}

function hasChanges({ name, state }) {
  const current = app.readState();
  return byId("business-name").value.trim() !== name || CONTROL_IDS.some((id) => current[id] !== (state[id] ?? ""));
}

/** Runs one online task at a time, showing what is happening and what went wrong. */
async function run(progress, failure, task) {
  if (busy) return;
  busy = true;
  setText("business-status", progress);
  let outcome;
  try {
    outcome = await task();
  } catch (error) {
    console.error(error);
    outcome = `${failure} ${reason(error)}`;
  }
  busy = false;
  app.changed();
  if (outcome) setText("business-status", outcome); // after the redraw, which sets its own status
}

// What Firebase reports when a request gets no answer; "unknown" is the database's code for it.
const NO_CONNECTION = ["auth/network-request-failed", "unavailable", "unknown"];

/** A TypeError here means Firebase itself could not be downloaded. */
const reason = (error) =>
  error instanceof TypeError || NO_CONNECTION.includes(error.code)
    ? "Check your connection and try again."
    : "Online saving is not available right now.";

async function save(id) {
  const name = byId("business-name").value.trim();
  const duplicate = businesses.some((b) => b.id !== id && b.name.toLowerCase() === name.toLowerCase());
  if (!name || duplicate) {
    setText("business-status", name ? `You already have “${name}”. Choose a different name.` : "Give this business a name first.");
    return byId("business-name").focus();
  }
  const startedFrom = openId;
  await run("Saving…", "Could not save. Your numbers are still in this browser.", async () => {
    const saved = await saveBusiness({ id, name, state: app.readState() });
    rememberSavedOnline();
    // Leave the screen alone if something else was opened while this was saving.
    if (openId === startedFrom) openId = saved.id;
    businesses = [...businesses.filter((b) => b.id !== saved.id), saved];
    if (!loaded) {
      businesses = await listBusinesses();
      loaded = true;
    }
  });
}

function askToConfirm(asking) {
  confirming = asking;
  byId("business-delete").textContent = asking ? "Confirm delete" : "Delete";
}

async function remove() {
  if (!confirming) return askToConfirm(true);
  const { id, name } = openBusiness();
  await run("Deleting…", `Could not delete “${name}”.`, async () => {
    await deleteBusiness(id);
    businesses = businesses.filter((b) => b.id !== id);
    if (openId === id) openId = "";
    byId("business-name").focus(); // the Delete button is about to disappear
    return `Deleted “${name}”. Its numbers are still on screen; save to keep them.`;
  });
}
