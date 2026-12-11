
const registrationClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);

const registrationForm = document.getElementById("registrationForm");
const packageSelect = document.getElementById("regPackage");
const registrationMessage = document.getElementById("registrationMessage");
const registrationSubmit = document.getElementById("registrationSubmit");

async function loadRegistrationPackages() {
  packageSelect.innerHTML =
    '<option value="">Memuat pilihan paket...</option>';

  const { data, error } = await registrationClient
    .from("packages")
    .select("id, name")
    .eq("is_published", true);

  if (error) {
    console.error("ERROR PAKET:", error.message, error.details, error.code);

    packageSelect.innerHTML =
      '<option value="">Paket gagal dimuat</option>';
    return;
  }

  if (!data || data.length === 0) {
    packageSelect.innerHTML =
      '<option value="">Belum ada paket tersedia</option>';
    return;
  }

  packageSelect.innerHTML =
    '<option value="">Pilih paket Umrah</option>';

  data.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.name;
    packageSelect.appendChild(option);
  });
}

registrationForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const fullName = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const phone = document.getElementById("regPhone").value.trim();
  const packageId = packageSelect.value;
  const notes = document.getElementById("regNotes").value.trim();

  if (!fullName || !phone || !packageId) {
    registrationMessage.textContent =
      "Mohon lengkapi nama, nomor WhatsApp, dan paket.";
    registrationMessage.className = "error";
    return;
  }

  registrationSubmit.disabled = true;
  registrationSubmit.textContent = "Mengirim...";

  try {
    const { error } = await registrationClient
      .from("registrations")
      .insert({
        full_name: fullName,
        email: email || null,
        phone,
        package_id: packageId,
        notes: notes || null
      });

    if (error) throw error;

    registrationMessage.textContent =
      "Pendaftaran berhasil dikirim. Terima kasih telah menghubungi SAMIRA TRAVEL.";
    registrationMessage.className = "success";
    registrationForm.reset();

  } catch (error) {
    console.error("Pendaftaran gagal:", error.message);

    registrationMessage.textContent =
      "Pendaftaran belum berhasil dikirim. Silakan coba kembali.";
    registrationMessage.className = "error";

  } finally {
    registrationSubmit.disabled = false;
    registrationSubmit.textContent = "Kirim Pendaftaran";
  }
});

loadRegistrationPackages();
