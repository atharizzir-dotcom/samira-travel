
const supabaseClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);

let currentProfile = null;

// =====================================
// LOGIN DAN AKSES OPERATOR
// =====================================

async function initDashboard() {
  try {
    const { data: { session }, error } =
      await supabaseClient.auth.getSession();

    if (error) throw error;

    if (!session) {
      window.location.href = "login.html";
      return;
    }

    const { data: profile, error: profileError } =
      await supabaseClient
        .from("profiles")
        .select("full_name, role")
        .eq("id", session.user.id)
        .maybeSingle();

    if (profileError) throw profileError;

    if (!profile || !["admin_utama", "operator"].includes(profile.role)) {
      await supabaseClient.auth.signOut();
      window.location.href = "login.html";
      return;
    }

    currentProfile = profile;

    const profileBox = document.querySelector(".operator-profile");

    if (profileBox) {
      profileBox.querySelector("strong").textContent = profile.full_name;
      profileBox.querySelector("small").textContent =
        profile.role === "admin_utama" ? "Admin Utama" : "Operator";
    }

    if (profile.role !== "admin_utama") {
      document.querySelector("#operators")?.classList.add("hidden");
      document.querySelector('a[href="#operators"]')?.classList.add("hidden");
    }

    setupPackageForm();
    setupRegistrationEvents();

    await loadPackages();
    await loadRegistrations();

  } catch (error) {
    console.error("Dashboard error:", error);
    alert("Gagal memeriksa akses akun. Silakan login kembali.");

    await supabaseClient.auth.signOut();
    window.location.href = "login.html";
  }
}

// =====================================
// MEMUAT PAKET
// =====================================

async function loadPackages() {
  const packageList = document.getElementById("packageList");
  const totalPackages = document.getElementById("totalPackages");

  try {
    const { data, error } = await supabaseClient
      .from("packages")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    totalPackages.textContent = data.length;

    if (!data || data.length === 0) {
      packageList.innerHTML = `
        <div class="empty-panel">
          <h3>Belum ada paket Umrah</h3>
          <p>Tambahkan paket melalui pengelolaan paket.</p>
        </div>
      `;
      return;
    }

    packageList.innerHTML = data.map(pkg => `
      <article class="package-card">
        <h3>${escapeHTML(pkg.name)}</h3>

        <p>${escapeHTML(pkg.description || "Belum ada deskripsi.")}</p>

        <p>
          <strong>Harga:</strong>
          ${
            pkg.price !== null
              ? "Rp " + Number(pkg.price).toLocaleString("id-ID")
              : "Belum ditentukan"
          }
        </p>

        <p>
          <strong>Fasilitas:</strong><br>
          ${escapeHTML(pkg.facilities || "Belum ditentukan")}
        </p>

        <small>
          Status: ${pkg.is_published ? "Dipublikasikan" : "Draft"}
        </small>

        <div class="package-actions">
          <button type="button" onclick="editPackage('${pkg.id}')">
            Edit
          </button>

          <button type="button" onclick="deletePackage('${pkg.id}')">
            Hapus
          </button>
        </div>
      </article>
    `).join("");

  } catch (error) {
    console.error("Gagal memuat paket:", error);
    packageList.textContent = "Gagal memuat data paket.";
  }
}

// =====================================
// FORM PAKET
// =====================================

function setupPackageForm() {
  const addButton = document.getElementById("addPackageButton");
  const cancelButton = document.getElementById("cancelPackageButton");
  const packageForm = document.getElementById("packageForm");
  const formContainer = document.getElementById("packageFormContainer");

  if (!addButton || !cancelButton || !packageForm || !formContainer) {
    return;
  }

  addButton.addEventListener("click", () => {
    resetPackageForm();
    formContainer.hidden = false;
    document.getElementById("packageName").focus();
    formContainer.scrollIntoView({ behavior: "smooth" });
  });

  cancelButton.addEventListener("click", () => {
    resetPackageForm();
    formContainer.hidden = true;
  });

  packageForm.addEventListener("submit", async event => {
    event.preventDefault();

    const saveButton = document.getElementById("savePackageButton");
    const message = document.getElementById("packageFormMessage");

    const packageId = packageForm.dataset.editId;

    const name = document.getElementById("packageName").value.trim();
    const description = document.getElementById("packageDescription").value.trim();
    const priceValue = document.getElementById("packagePrice").value;
    const facilities = document.getElementById("packageFacilities").value.trim();
    const isPublished = document.getElementById("packagePublished").checked;

    if (!name) {
      message.textContent = "Nama paket wajib diisi.";
      return;
    }

    const price = priceValue === "" ? null : Number(priceValue);

    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      message.textContent = "Harga paket tidak valid.";
      return;
    }

    const packageData = {
      name,
      description,
      price,
      facilities,
      is_published: isPublished
    };

    saveButton.disabled = true;
    saveButton.textContent = "Menyimpan...";
    message.textContent = "";

    try {
      let result;

      if (packageId) {
        result = await supabaseClient
          .from("packages")
          .update(packageData)
          .eq("id", packageId);
      } else {
        result = await supabaseClient
          .from("packages")
          .insert(packageData);
      }

      if (result.error) throw result.error;

      resetPackageForm();
      formContainer.hidden = true;

      await loadPackages();

    } catch (error) {
      console.error("Gagal menyimpan paket:", error);
      message.textContent = error.message || "Gagal menyimpan paket.";

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Simpan Paket";
    }
  });
}

function resetPackageForm() {
  const form = document.getElementById("packageForm");

  form.reset();
  delete form.dataset.editId;

  document.querySelector("#packageForm h3").textContent =
    "Tambah Paket Umrah";

  document.getElementById("savePackageButton").textContent =
    "Simpan Paket";

  document.getElementById("packageFormMessage").textContent = "";
}

// =====================================
// EDIT PAKET
// =====================================

async function editPackage(id) {
  try {
    const { data, error } = await supabaseClient
      .from("packages")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    const form = document.getElementById("packageForm");
    const container = document.getElementById("packageFormContainer");

    form.dataset.editId = data.id;

    document.getElementById("packageName").value = data.name || "";
    document.getElementById("packageDescription").value = data.description || "";
    document.getElementById("packagePrice").value = data.price ?? "";
    document.getElementById("packageFacilities").value = data.facilities || "";
    document.getElementById("packagePublished").checked = !!data.is_published;

    document.querySelector("#packageForm h3").textContent =
      "Edit Paket Umrah";

    document.getElementById("savePackageButton").textContent =
      "Simpan Perubahan";

    container.hidden = false;
    container.scrollIntoView({ behavior: "smooth" });

  } catch (error) {
    console.error("Gagal membuka paket:", error);
    alert("Gagal membuka data paket.");
  }
}

// =====================================
// HAPUS PAKET
// =====================================

async function deletePackage(id) {
  if (!confirm("Apakah kamu yakin ingin menghapus paket ini?")) return;

  try {
    const { error } = await supabaseClient
      .from("packages")
      .delete()
      .eq("id", id);

    if (error) throw error;

    alert("Paket berhasil dihapus.");
    await loadPackages();

  } catch (error) {
    console.error("Gagal menghapus paket:", error);
    alert("Gagal menghapus paket: " + error.message);
  }
}

// =====================================
// MEMUAT PENDAFTARAN JAMAAH
// =====================================

async function loadRegistrations() {
  const registrationList = document.getElementById("registrationsList");
  const registrationCount = document.getElementById("registrationCount");

  registrationList.innerHTML = `
    <div class="empty-panel">
      <h3>Memuat data pendaftaran...</h3>
    </div>
  `;

  try {
    const { data, error } = await supabaseClient
      .from("registrations")
      .select(`
        id,
        full_name,
        email,
        phone,
        notes,
        status,
        created_at,
        package_id,
        packages(name)
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    registrationCount.textContent = data.length;

    if (!data || data.length === 0) {
      registrationList.innerHTML = `
        <div class="empty-panel">
          <h3>Belum ada pendaftaran</h3>
          <p>Pendaftaran jamaah yang masuk akan muncul di sini.</p>
        </div>
      `;
      return;
    }

    registrationList.innerHTML = data.map(item => {
      const packageData = Array.isArray(item.packages)
        ? item.packages[0]
        : item.packages;

      const packageName = packageData?.name || "Paket tidak ditemukan";

      const date = item.created_at
        ? new Date(item.created_at).toLocaleString("id-ID", {
            dateStyle: "long",
            timeStyle: "short"
          })
        : "-";

      const status = [
        "menunggu",
        "diproses",
        "diterima",
        "ditolak"
      ].includes(item.status) ? item.status : "menunggu";

      return `
        <article class="registration-card">

          <div class="registration-card-header">
            <div>
              <p class="registration-date">${escapeHTML(date)}</p>
              <h3>${escapeHTML(item.full_name)}</h3>
            </div>

            <span class="registration-status status-${status}">
              ${escapeHTML(status.toUpperCase())}
            </span>
          </div>

          <div class="registration-details">

            <p>
              <strong>Nomor WhatsApp</strong>
              ${escapeHTML(item.phone || "-")}
            </p>

            <p>
              <strong>Email</strong>
              ${escapeHTML(item.email || "-")}
            </p>

            <p>
              <strong>Paket Umrah</strong>
              ${escapeHTML(packageName)}
            </p>

            <p>
              <strong>Catatan</strong>
              ${escapeHTML(item.notes || "Tidak ada catatan.")}
            </p>

          </div>

          <div class="registration-actions">
            <label>
              Status Pendaftaran

              <select
                data-registration-status="${escapeHTML(item.id)}"
              >
                <option value="menunggu" ${status === "menunggu" ? "selected" : ""}>
                  Menunggu
                </option>

                <option value="diproses" ${status === "diproses" ? "selected" : ""}>
                  Diproses
                </option>

                <option value="diterima" ${status === "diterima" ? "selected" : ""}>
                  Diterima
                </option>

                <option value="ditolak" ${status === "ditolak" ? "selected" : ""}>
                  Ditolak
                </option>
              </select>
            </label>
          </div>

        </article>
      `;
    }).join("");

  } catch (error) {
    console.error("Gagal memuat pendaftaran:", error);

    registrationList.innerHTML = `
      <div class="empty-panel">
        <h3>Gagal memuat pendaftaran</h3>
        <p>${escapeHTML(error.message)}</p>
      </div>
    `;
  }
}

// =====================================
// EVENT PENDAFTARAN
// =====================================

function setupRegistrationEvents() {
  const registrationList = document.getElementById("registrationsList");
  const refreshButton = document.getElementById("refreshRegistrations");

  refreshButton.addEventListener("click", loadRegistrations);

  registrationList.addEventListener("change", async event => {
    const select = event.target.closest("[data-registration-status]");

    if (!select) return;

    const id = select.dataset.registrationStatus;
    const status = select.value;

    select.disabled = true;

    try {
      const { error } = await supabaseClient
        .from("registrations")
        .update({ status })
        .eq("id", id);

      if (error) throw error;

      await loadRegistrations();

    } catch (error) {
      console.error("Gagal mengubah status:", error);
      alert("Gagal mengubah status: " + error.message);
      await loadRegistrations();

    } finally {
      select.disabled = false;
    }
  });
}

// =====================================
// PENGAMAN TEKS
// =====================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// =====================================
// LOGOUT
// =====================================

document.getElementById("logoutButton").addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert("Gagal keluar. Silakan coba kembali.");
    return;
  }

  window.location.href = "login.html";
});

// =====================================
// JALANKAN DASHBOARD
// =====================================

initDashboard();
