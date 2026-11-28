
/* =========================================
   QR CODE CENTER - ARSIP TAPEM
========================================= */

// ELEMENT
const qrTitle = document.getElementById("qrTitle");
const qrLink = document.getElementById("qrLink");
const qrSize = document.getElementById("qrSize");
const qrColor = document.getElementById("qrColor");
const qrBgColor = document.getElementById("qrBgColor");

const generateQRBtn = document.getElementById("generateQR");
const downloadQRBtn = document.getElementById("downloadQR");
const copyLinkBtn = document.getElementById("copyLink");
const resetQRBtn = document.getElementById("resetQR");

const qrContainer = document.getElementById("qrcode");
const qrTitlePreview = document.getElementById("qrTitlePreview");
const qrLinkPreview = document.getElementById("qrLinkPreview");
const qrStatus = document.getElementById("qrStatus");

const qrColorText = document.getElementById("qrColorText");
const qrBgColorText = document.getElementById("qrBgColorText");

const yearElement = document.getElementById("year");

let qrInstance = null;
let generatedLink = "";

// YEAR
if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}

// COLOR TEXT
qrColor.addEventListener("input", () => {
    qrColorText.textContent = qrColor.value.toUpperCase();
});

qrBgColor.addEventListener("input", () => {
    qrBgColorText.textContent = qrBgColor.value.toUpperCase();
});

// =========================================
// GENERATE QR CODE
// =========================================

generateQRBtn.addEventListener("click", generateQRCode);

function generateQRCode() {

    const title = qrTitle.value.trim() || "QR Code Arsip";
    const link = qrLink.value.trim();
    const size = Number(qrSize.value);
    const darkColor = qrColor.value;
    const lightColor = qrBgColor.value;

    // VALIDASI LINK
    if (!link) {
        alert("Silakan masukkan link tujuan QR Code.");
        qrLink.focus();
        return;
    }

    let validURL;

    try {
        validURL = new URL(link);
    } catch (error) {
        alert("Link tidak valid. Contoh: https://website.com");
        qrLink.focus();
        return;
    }

    if (!["http:", "https:"].includes(validURL.protocol)) {
        alert("Link harus menggunakan HTTP atau HTTPS.");
        qrLink.focus();
        return;
    }

    // UPDATE PREVIEW
    qrTitlePreview.textContent = title;
    qrLinkPreview.textContent = link;

    // RESET QR CONTAINER
    qrContainer.innerHTML = "";

    // GENERATE
    qrInstance = new QRCode(qrContainer, {
        text: link,
        width: size,
        height: size,
        colorDark: darkColor,
        colorLight: lightColor,
        correctLevel: QRCode.CorrectLevel.H
    });

    generatedLink = link;

    // STATUS
    qrStatus.textContent = "Berhasil dibuat";
    qrStatus.classList.add("generated");

    // BUTTON
    downloadQRBtn.disabled = false;
    copyLinkBtn.disabled = false;
}

// =========================================
// DOWNLOAD QR CODE PNG
// =========================================

downloadQRBtn.addEventListener("click", downloadQRCode);

function downloadQRCode() {

    if (!generatedLink) {
        alert("Buat QR Code terlebih dahulu.");
        return;
    }

    // QRCode.js bisa menghasilkan canvas atau img
    const canvas = qrContainer.querySelector("canvas");
    const image = qrContainer.querySelector("img");

    let imageURL = "";

    if (canvas) {
        imageURL = canvas.toDataURL("image/png");
    } else if (image && image.src) {
        imageURL = image.src;
    }

    if (!imageURL) {
        alert("QR Code belum siap diunduh.");
        return;
    }

    const fileName = (qrTitle.value.trim() || "qr-arsip-tapem")
        .replace(/[^\w\-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase();

    const downloadLink = document.createElement("a");

    downloadLink.href = imageURL;
    downloadLink.download = `${fileName || "qr-arsip-tapem"}.png`;

    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
}

// =========================================
// COPY LINK
// =========================================

copyLinkBtn.addEventListener("click", async () => {

    if (!generatedLink) {
        alert("Belum ada link yang bisa disalin.");
        return;
    }

    try {
        await navigator.clipboard.writeText(generatedLink);

        const originalText = copyLinkBtn.innerHTML;

        copyLinkBtn.innerHTML = `
            <i class="fa-solid fa-check"></i>
            Link Tersalin
        `;

        setTimeout(() => {
            copyLinkBtn.innerHTML = originalText;
        }, 2000);

    } catch (error) {
        // Fallback clipboard
        const tempInput = document.createElement("textarea");
        tempInput.value = generatedLink;
        tempInput.style.position = "fixed";
        tempInput.style.opacity = "0";

        document.body.appendChild(tempInput);
        tempInput.select();

        const copied = document.execCommand("copy");
        tempInput.remove();

        if (copied) {
            alert("Link berhasil disalin.");
        } else {
            alert("Gagal menyalin link. Silakan salin secara manual.");
        }
    }
});

// =========================================
// RESET
// =========================================

resetQRBtn.addEventListener("click", resetQRCode);

function resetQRCode() {

    qrTitle.value = "";
    qrLink.value = "";
    qrSize.value = "300";
    qrColor.value = "#173b67";
    qrBgColor.value = "#ffffff";

    qrColorText.textContent = "#173B67";
    qrBgColorText.textContent = "#FFFFFF";

    qrTitlePreview.textContent = "QR Code Arsip";
    qrLinkPreview.textContent = "Belum ada link";

    qrContainer.innerHTML = `
        <div class="qr-placeholder">
            <i class="fa-solid fa-qrcode"></i>
            <span>QR Code akan muncul di sini</span>
        </div>
    `;

    qrStatus.textContent = "Belum dibuat";
    qrStatus.classList.remove("generated");

    generatedLink = "";
    qrInstance = null;

    downloadQRBtn.disabled = true;
    copyLinkBtn.disabled = true;
}
