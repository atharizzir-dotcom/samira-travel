
const supabaseClient = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);


// NAVBAR SCROLL
const navbar = document.getElementById("navbar");

function handleNavbarScroll() {
  if (!navbar) return;

  navbar.classList.toggle(
    "scrolled",
    window.scrollY > 40
  );
}

window.addEventListener("scroll", handleNavbarScroll);
handleNavbarScroll();


// MOBILE MENU
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");

    menuToggle.setAttribute(
      "aria-expanded",
      String(isOpen)
    );
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}


// REVEAL ANIMATION
const revealElements = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12
    }
  );

  revealElements.forEach((element) => {
    revealObserver.observe(element);
  });
} else {
  revealElements.forEach((element) => {
    element.classList.add("visible");
  });
}


// FORMAT HARGA
function formatPackagePrice(price) {
  if (price === null || price === undefined || price === "") {
    return "Hubungi kami";
  }

  const numericPrice = Number(price);

  if (!Number.isFinite(numericPrice)) {
    return "Hubungi kami";
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(numericPrice);
}


// LOAD PACKAGES FROM SUPABASE
async function loadPackages() {
  const packageGrid = document.getElementById("packageGrid");

  if (!packageGrid) return;

  packageGrid.innerHTML =
    '<div class="package-loading">Memuat paket Umrah...</div>';

  try {
    const { data, error } = await supabaseClient
      .from("packages")
      .select("id, name, description, price, facilities")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    packageGrid.innerHTML = "";

    if (!data || data.length === 0) {
      packageGrid.innerHTML =
        '<div class="package-empty">Belum ada paket Umrah yang tersedia saat ini.</div>';
      return;
    }

    data.forEach((item) => {
      const card = document.createElement("article");
      card.className = "package-card";

      const top = document.createElement("div");
      top.className = "package-card-top";

      const packageName = document.createElement("span");
      packageName.textContent = item.name || "Paket Umrah";

      top.appendChild(packageName);

      const body = document.createElement("div");
      body.className = "package-card-body";

      const title = document.createElement("h3");
      title.textContent = item.name || "Paket Umrah";

      const description = document.createElement("p");
      description.className = "package-description";
      description.textContent =
        item.description || "Hubungi tim SAMIRA TRAVEL untuk informasi paket.";

      const facilities = document.createElement("p");
      facilities.className = "package-facilities";
      facilities.textContent =
        item.facilities
          ? "Fasilitas: " + item.facilities
          : "Informasi fasilitas dapat ditanyakan kepada tim kami.";

      const priceLabel = document.createElement("span");
      priceLabel.className = "package-price-label";
      priceLabel.textContent = "HARGA PAKET";

      const price = document.createElement("p");
      price.className = "package-price";
      price.textContent = formatPackagePrice(item.price);

      const action = document.createElement("a");
      action.className = "package-action";
      action.href = "#pendaftaran";
      action.textContent = "Daftar Paket Ini →";

      body.append(
        title,
        description,
        facilities,
        priceLabel,
        price,
        action
      );

      card.append(top, body);
      packageGrid.appendChild(card);
    });

  } catch (error) {
    console.error("Gagal memuat paket:", error.message);

    packageGrid.innerHTML =
      '<div class="package-empty">Paket belum dapat dimuat. Silakan muat ulang halaman atau hubungi SAMIRA TRAVEL.</div>';
  }
}


// FOOTER YEAR
const currentYear = document.getElementById("currentYear");

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}


// START
loadPackages();


/* Editorial reveal motion enhancement */
(() => {
  document.documentElement.classList.add("samira-motion-ready");
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach(el => el.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
  items.forEach(el => observer.observe(el));
})();


// SAMIRA PREMIUM LOADER
(() => {
  const loader = document.getElementById("samiraLoader");
  if (!loader) return;
  const finish = () => {
    window.setTimeout(() => {
      loader.classList.add("is-hidden");
      document.body.classList.remove("is-loading");
      window.setTimeout(() => loader.remove(), 850);
    }, 450);
  };
  if (document.readyState === "complete") finish();
  else window.addEventListener("load", finish, { once: true });
})();
