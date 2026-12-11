const supabaseClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  loginButton.disabled = true;
  loginButton.textContent = "Memeriksa akun...";
  loginMessage.textContent = "";

  try {
    const { data, error } =
      await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    const user = data.user;

    const { data: profile, error: profileError } =
      await supabaseClient
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .maybeSingle();

    if (profileError) throw profileError;

    if (!profile || !["admin_utama", "operator"].includes(profile.role)) {
      await supabaseClient.auth.signOut();
      throw new Error("Akun tidak memiliki izin dashboard.");
    }

    window.location.href = "dashboard.html";

  } catch (error) {
    loginMessage.textContent =
      error.message || "Login gagal. Silakan coba kembali.";

    loginMessage.style.color = "#c0392b";

  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Masuk ke Dashboard";
  }
});