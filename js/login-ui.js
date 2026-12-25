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

function setMode(signup) {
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
find("#account-form").addEventListener("submit", (event) => {
  event.preventDefault();
  find("#account-message").textContent = "This form is a visual preview. Account sign-in is not connected yet.";
});
