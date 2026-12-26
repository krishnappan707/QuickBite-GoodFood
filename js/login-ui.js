import { supabase } from "./supabaseClient.js";

const find = (selector) => document.querySelector(selector);

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("quickbite-theme", theme);
  find("#account-theme-toggle").textContent = theme === "dark" ? "Light mode" : "Dark mode";
}

setTheme(localStorage.getItem("quickbite-theme") === "dark" ? "dark" : "light");
find("#account-theme-toggle").addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

let isSignupMode = false;

function setMode(signup) {
  isSignupMode = signup;
  find("#account-title").textContent = signup ? "Create your account" : "Welcome to QuickBite";
  find("#account-intro").textContent = signup ? "Join QuickBite to get started." : "Sign in to continue to your menu.";
  find("#account-submit").textContent = signup ? "Sign up" : "Login";
  find("#login-mode").setAttribute("aria-pressed", String(!signup));
  find("#signup-mode").setAttribute("aria-pressed", String(signup));
  find("#signup-mode").hidden = signup;
  find("#login-mode").hidden = !signup;
  find("#account-password").autocomplete = signup ? "new-password" : "current-password";
  find("#account-message").textContent = "";
}

find("#login-mode").addEventListener("click", () => setMode(false));
find("#signup-mode").addEventListener("click", () => setMode(true));

// If already logged in, skip straight to the menu
supabase.auth.getSession().then(({ data }) => {
  if (data.session) window.location.href = "./index.html";
});

find("#account-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const submitButton = find("#account-submit");
  const message = find("#account-message");
  const email = find("#account-email").value.trim();
  const password = find("#account-password").value;

  submitButton.disabled = true;
  submitButton.textContent = isSignupMode ? "Signing up…" : "Signing in…";
  message.textContent = "";

  try {
    if (isSignupMode) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      message.textContent = "Account created! Check your email to confirm, then log in.";
      setMode(false);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      window.location.href = "./index.html";
    }
  } catch (error) {
    message.textContent = error.message || "Something went wrong. Try again.";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = isSignupMode ? "Sign up" : "Login";
  }
});
