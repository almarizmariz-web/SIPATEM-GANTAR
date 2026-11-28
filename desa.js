
/* =========================================================
   1. DATABASE & GLOBAL
   Satu JS untuk seluruh desa
========================================================= */

const DB_NAME = "ArsipBantarwaruFileManager";
const DB_VERSION = 1;
const STORE_NAME = "files";
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

// Identitas desa otomatis dari HTML
const VILLAGE_ID = document.body.dataset.villageId;
const VILLAGE_NAME =
  document.body.dataset.villageName || VILLAGE_ID || "Desa";

let db;
let activeFolder = null;
let currentPreviewURL = null;
let currentPreviewFileId = null;
let toastTimer = null;


/* =========================================================
   2. DOM ELEMENTS
========================================================= */

const villageView = document.getElementById("villageView");
const fileView = document.getElementById("fileView");

const totalFilesEl = document.getElementById("totalFiles");
const oldCountEl = document.getElementById("oldCount");
const newCountEl = document.getElementById("newCount");

const oldFolderBadge = document.getElementById("oldFolderBadge");
const newFolderBadge = document.getElementById("newFolderBadge");

const backToFoldersBtn = document.getElementById("backToFoldersBtn");
const currentFolderName = document.getElementById("currentFolderName");
const folderTitle = document.getElementById("folderTitle");
const folderDescription = document.getElementById("folderDescription");

const addFileBtn = document.getElementById("addFileBtn");
const searchFile = document.getElementById("searchFile");
const fileFilter = document.getElementById("fileFilter");
const fileTableBody = document.getElementById("fileTableBody");
const emptyFiles = document.getElementById("emptyFiles");

const uploadModal = document.getElementById("uploadModal");
const uploadTitle = document.getElementById("uploadTitle");
const closeUploadModalBtn = document.getElementById("closeUploadModalBtn");
const uploadForm = document.getElementById("uploadForm");

const editFileId = document.getElementById("editFileId");
const fileTitleInput = document.getElementById("fileTitle");
const fileDescriptionInput = document.getElementById("fileDescription");
const fileInput = document.getElementById("fileInput");
const editFileNote = document.getElementById("editFileNote");
const cancelUploadBtn = document.getElementById("cancelUploadBtn");
const saveFileBtn = document.getElementById("saveFileBtn");

const previewModal = document.getElementById("previewModal");
const previewTitle = document.getElementById("previewTitle");
const closePreviewBtn = document.getElementById("closePreviewBtn");
const previewArea = document.getElementById("previewArea");
const previewDownloadBtn = document.getElementById("previewDownloadBtn");

const toastEl = document.getElementById("toast");


/* =========================================================
   3. VALIDASI IDENTITAS DESA
========================================================= */

if (!VILLAGE_ID) {
  console.error(
    "ID desa belum diatur. Tambahkan data-village-id pada tag body."
  );
}


/* =========================================================
   4. OPEN INDEXEDDB
   Database tetap menggunakan nama lama agar data tidak hilang
========================================================= */

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = function (event) {
      const database = event.target.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {
          keyPath: "id"
        });
      }
    };

    request.onsuccess = function () {
      db = request.result;

      db.onversionchange = function () {
        db.close();
        showToast("Database diperbarui. Silakan muat ulang halaman.");
      };

      resolve(db);
    };

    request.onerror = function () {
      reject(request.error);
    };

    request.onblocked = function () {
      console.warn("Pembukaan database terblokir.");
    };
  });
}


/* =========================================================
   5. DATABASE REQUEST
========================================================= */

function dbRequest(mode, action, data = null) {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database belum siap."));
      return;
    }

    let transaction;

    try {
      transaction = db.transaction(STORE_NAME, mode);
    } catch (error) {
      reject(error);
      return;
    }

    const store = transaction.objectStore(STORE_NAME);
    let request;

    if (action === "getAll") {
      request = store.getAll();
    } else if (action === "put") {
      request = store.put(data);
    } else if (action === "delete") {
      request = store.delete(data);
    } else if (action === "get") {
      request = store.get(data);
    } else {
      reject(new Error("Aksi database tidak dikenal."));
      return;
    }

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}


/* =========================================================
   6. GET FILE DATA
========================================================= */

async function getAllFiles() {
  return await dbRequest("readonly", "getAll");
}

// Ambil hanya dokumen milik desa yang sedang dibuka
async function getVillageFiles() {
  const files = await getAllFiles();

  return files.filter(file => file.villageId === VILLAGE_ID);
}

async function getFileById(id) {
  return await dbRequest("readonly", "get", id);
}


/* =========================================================
   7. FOLDER NAVIGATION
========================================================= */

function openFolder(folder) {
  if (folder !== "lama" && folder !== "terbaru") return;

  activeFolder = folder;

  const isOld = folder === "lama";

  if (villageView) {
    villageView.classList.add("hidden");
  }

  if (fileView) {
    fileView.classList.add("active");
  }

  const folderLabel = isOld ? "Arsip Lama" : "Arsip Terbaru";

  if (currentFolderName) {
    currentFolderName.textContent = folderLabel;
  }

  if (folderTitle) {
    folderTitle.textContent = folderLabel;
  }

  if (folderDescription) {
    folderDescription.textContent = isOld
      ? `Kumpulan dokumen dan data administrasi arsip lama Desa ${VILLAGE_NAME}.`
      : `Kumpulan dokumen dan data administrasi arsip terbaru Desa ${VILLAGE_NAME}.`;
  }

  if (searchFile) searchFile.value = "";
  if (fileFilter) fileFilter.value = "all";

  renderFiles();
}

function backToFolders() {
  activeFolder = null;

  if (fileView) {
    fileView.classList.remove("active");
  }

  if (villageView) {
    villageView.classList.remove("hidden");
  }

  renderStatistics();
}


/* =========================================================
   8. FILE TYPE HELPERS
========================================================= */

function getExtension(fileName = "") {
  const parts = fileName.split(".");

  return parts.length > 1
    ? parts.pop().toLowerCase()
    : "";
}

function getFileCategory(fileName = "") {
  const ext = getExtension(fileName);

  if (ext === "pdf") return "pdf";

  if (["doc", "docx", "odt"].includes(ext)) {
    return "word";
  }

  if (["xls", "xlsx", "csv"].includes(ext)) {
    return "excel";
  }

  if (["ppt", "pptx"].includes(ext)) {
    return "powerpoint";
  }

  if ([
    "jpg", "jpeg", "png", "gif",
    "webp", "svg", "bmp"
  ].includes(ext)) {
    return "image";
  }

  if ([
    "txt", "json", "xml", "html",
    "css", "js", "md"
  ].includes(ext)) {
    return "text";
  }

  return "other";
}

function getFileIcon(fileName = "") {
  const category = getFileCategory(fileName);

  const icons = {
    pdf: "📕",
    word: "📘",
    excel: "📗",
    powerpoint: "📙",
    image: "🖼️",
    text: "📄",
    other: "📁"
  };

  return icons[category] || "📁";
}

function getFileTypeLabel(fileName = "") {
  const category = getFileCategory(fileName);

  const labels = {
    pdf: "PDF",
    word: "Word",
    excel: "Excel",
    powerpoint: "PowerPoint",
    image: "Gambar",
    text: "Text",
    other: "Lainnya"
  };

  return labels[category] || "Lainnya";
}

function formatFileSize(size = 0) {
  if (size < 1024) return size + " B";

  if (size < 1024 * 1024) {
    return (size / 1024).toFixed(1) + " KB";
  }

  return (size / (1024 * 1024)).toFixed(2) + " MB";
}

function formatDate(date) {
  if (!date) return "-";

  const parsed = new Date(date);

  if (isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}


/* =========================================================
   9. RENDER FILE TABLE
========================================================= */

async function renderFiles() {
  if (!fileTableBody || !activeFolder) return;

  try {
    const allFiles = await getVillageFiles();

    const query = (searchFile?.value || "")
      .trim()
      .toLowerCase();

    const filter = fileFilter?.value || "all";

    let files = allFiles.filter(file => {
      return file.folder === activeFolder;
    });

    // SEARCH
    files = files.filter(file => {
      const searchableText = [
        file.title,
        file.fileName,
        file.description
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });

    // FILTER TYPE
    if (filter !== "all") {
      files = files.filter(file => {
        return getFileCategory(file.fileName) === filter;
      });
    }

    // SORT NEWEST FIRST
    files.sort((a, b) => {
      return new Date(b.uploadDate) - new Date(a.uploadDate);
    });

    fileTableBody.innerHTML = "";

    if (files.length === 0) {
      if (emptyFiles) {
        emptyFiles.classList.remove("hidden");
      }
      return;
    }

    if (emptyFiles) {
      emptyFiles.classList.add("hidden");
    }

    files.forEach(file => {
      const row = document.createElement("tr");

      row.innerHTML = `
        <td>
          <div class="file-name">
            <div class="file-icon">
              ${getFileIcon(file.fileName)}
            </div>
            <div>
              <div class="file-title">
                ${escapeHTML(file.title)}
              </div>
              <div class="file-subtitle">
                ${escapeHTML(file.fileName)}
              </div>
            </div>
          </div>
        </td>

        <td>
          <span class="file-type">
            ${getFileTypeLabel(file.fileName)}
          </span>
        </td>

        <td>${formatFileSize(file.fileSize)}</td>

        <td>${formatDate(file.uploadDate)}</td>

        <td>
          <div class="actions">
            <button class="btn btn-sm"
              data-action="preview"
              data-id="${escapeHTML(file.id)}"
              title="Preview">
              👁
            </button>

            <button class="btn btn-sm"
              data-action="download"
              data-id="${escapeHTML(file.id)}"
              title="Download">
              ⬇
            </button>

            <button class="btn btn-sm"
              data-action="edit"
              data-id="${escapeHTML(file.id)}"
              title="Edit">
              ✏️
            </button>

            <button class="btn btn-sm btn-danger"
              data-action="delete"
              data-id="${escapeHTML(file.id)}"
              title="Hapus">
              🗑
            </button>
          </div>
        </td>
      `;

      fileTableBody.appendChild(row);
    });

  } catch (error) {
    console.error("Gagal menampilkan file:", error);
    showToast("Gagal memuat daftar file.");
  }
}


/* =========================================================
   10. STATISTICS
========================================================= */

async function renderStatistics() {
  try {
    const files = await getVillageFiles();

    const oldFiles = files.filter(file => file.folder === "lama");
    const newFiles = files.filter(file => file.folder === "terbaru");

    if (totalFilesEl) {
      totalFilesEl.textContent = files.length;
    }

    if (oldCountEl) {
      oldCountEl.textContent = oldFiles.length;
    }

    if (newCountEl) {
      newCountEl.textContent = newFiles.length;
    }

    if (oldFolderBadge) {
      oldFolderBadge.textContent = `${oldFiles.length} File`;
    }

    if (newFolderBadge) {
      newFolderBadge.textContent = `${newFiles.length} File`;
    }

  } catch (error) {
    console.error("Gagal menghitung statistik:", error);
  }
}


/* =========================================================
   11. UPLOAD MODAL
========================================================= */

function openUploadModal() {
  if (!activeFolder || !uploadForm) return;

  uploadForm.reset();

  if (editFileId) editFileId.value = "";
  if (fileInput) fileInput.value = "";

  if (uploadTitle) {
    uploadTitle.textContent = "Tambah File Arsip";
  }

  if (saveFileBtn) {
    saveFileBtn.textContent = "Simpan File";
  }

  if (editFileNote) {
    editFileNote.classList.add("hidden");
  }

  uploadModal?.classList.add("show");
}

function closeUploadModal() {
  uploadModal?.classList.remove("show");
}

async function editFile(id) {
  const file = await getFileById(id);

  // Pastikan file milik desa saat ini
  if (!file || file.villageId !== VILLAGE_ID) {
    showToast("File tidak ditemukan.");
    return;
  }

  uploadForm?.reset();

  if (editFileId) editFileId.value = file.id;
  if (fileTitleInput) fileTitleInput.value = file.title || "";
  if (fileDescriptionInput) fileDescriptionInput.value = file.description || "";
  if (fileInput) fileInput.value = "";

  if (uploadTitle) {
    uploadTitle.textContent = "Edit Informasi File";
  }

  if (saveFileBtn) {
    saveFileBtn.textContent = "Simpan Perubahan";
  }

  editFileNote?.classList.remove("hidden");
  uploadModal?.classList.add("show");
}


/* =========================================================
   12. SAVE FILE
========================================================= */

if (uploadForm) {
  uploadForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const title = fileTitleInput?.value.trim() || "";
    const description = fileDescriptionInput?.value.trim() || "";
    const selectedFile = fileInput?.files?.[0] || null;
    const editingId = editFileId?.value || "";

    if (!title) {
      showToast("Masukkan nama dokumen.");
      fileTitleInput?.focus();
      return;
    }

    if (!editingId && !selectedFile) {
      showToast("Silakan pilih file yang akan diunggah.");
      return;
    }

    if (selectedFile && selectedFile.size > MAX_FILE_SIZE) {
      showToast("Ukuran file maksimal 50 MB.");
      return;
    }

    if (saveFileBtn) {
      saveFileBtn.disabled = true;
      saveFileBtn.textContent = "Menyimpan...";
    }

    try {
      let record;

      if (editingId) {
        const existingFile = await getFileById(editingId);

        if (!existingFile || existingFile.villageId !== VILLAGE_ID) {
          throw new Error("Data file tidak ditemukan atau bukan milik desa ini.");
        }

        record = {
          ...existingFile,
          title,
          description,
          updatedAt: new Date().toISOString()
        };

        // Ganti file fisik jika ada file baru dipilih
        if (selectedFile) {
          record.fileName = selectedFile.name;
          record.fileSize = selectedFile.size;
          record.fileType = selectedFile.type;
          record.fileData = selectedFile;
        }

      } else {
        record = {
          id: generateId(),
          villageId: VILLAGE_ID,
          folder: activeFolder,
          title,
          description,
          fileName: selectedFile.name,
          fileSize: selectedFile.size,
          fileType: selectedFile.type,
          fileData: selectedFile,
          uploadDate: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
      }

      await dbRequest("readwrite", "put", record);

      closeUploadModal();

      await renderFiles();
      await renderStatistics();

      showToast(
        editingId
          ? "Informasi file berhasil diperbarui."
          : "File berhasil diunggah."
      );

    } catch (error) {
      console.error("Gagal menyimpan file:", error);
      showToast(error.message || "Gagal menyimpan file.");
    } finally {
      if (saveFileBtn) {
        saveFileBtn.disabled = false;
        saveFileBtn.textContent = editFileId?.value
          ? "Simpan Perubahan"
          : "Simpan File";
      }
    }
  });
}


/* =========================================================
   13. DOWNLOAD FILE
========================================================= */

async function downloadFile(id) {
  const file = await getFileById(id);

  if (!file || file.villageId !== VILLAGE_ID || !file.fileData) {
    showToast("File tidak ditemukan.");
    return;
  }

  const url = URL.createObjectURL(file.fileData);

  const link = document.createElement("a");
  link.href = url;
  link.download = file.fileName;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}


/* =========================================================
   14. PREVIEW FILE
========================================================= */

async function previewFile(id) {
  const file = await getFileById(id);

  if (!file || file.villageId !== VILLAGE_ID || !file.fileData) {
    showToast("File tidak dapat ditemukan.");
    return;
  }

  closePreview();

  currentPreviewFileId = id;

  if (previewTitle) {
    previewTitle.textContent = file.title;
  }

  const category = getFileCategory(file.fileName);
  const extension = getExtension(file.fileName);
  const url = URL.createObjectURL(file.fileData);

  currentPreviewURL = url;

  if (!previewArea) return;

  previewArea.innerHTML = "";

  if (category === "pdf") {
    const iframe = document.createElement("iframe");
    iframe.src = url;
    iframe.title = file.title;
    iframe.style.width = "100%";
    iframe.style.height = "100%";
    iframe.style.border = "0";

    previewArea.appendChild(iframe);

  } else if (category === "image") {
    const img = document.createElement("img");
    img.src = url;
    img.alt = file.title;
    img.style.maxWidth = "100%";
    img.style.maxHeight = "100%";

    previewArea.appendChild(img);

  } else if (category === "text" || extension === "csv") {
    const pre = document.createElement("pre");

    try {
      const text = await file.fileData.text();
      pre.textContent = text;
    } catch {
      pre.textContent = "Tidak dapat membaca isi file.";
    }

    previewArea.appendChild(pre);

  } else {
    previewArea.innerHTML = `
      <div class="empty">
        <div class="empty-icon">${getFileIcon(file.fileName)}</div>
        <h3>Preview tidak tersedia</h3>
        <p>
          File ${escapeHTML(file.fileName)} belum dapat ditampilkan
          langsung di browser.
        </p>
        <p>Silakan download file untuk membukanya.</p>
      </div>
    `;
  }

  previewModal?.classList.add("show");
}

function closePreview() {
  previewModal?.classList.remove("show");

  if (previewArea) {
    previewArea.innerHTML = "";
  }

  if (currentPreviewURL) {
    URL.revokeObjectURL(currentPreviewURL);
    currentPreviewURL = null;
  }

  currentPreviewFileId = null;
}


/* =========================================================
   15. DELETE FILE
========================================================= */

async function deleteFile(id) {
  const file = await getFileById(id);

  if (!file || file.villageId !== VILLAGE_ID) {
    showToast("File tidak ditemukan.");
    return;
  }

  const confirmed = confirm(
    `Apakah Anda yakin ingin menghapus "${file.title}"?\n\nFile yang dihapus tidak dapat dikembalikan.`
  );

  if (!confirmed) return;

  try {
    await dbRequest("readwrite", "delete", id);

    await renderFiles();
    await renderStatistics();

    showToast("File berhasil dihapus.");

  } catch (error) {
    console.error("Gagal menghapus file:", error);
    showToast("Gagal menghapus file.");
  }
}


/* =========================================================
   16. EVENT FOLDER CLICK
========================================================= */

if (villageView) {
  villageView.addEventListener("click", function (event) {
    const folderCard = event.target.closest('[data-action="open-folder"]');

    if (!folderCard || !villageView.contains(folderCard)) return;

    const folder = folderCard.dataset.folder;

    if (folder === "lama" || folder === "terbaru") {
      openFolder(folder);
    }
  });

  villageView.addEventListener("keydown", function (event) {
    const folderCard = event.target.closest('[data-action="open-folder"]');

    if (!folderCard && event.target === villageView) return;

    if (
      folderCard &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      openFolder(folderCard.dataset.folder);
    }
  });
}


/* =========================================================
   17. EVENT FILE TABLE
========================================================= */

if (fileTableBody) {
  fileTableBody.addEventListener("click", async function (event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (!id) return;

    try {
      if (action === "preview") {
        await previewFile(id);
      } else if (action === "download") {
        await downloadFile(id);
      } else if (action === "edit") {
        await editFile(id);
      } else if (action === "delete") {
        await deleteFile(id);
      }
    } catch (error) {
      console.error("Aksi file gagal:", error);
      showToast("Terjadi kesalahan saat memproses file.");
    }
  });
}


/* =========================================================
   18. SEARCH & FILTER
========================================================= */

if (searchFile) {
  searchFile.addEventListener("input", renderFiles);
}

if (fileFilter) {
  fileFilter.addEventListener("change", renderFiles);
}


/* =========================================================
   19. BUTTON EVENTS
========================================================= */

if (addFileBtn) {
  addFileBtn.addEventListener("click", openUploadModal);
}

if (backToFoldersBtn) {
  backToFoldersBtn.addEventListener("click", backToFolders);
}

if (closeUploadModalBtn) {
  closeUploadModalBtn.addEventListener("click", closeUploadModal);
}

if (cancelUploadBtn) {
  cancelUploadBtn.addEventListener("click", closeUploadModal);
}

if (closePreviewBtn) {
  closePreviewBtn.addEventListener("click", closePreview);
}

if (previewDownloadBtn) {
  previewDownloadBtn.addEventListener("click", function () {
    if (currentPreviewFileId) {
      downloadFile(currentPreviewFileId);
    }
  });
}


/* =========================================================
   20. CLOSE MODALS
========================================================= */

if (uploadModal) {
  uploadModal.addEventListener("click", function (event) {
    if (event.target === uploadModal) {
      closeUploadModal();
    }
  });
}

if (previewModal) {
  previewModal.addEventListener("click", function (event) {
    if (event.target === previewModal) {
      closePreview();
    }
  });
}

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeUploadModal();
    closePreview();
  }
});


/* =========================================================
   21. TOAST MESSAGE
========================================================= */

function showToast(message) {
  if (!toastEl) return;

  toastEl.textContent = message;
  toastEl.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 3000);
}


/* =========================================================
   22. HELPER
========================================================= */

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, function (char) {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return map[char];
  });
}

function generateId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2)
  );
}


/* =========================================================
   23. INITIALIZATION
========================================================= */

async function init() {
    if (!VILLAGE_ID) {
    return;
  }

  try {
    await openDB();

    await renderStatistics();

    console.log(
      `Arsip Desa ${VILLAGE_NAME} berhasil dimuat. ID: ${VILLAGE_ID}`
    );

  } catch (error) {
    console.error("Database error:", error);

    showToast(
      "Penyimpanan arsip gagal dibuka. Coba gunakan browser lain."
    );
  }

}

init();
