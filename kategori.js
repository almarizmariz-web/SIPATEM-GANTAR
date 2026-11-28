
const DB_NAME = "ArsipBantarwaruFileManager";
const DB_VERSION = 1;
const STORE_NAME = "files";

const villages = {
    mekarwaru: "Mekarwaru",
    bantarwaru: "Bantarwaru",
    gantar: "Gantar",
    mekarjaya: "Mekarjaya",
    situraja: "Situraja",
    sanca: "Sanca",
    baleraja: "Baleraja"
};

const categories = [
    {
        id: "administrasi",
        name: "Administrasi Umum",
        icon: "fa-file-lines",
        color: "icon-blue",
        description: "Dokumen administrasi umum"
    },
    {
        id: "kepegawaian",
        name: "Kepegawaian",
        icon: "fa-users",
        color: "icon-green",
        description: "Dokumen kepegawaian"
    },
    {
        id: "pemerintahan",
        name: "Pemerintahan Desa",
        icon: "fa-building",
        color: "icon-purple",
        description: "Dokumen pemerintahan desa"
    },
    {
        id: "perencanaan",
        name: "Perencanaan & Pelaporan",
        icon: "fa-chart-line",
        color: "icon-blue",
        description: "Dokumen perencanaan dan laporan"
    },
    {
        id: "peraturan",
        name: "Peraturan & Keputusan",
        icon: "fa-scale-balanced",
        color: "icon-orange",
        description: "Dokumen peraturan dan keputusan"
    },
    {
        id: "pertanahan",
        name: "Pertanahan",
        icon: "fa-map",
        color: "icon-green",
        description: "Dokumen administrasi pertanahan"
    },
    {
        id: "korespondensi",
        name: "Surat & Korespondensi",
        icon: "fa-envelope",
        color: "icon-purple",
        description: "Surat masuk dan surat keluar"
    },
    {
        id: "lainnya",
        name: "Lainnya",
        icon: "fa-box-archive",
        color: "icon-orange",
        description: "Dokumen kategori lainnya"
    }
];

let categoryFiles = [];
let activeCategory = "";


/* =========================================
   DATABASE
========================================= */

function openCategoryDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}


/* =========================================
   LOAD DATA
========================================= */

async function loadCategoryFiles() {
    try {
        const db = await openCategoryDB();

        const transaction = db.transaction(STORE_NAME, "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
            categoryFiles = request.result.filter(file =>
                villages[file.villageId]
            );

            db.close();

            renderCategoryStatistics();
            renderCategoryCards();
            renderCategoryDocuments();
        };

        request.onerror = () => {
            console.error("Gagal membaca data arsip.");
            db.close();
        };

    } catch (error) {
        console.error("Database kategori gagal dibuka:", error);
    }
}


/* =========================================
   HELPERS
========================================= */

// Mendukung kategori tersimpan dalam bentuk ID
// atau nama kategori.
function getCategoryValue(file) {
    return String(
        file.categoryId ||
        file.category ||
        file.categoryName ||
        ""
    ).trim().toLowerCase();
}

function getCategoryInfo(file) {
    const value = getCategoryValue(file);

    return categories.find(category =>
        category.id === value ||
        category.name.toLowerCase() === value
    );
}

function escapeCategoryHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[char]));
}

function getUploadDate(file) {
    if (!file.uploadDate) return "-";

    const date = new Date(file.uploadDate);

    if (isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

function getFolderName(folder) {
    if (folder === "lama") return "Arsip Lama";
    if (folder === "terbaru") return "Arsip Terbaru";
    return "-";
}


/* =========================================
   STATISTICS
========================================= */

function renderCategoryStatistics() {
    const categorized = categoryFiles.filter(file =>
        getCategoryInfo(file)
    );

    const uncategorized = categoryFiles.filter(file =>
        !getCategoryInfo(file)
    );

    const categoryCounts = categories.map(category => ({
        ...category,
        count: categoryFiles.filter(file =>
            getCategoryValue(file) === category.id ||
            getCategoryValue(file) === category.name.toLowerCase()
        ).length
    }));

    const topCategory = categoryCounts.reduce((top, item) =>
        item.count > top.count ? item : top
    , { name: "-", count: 0 });

    document.getElementById("categoryTotal").textContent =
        categories.length;

    document.getElementById("categorizedTotal").textContent =
        categorized.length;

    document.getElementById("uncategorizedTotal").textContent =
        uncategorized.length;

    document.getElementById("topCategory").textContent =
        topCategory.count > 0 ? topCategory.name : "-";

    document.getElementById("topCategoryCount").textContent =
        topCategory.count > 0
            ? `${topCategory.count} dokumen`
            : "Belum ada data";
}


/* =========================================
   CATEGORY CARDS
========================================= */

function renderCategoryCards() {
    const container = document.getElementById("categoryCards");

    container.innerHTML = "";

    const allCount = categoryFiles.length;

    // Kartu semua kategori
    container.innerHTML += `
        <button class="quick-card category-card ${
            activeCategory === "" ? "selected-category" : ""
        }" data-category="">
            <div class="quick-icon icon-blue">
                <i class="fa-solid fa-layer-group"></i>
            </div>

            <div>
                <strong>Semua Kategori</strong>
                <span>${allCount} dokumen</span>
            </div>

            <i class="fa-solid fa-arrow-right quick-arrow"></i>
        </button>
    `;

    categories.forEach(category => {
        const count = categoryFiles.filter(file =>
            getCategoryValue(file) === category.id ||
            getCategoryValue(file) === category.name.toLowerCase()
        ).length;

        container.innerHTML += `
            <button class="quick-card category-card ${
                activeCategory === category.id ? "selected-category" : ""
            }" data-category="${category.id}">

                <div class="quick-icon ${category.color}">
                    <i class="fa-solid ${category.icon}"></i>
                </div>

                <div>
                    <strong>${escapeCategoryHTML(category.name)}</strong>
                    <span>${count} dokumen</span>
                </div>

                <i class="fa-solid fa-arrow-right quick-arrow"></i>
            </button>
        `;
    });

    // Klik kartu kategori
    container.querySelectorAll(".category-card").forEach(card => {
        card.addEventListener("click", () => {
            activeCategory = card.dataset.category;

            renderCategoryCards();
            renderCategoryDocuments();
        });
    });
}


/* =========================================
   DOCUMENT TABLE
========================================= */

function renderCategoryDocuments() {
    const tbody = document.getElementById("categoryDocumentBody");
    const emptyState = document.getElementById("categoryEmpty");

    const search = document.getElementById("categorySearch")
        .value.trim().toLowerCase();

    const villageFilter =
        document.getElementById("categoryVillageFilter").value;

    let filtered = categoryFiles.filter(file => {
        const category = getCategoryInfo(file);
        const villageName = villages[file.villageId] || "";
        const title = file.title || "";
        const fileName = file.fileName || "";

        const matchesCategory = !activeCategory ||
            getCategoryValue(file) === activeCategory ||
            (category && category.id === activeCategory);

        const matchesVillage = !villageFilter ||
            file.villageId === villageFilter;

        const matchesSearch =
            title.toLowerCase().includes(search) ||
            fileName.toLowerCase().includes(search) ||
            villageName.toLowerCase().includes(search) ||
            (category && category.name.toLowerCase().includes(search));

        return matchesCategory && matchesVillage && matchesSearch;
    });

    filtered.sort((a, b) =>
        new Date(b.uploadDate || 0) -
        new Date(a.uploadDate || 0)
    );

    tbody.innerHTML = "";

    filtered.forEach((file, index) => {
        const category = getCategoryInfo(file);
        const villageName = villages[file.villageId] || "Tidak diketahui";

        const categoryName = category
            ? category.name
            : "Belum Dikategorikan";

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td>${index + 1}</td>

            <td>
                <strong>
                    ${escapeCategoryHTML(file.title || file.fileName || "-")}
                </strong>
            </td>

            <td>${escapeCategoryHTML(villageName)}</td>

            <td>${escapeCategoryHTML(categoryName)}</td>

            <td>${escapeCategoryHTML(getFolderName(file.folder))}</td>

            <td>${escapeCategoryHTML(getUploadDate(file))}</td>
        `;

        tbody.appendChild(tr);
    });

    const selected = categories.find(category =>
        category.id === activeCategory
    );

    document.getElementById("categoryDocumentTitle").textContent =
        selected ? selected.name : "Semua Dokumen Kategori";

    document.getElementById("categoryDocumentSubtitle").textContent =
        selected
            ? `Dokumen ${selected.name}`
            : "Daftar seluruh dokumen arsip";

    emptyState.style.display = filtered.length ? "none" : "flex";

    document.getElementById("categoryDocumentCount").textContent =
        `Menampilkan ${filtered.length} dokumen`;
}


/* =========================================
   EVENTS
========================================= */

document.getElementById("categorySearch")
    .addEventListener("input", renderCategoryDocuments);

document.getElementById("categoryVillageFilter")
    .addEventListener("change", renderCategoryDocuments);

document.getElementById("resetCategory")
    .addEventListener("click", () => {
        activeCategory = "";

        document.getElementById("categorySearch").value = "";
        document.getElementById("categoryVillageFilter").value = "";

        renderCategoryCards();
        renderCategoryDocuments();
    });



loadCategoryFiles();
