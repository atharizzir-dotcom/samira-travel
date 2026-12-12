
const registrationClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);

const registrationForm = document.getElementById("registrationForm");
const packageSelect = document.getElementById("regPackage");
const registrationMessage = document.getElementById("registrationMessage");
const registrationSubmit = document.getElementById("registrationSubmit");

const SAMIRA_WHATSAPP = "6282299921987";

let registrationPackages = [];

// MEMUAT PAKET UMRAH
async function loadRegistrationPackages() {
  packageSelect.innerHTML =
    '<option value="">Memuat pilihan paket...</option>';

  const { data, error } = await registrationClient
    .from("packages")
    .select("*")
    .eq("is_published", true);

  if (error) {
    console.error("ERROR PAKET:", error);
    packageSelect.innerHTML =
      '<option value="">Paket gagal dimuat</option>';
    return;
  }

  if (!data || data.length === 0) {
    packageSelect.innerHTML =
      '<option value="">Belum ada paket tersedia</option>';
    return;
  }

  registrationPackages = data;

  packageSelect.innerHTML =
    '<option value="">Pilih paket Umrah</option>';

  data.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.name;
    packageSelect.appendChild(option);
  });
}

// FORMAT TANGGAL DAN WAKTU WIB
function getBookingDateTime() {
  const now = new Date();

  const date = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(now);

  const time = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(now);

  return {
    date,
    time: time.replace(".", ":") + " WIB"
  };
}

// FORMAT HARGA
function formatPrice(value) {
  if (value === null || value === undefined || value === "") {
    return "Hubungi admin untuk informasi harga";
  }

  if (typeof value === "number" || !isNaN(Number(value))) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(value));
  }

  return String(value);
}

// TOMBOL PENDAFTARAN WHATSAPP
registrationForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const packageId = packageSelect.value;

  if (!packageId) {
    registrationMessage.textContent =
      "Silakan pilih paket Umrah terlebih dahulu.";
    registrationMessage.className = "error";
    return;
  }

  const selectedPackage = registrationPackages.find(
    item => String(item.id) === String(packageId)
  );

  if (!selectedPackage) {
    registrationMessage.textContent =
      "Paket tidak ditemukan. Silakan muat ulang halaman.";
    registrationMessage.className = "error";
    return;
  }

  const booking = getBookingDateTime();

  const packageName = selectedPackage.name || "Paket Umrah";

  const description =
    selectedPackage.description || "Belum ada keterangan";

  const price = formatPrice(selectedPackage.price);

  const facilities =
    selectedPackage.facilities ||
    "Silakan tanyakan kepada tim SAMIRA TRAVEL";

  const message = [
    "Assalamualaikum Kak, saya ingin memesan paket Umrah SAMIRA TRAVEL.",
    "",
    "INFORMASI PEMESANAN",
    `Tanggal Pemesanan: ${booking.date}`,
    `Waktu Pemesanan: ${booking.time}`,
    "",
    "DETAIL PAKET PERJALANAN",
    `Nama Paket: ${packageName}`,
    `Deskripsi: ${description}`,
    `Harga: ${price}`,
    `Fasilitas: ${facilities}`,
    "",
    "Mohon informasi lebih lanjut mengenai pemesanan paket ini.",
    "Terima kasih."
  ].join("\n");

  const whatsappUrl =
    `https://wa.me/${SAMIRA_WHATSAPP}?text=${encodeURIComponent(message)}`;

  registrationSubmit.disabled = true;
  registrationSubmit.textContent = "Membuka WhatsApp...";

  registrationMessage.textContent =
    "Mengarahkan ke WhatsApp...";

  registrationMessage.className = "success";

  const whatsappWindow = window.open(whatsappUrl, "_blank");

  if (!whatsappWindow) {
    window.location.href = whatsappUrl;
  }

  registrationSubmit.disabled = false;
  registrationSubmit.innerHTML =
    'Lanjut WhatsApp <span>→</span>';
});

// JALANKAN
loadRegistrationPackages();
