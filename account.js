// Arcade account connection
// These are public project settings, not secret keys. Fill them in after adding your Web platform in Appwrite.
const APPWRITE_ENDPOINT = "https://YOUR-REGION.cloud.appwrite.io/v1";
const APPWRITE_PROJECT_ID = "YOUR_APPWRITE_PROJECT_ID";

const { Client, Account, ID } = window.Appwrite;
const client = new Client();
const configured = !APPWRITE_ENDPOINT.includes("YOUR-REGION") && !APPWRITE_PROJECT_ID.includes("YOUR_APPWRITE");
if (configured) {
  client.setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID);
}
const account = configured ? new Account(client) : null;

const $ = (selector) => document.querySelector(selector);
let mode = "login";

function status(message, isError = false) {
  const target = $("#account-status");
  target.textContent = message;
  target.classList.toggle("is-error", isError);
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
  status(configured ? (signup ? "Create your Arcade player account." : "Welcome back.") : "Appwrite project details still need to be added.");
}
function showSignedIn(user) {
  $("#account-signed-out").hidden = true;
  $("#account-signed-in").hidden = false;
  $("#profile-name").textContent = user.name || "Arcade player";
  $("#profile-email").textContent = user.email || "";
}
async function checkSession() {
  if (!configured) return;
  try {
    const user = await account.get();
    showSignedIn(user);
  } catch {
    $("#account-signed-out").hidden = false;
    $("#account-signed-in").hidden = true;
  }
}

$("#show-login").addEventListener("click", () => setMode("login"));
$("#show-signup").addEventListener("click", () => setMode("signup"));
$("#account-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!configured) {
    status("Appwrite isn't connected yet. We'll add your project endpoint and project ID next.", true);
    return;
  }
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
      showSignedIn(await account.get());
    } else {
      await account.createEmailPasswordSession({ email, password });
      showSignedIn(await account.get());
    }
  } catch (error) {
    status(error.message || "Something went wrong. Please try again.", true);
  } finally {
    submit.disabled = false;
    submit.textContent = mode === "signup" ? "Create account" : "Log in";
  }
});
$("#account-logout").addEventListener("click", async () => {
  try {
    await account.deleteSession({ sessionId: "current" });
    $("#account-signed-in").hidden = true;
    $("#account-signed-out").hidden = false;
    $("#account-form").reset();
    setMode("login");
  } catch (error) {
    $("#profile-email").textContent = error.message || "Couldn't log out.";
  }
});
setMode("login");
checkSession();
