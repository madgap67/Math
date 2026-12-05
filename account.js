// Arcade account connection and private cloud saves
const APPWRITE_ENDPOINT = "https://nyc.cloud.appwrite.io/v1";
const APPWRITE_PROJECT_ID = "6b1361750013d48b2ff9";
const DATABASE_ID = "6b1368a9003d55423434";
const TABLE_ID = "6b136972003e1cb5e364";
const PROFILE_TABLE_ID = "6b1370fc0024de6a9ffb";

const { Client, Account, ID, TablesDB, Permission, Role, Query } = window.Appwrite;
const client = new Client();
client.setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID);
const account = new Account(client);
const tablesDB = new TablesDB(client);

const $ = (selector) => document.querySelector(selector);
let mode = "login";
let currentUser = null;

function status(message, isError = false) {
  const target = $("#account-status");
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("is-error", isError);
}
function saveStatus(message, isError = false) {
  const target = $("#save-status-text");
  if (!target) return;
  target.textContent = message;
  target.style.color = isError ? "#e58b8b" : "";
}
function setMode(nextMode) {
  mode = nextMode;
  const signup = mode === "signup";
  $("#show-login").classList.toggle("active", !signup);
  $("#show-signup").classList.toggle("active", signup);
  $("#username-label").hidden = !signup;
  $("#account-username").hidden = !signup;
  $("#account-username").required = signup;
  $("#account-password").autocomplete = signup ? "new-password" : "current-password";
  $("#account-submit").textContent = signup ? "Create account" : "Log in";
  status(signup ? "Create your Arcade player account." : "Welcome back.");
}
async function syncProfileDirectory(user, displayName) {
  const rows = await tablesDB.listRows({
    databaseId: DATABASE_ID,
    tableId: PROFILE_TABLE_ID,
    queries: [Query.equal("userId", user.$id)],
    limit: 1
  });
  if (rows.rows.length) {
    await tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: PROFILE_TABLE_ID,
      rowId: rows.rows[0].$id,
      data: { displayName }
    });
    return rows.rows[0];
  }
  let username = String(displayName || "player").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 18);
  if (username.length < 3) username = "player";
  const collisions = await tablesDB.listRows({
    databaseId: DATABASE_ID,
    tableId: PROFILE_TABLE_ID,
    queries: [Query.equal("username", username)],
    limit: 1
  });
  if (collisions.rows.length && collisions.rows[0].userId !== user.$id) {
    username = (username.slice(0, 17) + user.$id.slice(0, 6)).slice(0, 24);
  }
  return tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: PROFILE_TABLE_ID,
    rowId: ID.unique(),
    data: { userId: user.$id, username, displayName: displayName || username },
    permissions: [
      Permission.read(Role.user(user.$id)),
      Permission.update(Role.user(user.$id)),
      Permission.delete(Role.user(user.$id))
    ]
  });
}
function networkHelp(error) {
  const message = String(error && (error.message || error));
  if (/NetworkError|Failed to fetch|Load failed/i.test(message)) {
    return "Arcade couldn't reach Appwrite. In Appwrite Console, add madgap67.github.io under Project → Settings → Platforms → Add platform → Web. Also add stuff.g-maddox407.workers.dev if you still use that address, then reload this page.";
  }
  return message || "Something went wrong. Please try again.";
}
function renderAccountLevel() {
  const seconds = (() => { try { return Number(localStorage.getItem("arcade-playtime-seconds-v1")) || 0; } catch { return 0; } })();
  const xp = Math.floor(seconds / 6);
  const level = Math.floor(xp / 100) + 1;
  const into = xp % 100;
  const number = $("#account-player-level");
  const points = $("#account-player-xp");
  const bar = $("#account-level-progress");
  const next = $("#account-next-level-xp");
  if (number) number.textContent = String(level);
  if (points) points.textContent = xp.toLocaleString() + " XP";
  if (bar) bar.style.width = into + "%";
  if (next) next.textContent = (100 - into) + " XP to Level " + (level + 1);
}
const PROFILE_AVATARS = [
  {id:"controller",emoji:"🎮",name:"Game Controller"},{id:"crown",emoji:"👑",name:"Champion Crown"},
  {id:"alien",emoji:"👾",name:"Pixel Alien"},{id:"robot",emoji:"🤖",name:"Neon Robot"},
  {id:"dragon",emoji:"🐉",name:"Dragon"},{id:"ghost",emoji:"👻",name:"Ghost"},
  {id:"astronaut",emoji:"🧑‍🚀",name:"Astronaut"},{id:"diamond",emoji:"💎",name:"Diamond VIP"},
  {id:"fire",emoji:"🔥",name:"Flame"},{id:"shark",emoji:"🦈",name:"Shark"},
  {id:"wizard",emoji:"🧙",name:"Wizard"},{id:"trophy",emoji:"🏆",name:"Golden Trophy"}
];
const BANNER_COLORS = {violet:["#5b21b6","#c026d3"],blue:["#075985","#2563eb"],green:["#14532d","#16a34a"],pink:["#9d174d","#db2777"],orange:["#9a3412","#ea580c"],dark:["#111827","#374151"]};
function renderProfileEditor(user) {
  const nameInput = $("#profile-display-name");
  const choice = $("#profile-avatar-choice");
  const bannerChoice = $("#profile-banner-choice");
  if (!nameInput || !choice || !bannerChoice) return;
  nameInput.value = user.name || "Arcade player";
  let unlocked = [];
  try { unlocked = JSON.parse(localStorage.getItem("arcade-shop-avatars-owned-v1")) || []; } catch {}
  const currentEmoji = (()=>{try{return localStorage.getItem("arcade-avatar-v1")||"🎮"}catch{return "🎮"}})();
  const seasonalAvatars = [{id:"winter-santa",emoji:"🎅",name:"Santa Gamer"},{id:"winter-snowman",emoji:"☃️",name:"Snowman"},{id:"winter-tree",emoji:"🎄",name:"Holiday Tree"},{id:"spring-bunny",emoji:"🐰",name:"Spring Bunny"},{id:"spring-flower",emoji:"🌷",name:"Bloom Badge"},{id:"summer-sun",emoji:"🌞",name:"Sunburst"},{id:"summer-shark",emoji:"🦈",name:"Beach Shark"},{id:"halloween-pumpkin",emoji:"🎃",name:"Pumpkin Head"},{id:"halloween-bat",emoji:"🦇",name:"Midnight Bat"},{id:"halloween-ghost",emoji:"👻",name:"Friendly Phantom"},{id:"fall-fox",emoji:"🦊",name:"Autumn Fox"},{id:"newyear-fireworks",emoji:"🎆",name:"Fireworks"}];
  const available = [{id:"default",emoji:"🎮",name:"Default Controller"},...PROFILE_AVATARS.filter(item=>unlocked.includes(item.id)),...seasonalAvatars.filter(item=>unlocked.includes(item.id))];
  choice.replaceChildren();
  available.forEach(item => {
    const option = document.createElement("option");
    option.value = item.emoji;
    option.textContent = item.emoji + " " + item.name;
    choice.append(option);
  });
  choice.value = available.some(item=>item.emoji===currentEmoji) ? currentEmoji : "🎮";
  let banner = "violet";
  try { banner = localStorage.getItem("arcade-profile-banner-v1") || "violet"; } catch {}
  bannerChoice.value = BANNER_COLORS[banner] ? banner : "violet";
  renderProfilePreview();
}
function renderProfilePreview() {
  const emoji = $("#profile-avatar-choice").value || "🎮";
  const avatar = $("#profile-avatar-banner"), mainAvatar = $("#profile-avatar-main"), banner = $("#profile-banner");
  if (avatar) avatar.textContent = emoji;
  if (mainAvatar) mainAvatar.textContent = emoji;
  const colors = BANNER_COLORS[$("#profile-banner-choice").value] || BANNER_COLORS.violet;
  if (banner) banner.style.background = "linear-gradient(115deg," + colors[0] + "," + colors[1] + ")";
}
async function saveProfileCustomization() {
  const button = $("#save-profile"), message = $("#profile-save-status");
  const name = $("#profile-display-name").value.trim();
  if (name.length < 3 || name.length > 24) { message.textContent = "Display name must be 3–24 characters."; return; }
  button.disabled = true; button.textContent = "Saving…";
  try {
    await account.updateName({name});
    // Keep the friends directory profile present and synchronized.
    try { await syncProfileDirectory(currentUser, name); }
    catch (syncError) { console.warn("Could not sync Arcade friends profile:", syncError); }
    localStorage.setItem("arcade-avatar-v1", $("#profile-avatar-choice").value || "🎮");
    localStorage.setItem("arcade-profile-banner-v1", $("#profile-banner-choice").value);
    $("#profile-name").textContent = name;
    renderProfilePreview();
    message.textContent = "Profile updated! Your display name is saved to your Arcade account.";
  } catch (error) {
    message.textContent = error.message || "Couldn't save your profile.";
  } finally { button.disabled = false; button.textContent = "Save profile"; }
}
function showSignedIn(user) {
  currentUser = user;
  $("#account-signed-out").hidden = true;
  $("#account-signed-in").hidden = false;
  $("#profile-name").textContent = user.name || "Arcade player";
  renderProfileEditor(user);
  $("#profile-email").textContent = user.email || "";
  renderAccountLevel();
  saveStatus("Signed in — private cloud saves are ready to test.");
}
function showSignedOut() {
  currentUser = null;
  $("#account-signed-out").hidden = false;
  $("#account-signed-in").hidden = true;
  saveStatus("Log in to use cloud saves.");
}
async function checkSession() {
  try {
    showSignedIn(await account.get());
  } catch {
    showSignedOut();
  }
}

// Save JSON data for one game. Row permissions ensure only this account can access it.
async function saveGameData(gameId, saveData) {
  if (!currentUser) throw new Error("Please log in first.");
  if (typeof gameId !== "string" || !gameId.trim() || gameId.length > 100) {
    throw new Error("Game ID must be between 1 and 100 characters.");
  }
  const serialized = JSON.stringify(saveData);
  if (serialized.length > 100000) throw new Error("This save is too large (maximum 100,000 characters).");
  const matches = await tablesDB.listRows({
    databaseId: DATABASE_ID,
    tableId: TABLE_ID,
    queries: [
      Query.equal("userId", currentUser.$id),
      Query.equal("gameId", gameId)
    ],
    limit: 1
  });
  if (matches.rows.length) {
    return tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLE_ID,
      rowId: matches.rows[0].$id,
      data: { userId: currentUser.$id, gameId, savedata: serialized }
    });
  }
  return tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLE_ID,
    rowId: ID.unique(),
    data: { userId: currentUser.$id, gameId, savedata: serialized },
    permissions: [
      Permission.read(Role.user(currentUser.$id)),
      Permission.update(Role.user(currentUser.$id)),
      Permission.delete(Role.user(currentUser.$id))
    ]
  });
}
async function loadGameData(gameId) {
  if (!currentUser) throw new Error("Please log in first.");
  const matches = await tablesDB.listRows({
    databaseId: DATABASE_ID,
    tableId: TABLE_ID,
    queries: [
      Query.equal("userId", currentUser.$id),
      Query.equal("gameId", gameId)
    ],
    limit: 1
  });
  if (!matches.rows.length) return null;
  return JSON.parse(matches.rows[0].savedata);
}
window.ArcadeSaves = { saveGameData, loadGameData };

$("#show-login").addEventListener("click", () => setMode("login"));
$("#show-signup").addEventListener("click", () => setMode("signup"));
$("#account-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = $("#account-email").value.trim();
  const password = $("#account-password").value;
  const username = $("#account-username").value.trim();
  const submit = $("#account-submit");
  submit.disabled = true;
  submit.textContent = mode === "signup" ? "Creating…" : "Logging in…";
  try {
    if (mode === "signup") {
      if (username.length < 3) throw new Error("Username must be at least 3 characters.");
      await account.create({ userId: ID.unique(), email, password, name: username });
      await account.createEmailPasswordSession({ email, password });
    } else {
      await account.createEmailPasswordSession({ email, password });
    }
    const signedInUser = await account.get();
    showSignedIn(signedInUser);
    try { await syncProfileDirectory(signedInUser, signedInUser.name || username || "Arcade player"); }
    catch (profileError) { console.warn("Profile directory setup will retry when the profile is saved:", profileError); }
    status("You're signed in.");
  } catch (error) {
    status(networkHelp(error), true);
  } finally {
    submit.disabled = false;
    submit.textContent = mode === "signup" ? "Create account" : "Log in";
  }
});
$("#account-logout").addEventListener("click", async () => {
  try {
    await account.deleteSession({ sessionId: "current" });
    showSignedOut();
    $("#account-form").reset();
    setMode("login");
  } catch (error) {
    $("#profile-email").textContent = error.message || "Couldn't log out.";
  }
});

const testButton = $("#test-cloud-save");
if (testButton) {
  testButton.addEventListener("click", async () => {
    testButton.disabled = true;
    testButton.textContent = "Testing…";
    try {
      const sample = { test: true, message: "Arcade cloud saves are connected.", checkedAt: new Date().toISOString() };
      await saveGameData("__arcade_connection_test__", sample);
      const loaded = await loadGameData("__arcade_connection_test__");
      if (!loaded || loaded.message !== sample.message) throw new Error("The save was written but could not be verified.");
      saveStatus("Connected! Test save created and loaded successfully.");
    } catch (error) {
      saveStatus(error.message || "Cloud save test failed.", true);
    } finally {
      testButton.disabled = false;
      testButton.textContent = "Test cloud saves";
    }
  });
}
$("#profile-avatar-choice").addEventListener("change", renderProfilePreview);
$("#profile-banner-choice").addEventListener("change", renderProfilePreview);
$("#save-profile").addEventListener("click", saveProfileCustomization);
setMode("login");
checkSession();
