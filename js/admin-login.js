import { supabase } from "./supabaseClient.js";

const adminForm = document.getElementById("admin-form");
const adminMessage = document.getElementById("admin-preview-message");
const adminSubmit = document.getElementById("admin-submit");

adminForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  adminMessage.hidden = true;
  adminMessage.textContent = "";

  const email = document.getElementById("admin-email").value.trim();
  const password = document.getElementById("admin-password").value;

  adminSubmit.disabled = true;
  const originalLabel = adminSubmit.textContent;
  adminSubmit.textContent = "Signing in...";

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    const { data: adminRow, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (adminError) throw adminError;

    if (!adminRow) {
      await supabase.auth.signOut();
      throw new Error("This account is not an admin.");
    }

    window.location.href = "./admin.html";
  } catch (error) {
    adminMessage.hidden = false;
    adminMessage.textContent = error.message || "Something went wrong.";
  } finally {
    adminSubmit.disabled = false;
    adminSubmit.textContent = originalLabel;
  }
});