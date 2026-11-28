
/* =========================================
   PENGATURAN ARSIP TAPEM
========================================= */

const SETTINGS_KEY = "arsipTapemSettings";

// =========================================
// DEFAULT SETTINGS
// =========================================

const defaultSettings = {
    adminName: "Kasi Tapem",
    adminPosition: "Administrator",
    adminEmail: "",

    systemName: "Arsip Digital Tapem",
    systemDescription: "Sistem Pengelolaan Arsip Digital Tata Pemerintahan",
    systemVersion: "Prototype V1",

    theme: "light",
    fontSize: "medium",
    animations: true,

    pageSize: "10",
    fileNaming: "original",
    confirmReset: true
};

// =========================================
// ELEMENTS
// =========================================

const settingElements = {
    adminName: document.getElementById("adminName"),
    adminPosition: document.getElementById("adminPosition"),
    adminEmail: document.getElementById("adminEmail"),

    systemName: document.getElementById("systemName"),
    systemDescription: document.getElementById("systemDescription"),
    systemVersion: document.getElementById("systemVersion"),

    theme: document.getElementById("themeSelect"),
    fontSize: document.getElementById("fontSizeSelect"),
    animations: document.getElementById("animationToggle"),

    pageSize: document.getElementById("pageSize"),
    fileNaming: document.getElementById("fileNaming"),
    confirmReset: document.getElementById("confirmToggle")
};

const saveButton = document.getElementById("saveSettings");
const resetButton = document.getElementById("resetSettings");
const saveMessage = document.getElementById("saveMessage");

const exportButton = document.getElementById("exportSettings");
const importButton = document.getElementById("importSettings");
const importFile = document.getElementById("importFile");

const refreshStorageButton = document.getElementById("refreshStorage");
const storageStatus = document.getElementById("storageStatus");
const storageUsage = document.getElementById("storageUsage");

const sidebarAdminName = document.getElementById("sidebarAdminName");
const topAdminName = document.getElementById("topAdminName");
const footerVersion = document.getElementById("footerVersion");

const yearElement = document.getElementById("year");

// =========================================
// GET SETTINGS
// =========================================

function getSettings() {
    try {
        const saved = localStorage.getItem(SETTINGS_KEY);

        if (!saved) {
            return { ...defaultSettings };
        }

        const parsed = JSON.parse(saved);

        return {
            ...defaultSettings,
            ...parsed
        };

    } catch (error) {
        console.error("Gagal membaca pengaturan:", error);
        return { ...defaultSettings };
    }
}

// =========================================
// COLLECT FORM DATA
// =========================================

function collectSettings() {
    return {
        adminName: settingElements.adminName.value.trim(),
        adminPosition: settingElements.adminPosition.value.trim(),
        adminEmail: settingElements.adminEmail.value.trim(),

        systemName: settingElements.systemName.value.trim(),
        systemDescription: settingElements.systemDescription.value.trim(),
        systemVersion: settingElements.systemVersion.value.trim(),

        theme: settingElements.theme.value,
        fontSize: settingElements.fontSize.value,
        animations: settingElements.animations.checked,

        pageSize: settingElements.pageSize.value,
        fileNaming: settingElements.fileNaming.value,
        confirmReset: settingElements.confirmReset.checked
    };
}

// =========================================
// FILL FORM
// =========================================

function fillSettings(settings) {
    settingElements.adminName.value = settings.adminName;
    settingElements.adminPosition.value = settings.adminPosition;
    settingElements.adminEmail.value = settings.adminEmail;

    settingElements.systemName.value = settings.systemName;
    settingElements.systemDescription.value = settings.systemDescription;
    settingElements.systemVersion.value = settings.systemVersion;

    settingElements.theme.value = settings.theme;
    settingElements.fontSize.value = settings.fontSize;
    settingElements.animations.checked = settings.animations;

    settingElements.pageSize.value = settings.pageSize;
    settingElements.fileNaming.value = settings.fileNaming;
    settingElements.confirmReset.checked = settings.confirmReset;

    applySettings(settings);
}

// =========================================
// APPLY SETTINGS TO PAGE
// =========================================

function applySettings(settings) {

    // THEME
    document.body.setAttribute("data-theme", settings.theme);

    // FONT SIZE
    document.body.setAttribute("data-font-size", settings.fontSize);

    // ANIMATION
    document.body.classList.toggle(
        "no-animation",
        !settings.animations
    );

    // ADMIN NAME
    const adminName = settings.adminName || "Administrator";

    if (sidebarAdminName) {
        sidebarAdminName.textContent = adminName;
    }

    if (topAdminName) {
        topAdminName.textContent = adminName;
    }

    // SYSTEM VERSION
    if (footerVersion) {
        footerVersion.textContent = settings.systemVersion || "Prototype V1";
    }
}

// =========================================
// SAVE SETTINGS
// =========================================

function saveSettings() {
    const settings = collectSettings();

    try {
        localStorage.setItem(
            SETTINGS_KEY,
            JSON.stringify(settings)
        );

        applySettings(settings);

        saveMessage.textContent = "Pengaturan berhasil disimpan.";

        saveMessage.style.color = "#219765";

        refreshStorageInfo();

    } catch (error) {
        console.error("Gagal menyimpan:", error);

        saveMessage.textContent = "Gagal menyimpan pengaturan.";

        saveMessage.style.color = "#d9534f";
    }
}

saveButton.addEventListener("click", saveSettings);

// =========================================
// LIVE PREVIEW
// =========================================

Object.values(settingElements).forEach(element => {

    element.addEventListener("input", () => {

        const previewSettings = collectSettings();

        applySettings(previewSettings);

        saveMessage.textContent = "Perubahan belum disimpan.";
        saveMessage.style.color = "#d99032";
    });

    element.addEventListener("change", () => {

        const previewSettings = collectSettings();

        applySettings(previewSettings);

        saveMessage.textContent = "Perubahan belum disimpan.";
        saveMessage.style.color = "#d99032";
    });

});

// =========================================
// RESET SETTINGS
// =========================================

resetButton.addEventListener("click", () => {

    const currentSettings = collectSettings();

    const shouldConfirm = currentSettings.confirmReset;

    if (shouldConfirm) {
        const confirmAction = confirm(
            "Apakah kamu yakin ingin mengembalikan seluruh pengaturan ke default?"
        );

        if (!confirmAction) return;
    }

    try {
        localStorage.setItem(
            SETTINGS_KEY,
            JSON.stringify(defaultSettings)
        );

        fillSettings(defaultSettings);

        saveMessage.textContent = "Pengaturan dikembalikan ke default.";
        saveMessage.style.color = "#219765";

        refreshStorageInfo();

    } catch (error) {
        alert("Gagal mengembalikan pengaturan.");
        console.error(error);
    }
});

// =========================================
// EXPORT BACKUP JSON
// =========================================

exportButton.addEventListener("click", () => {

    const settings = collectSettings();

    const backupData = {
        application: "Arsip Digital Tapem",
        backupDate: new Date().toISOString(),
        type: "settings-backup",
        version: 1,
        settings: settings
    };

    const jsonString = JSON.stringify(backupData, null, 4);

    const blob = new Blob([jsonString], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "backup-pengaturan-tapem.json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
});

// =========================================
// IMPORT BACKUP
// =========================================

importButton.addEventListener("click", () => {
    importFile.click();
});

importFile.addEventListener("change", async () => {

    const file = importFile.files[0];

    if (!file) return;

    try {
        const text = await file.text();
        const backup = JSON.parse(text);

        // VALIDASI BACKUP
        if (
            backup.type !== "settings-backup" ||
            !backup.settings ||
            typeof backup.settings !== "object" ||
            Array.isArray(backup.settings)
        ) {
            throw new Error("Format backup tidak sesuai.");
        }

        const importedSettings = {
            ...defaultSettings,
            ...backup.settings
        };

        // Validasi nilai pilihan
        const validThemes = ["light", "dark"];
        const validFontSizes = ["small", "medium", "large"];
        const validPageSizes = ["10", "25", "50", "100"];
        const validFileNaming = ["original", "date", "village"];

        if (!validThemes.includes(importedSettings.theme)) {
            importedSettings.theme = defaultSettings.theme;
        }

        if (!validFontSizes.includes(importedSettings.fontSize)) {
            importedSettings.fontSize = defaultSettings.fontSize;
        }

        if (!validPageSizes.includes(String(importedSettings.pageSize))) {
            importedSettings.pageSize = defaultSettings.pageSize;
        }

        if (!validFileNaming.includes(importedSettings.fileNaming)) {
            importedSettings.fileNaming = defaultSettings.fileNaming;
        }

        // Konfirmasi import
        const confirmed = confirm(
            "Import pengaturan ini? Pengaturan saat ini akan diganti."
        );

        if (!confirmed) {
            importFile.value = "";
            return;
        }

        localStorage.setItem(
            SETTINGS_KEY,
            JSON.stringify(importedSettings)
        );

        fillSettings(importedSettings);

        saveMessage.textContent = "Backup berhasil dipulihkan.";
        saveMessage.style.color = "#219765";

        refreshStorageInfo();

    } catch (error) {
        alert("File backup tidak valid atau rusak.");
        console.error("Import error:", error);
    }

    // Agar file yang sama dapat dipilih ulang
    importFile.value = "";
});

// =========================================
// STORAGE INFO
// =========================================

function formatBytes(bytes) {

    if (bytes === 0) return "0 Bytes";

    const units = ["Bytes", "KB", "MB", "GB"];
    const index = Math.floor(Math.log(bytes) / Math.log(1024));

    const value = bytes / Math.pow(1024, index);

    return value.toFixed(2) + " " + units[index];
}

async function refreshStorageInfo() {

    // Total ukuran localStorage
    let totalBytes = 0;

    for (let i = 0; i < localStorage.length; i++) {

        const key = localStorage.key(i);
        const value = localStorage.getItem(key);

        totalBytes += new Blob([key, value]).size;
    }

    storageUsage.textContent = formatBytes(totalBytes);

    // Storage API
    if (navigator.storage && navigator.storage.estimate) {

        try {
            const estimate = await navigator.storage.estimate();

            const usage = estimate.usage || 0;
            const quota = estimate.quota || 0;

            storageStatus.textContent = "Tersedia";

            storageStatus.title =
                "Estimasi penggunaan seluruh penyimpanan browser: " +
                formatBytes(usage) +
                " dari " +
                formatBytes(quota);

        } catch (error) {
            storageStatus.textContent = "Local Storage";
        }

    } else {
        storageStatus.textContent = "Local Storage";
    }
}

refreshStorageButton.addEventListener("click", refreshStorageInfo);

// =========================================
// INITIALIZE
// =========================================

function initSettings() {

    const settings = getSettings();

    fillSettings(settings);

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    refreshStorageInfo();

    saveMessage.textContent = "Pengaturan siap digunakan.";
}

initSettings();
