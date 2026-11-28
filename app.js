
/* =========================================
   11. NAVIGATION — WEEK 2 (UPDATED)
========================================= */

const navLinks = document.querySelectorAll(".nav-link");
const quickCards = document.querySelectorAll(".quick-card");

function handleNavigation(pageName) {

    const pageLabels = {
        dashboard: "Dashboard",
        desa: "Arsip Desa",
        dokumen: "Seluruh Dokumen",
        kategori: "Kategori Arsip",
        qr: "QR Code Center",
        aktivitas: "Riwayat Aktivitas",
        pengaturan: "Pengaturan"
    };

    const label = pageLabels[pageName] || "Menu";

    // DASHBOARD
    if (pageName === "dashboard") {
        window.location.href = "index.html";
        return;
    }

    // ARSIP DESA
    if (pageName === "desa") {
        window.location.href = "desa.html";
        return;
    }

    // MENU YANG BELUM TERSEDIA
    showToast(
        "Menu " + label + " akan dikembangkan pada roadmap berikutnya."
    );

    if (typeof closeMenu === "function") {
        closeMenu();
    }
}


navLinks.forEach(function(link) {

    link.addEventListener("click", function(event) {

        const page = link.dataset.page;

        // Biarkan link dashboard dan arsip desa
        // berpindah sesuai href HTML
        if (page === "desa" || page === "dashboard") {
            return;
        }

        // Menu yang belum tersedia
        event.preventDefault();

        handleNavigation(page);

    });

});


// =========================================
// QUICK ACCESS NAVIGATION
quickCards.forEach(function(card) {

    card.addEventListener("click", function(event) {

        const page = card.dataset.page;

        // Jika berupa link dengan tujuan nyata,
        // biarkan browser menjalankan href-nya
        if (
            card.tagName === "A" &&
            card.getAttribute("href") &&
            card.getAttribute("href") !== "#"
        ) {
            return;
        }

        event.preventDefault();

        handleNavigation(page);

    });

});
