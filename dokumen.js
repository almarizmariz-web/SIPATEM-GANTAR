/* =========================================
   SELURUH DOKUMEN — ARSIP GABUNGAN
========================================= */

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

let allDocuments = [];

/* =========================================
   DATABASE
========================================= */

function openArchiveDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/* =========================================
   LOAD ALL DOCUMENTS
========================================= */

async function loadAllDocuments() {
    try {
        const db = await openArchiveDB();

        const transaction = db.transaction(STORE_NAME, "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
            // Ambil seluruh data dari 7 desa
            allDocuments = request.result.filter(file =>
                villages[file.villageId]
            );

            updateStatistics();
            renderDocuments();

            db.close();
        };

        request.onerror = () => {
            console.error("Gagal mengambil dokumen:", request.error);
            db.close();
        };

    } catch (error) {
        console.error("Database gagal dibuka:", error);
    }
}

/* =========================================
   STATISTICS
========================================= */

function updateStatistics() {
    const total = allDocuments.length;

    const oldFiles = allDocuments.filter(file =>
        file.folder === "lama"
    ).length;

    const newFiles = allDocuments.filter(file =>
        file.folder === "terbaru"
    ).length;

    document.getElementById("allTotal").textContent = total;
    document.getElementById("oldTotal").textContent = oldFiles;
    document.getElementById("newTotal").textContent = newFiles;

    document.getElementById("documentSubtitle").textContent =
        `${total} dokumen tersimpan dari 7 desa`;
}

/* =========================================
   RENDER TABLE
========================================= */

function renderDocuments() {
    const tbody = document.getElementById("allDocumentsBody");
    const emptyState = document.getElementById("documentEmpty");

    const search = document.getElementById("searchDocument")
        .value.toLowerCase().trim();

    const villageFilter = document.getElementById("filterVillage").value;
    const folderFilter = document.getElementById("filterFolder").value;

    const filtered = allDocuments.filter(file => {
        const villageName = villages[file.villageId] || "";
        const title = file.title || "";
        const fileName = file.fileName || "";

        const matchesSearch =
            title.toLowerCase().includes(search) ||
            fileName.toLowerCase().includes(search) ||
            villageName.toLowerCase().includes(search);

        const matchesVillage =
            !villageFilter || file.villageId === villageFilter;

        const matchesFolder =
            !folderFilter || file.folder === folderFilter;

        return matchesSearch && matchesVillage && matchesFolder;
    });

    // Urutkan berdasarkan tanggal terbaru
    filtered.sort((a, b) => {
        return new Date(b.uploadDate || 0) -
               new Date(a.uploadDate || 0);
    });

    tbody.innerHTML = "";

    filtered.forEach((file, index) => {
        const tr = document.createElement("tr");

        const villageName = villages[file.villageId] || "Tidak diketahui";

        const folderName = file.folder === "lama"
            ? "Arsip Lama"
            : "Arsip Terbaru";

        const uploadDate = file.uploadDate
            ? new Date(file.uploadDate).toLocaleDateString("id-ID")
            : "-";

        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>
                <strong>${escapeHTML(file.title || file.fileName || "-")}</strong>
            </td>
            <td>${escapeHTML(villageName)}</td>
            <td>${folderName}</td>
            <td>${escapeHTML(file.fileType || "-")}</td>
            <td>${uploadDate}</td>
            <td>
                <button class="text-button"
                    onclick="downloadDocument('${file.id}')">
                    <i class="fa-solid fa-download"></i>
                </button>
            </td>
        `;

        tbody.appendChild(tr);
    });

    emptyState.style.display = filtered.length ? "none" : "flex";

    document.getElementById("documentCount").textContent =
        `Menampilkan ${filtered.length} dari ${allDocuments.length} dokumen`;
}

/* =========================================
   DOWNLOAD DOCUMENT
========================================= */

function downloadDocument(id) {
    const file = allDocuments.find(item =>
        String(item.id) === String(id)
    );

    if (!file || !file.fileData) {
        alert("File tidak ditemukan.");
        return;
    }

    const url = URL.createObjectURL(file.fileData);
    const link = document.createElement("a");

    link.href = url;
    link.download = file.fileName || file.title || "dokumen";

    link.click();

    URL.revokeObjectURL(url);
}

/* =========================================
   ESCAPE HTML
========================================= */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[char]));
}

/* =========================================
   FILTER EVENTS
========================================= */

document.getElementById("searchDocument")
    .addEventListener("input", renderDocuments);

document.getElementById("filterVillage")
    .addEventListener("change", renderDocuments);

document.getElementById("filterFolder")
    .addEventListener("change", renderDocuments);

/* =========================================
   INITIALIZATION
========================================= */

loadAllDocuments();