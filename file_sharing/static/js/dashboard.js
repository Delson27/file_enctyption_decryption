document.addEventListener("DOMContentLoaded", function () {
  console.log("Dashboard loaded");

  const dragArea = document.getElementById("drag-area");
  const fileInput = document.getElementById("file-input");
  const browseBtn = document.querySelector(".browse-btn");
  const shareModal = document.getElementById("share-modal");
  const shareLink = document.getElementById("share-link");
  const copyLinkBtn = document.getElementById("copy-link");
  const closeModalBtn = document.querySelector(".close-modal");

  console.log("Elements found:", {
    dragArea: !!dragArea,
    fileInput: !!fileInput,
    browseBtn: !!browseBtn,
    shareModal: !!shareModal,
  });

  if (!browseBtn || !fileInput) {
    console.error("Required elements not found!");
    return;
  }

  // File Upload Functionality
  browseBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("Browse button clicked");
    fileInput.click();
  });

  fileInput.addEventListener("change", function () {
    console.log("File input changed, files:", this.files);
    if (this.files.length > 0) {
      handleFiles(this.files);
    }
  });

  dragArea.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragArea.classList.add("active");
    console.log("Drag over");
  });

  dragArea.addEventListener("dragleave", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragArea.classList.remove("active");
    console.log("Drag leave");
  });

  dragArea.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragArea.classList.remove("active");
    console.log("File dropped, files:", e.dataTransfer.files);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  });

  async function handleFiles(files) {
    console.log("handleFiles called with", files.length, "files");

    for (const file of files) {
      console.log("Processing file:", file.name, "Size:", file.size);

      // Prompt for password for THIS specific file
      const password = prompt(
        `Enter encryption password for "${file.name}":\n\n⚠️ Remember this password - you'll need it to download the file!\n\n(Minimum 8 characters recommended)`
      );

      if (!password) {
        alert("Upload cancelled - password is required to encrypt the file.");
        continue; // Skip this file
      }

      // Confirm password strength
      if (password.length < 8) {
        const confirmed = confirm(
          "Your password is less than 8 characters. This may not be secure.\n\nDo you want to continue?"
        );
        if (!confirmed) continue; // Skip this file
      }

      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("password", password);

        console.log("Sending upload request...");
        const response = await fetch("/upload", {
          method: "POST",
          body: formData,
        });

        console.log("Response status:", response.status);
        const data = await response.json();
        console.log("Response data:", data);

        if (data.success) {
          addFileToList(data.filename, data.shareLink);
          alert(
            `✅ "${data.filename}" uploaded successfully!\n\n⚠️ IMPORTANT: Remember your password - it cannot be recovered!\n\nYou will need it to download the file.`
          );
        } else {
          alert(data.message || "Upload failed");
        }
      } catch (error) {
        console.error("Error uploading file:", error);
        alert("Error uploading file: " + error.message);
      }
    }
  }

  function addFileToList(filename, shareLink) {
    const fileList = document.getElementById("file-list");
    const fileItem = document.createElement("div");
    fileItem.className = "file-item";
    fileItem.innerHTML = `
            <div class="file-info">
                <div class="file-icon">
                    <i class="fas fa-file"></i>
                </div>
                <span class="file-name">${filename}</span>
            </div>
            <div class="file-actions">
                <button class="action-btn share-btn" onclick="showShareModal('${shareLink}')">
                    <i class="fas fa-share-alt"></i>
                    Share
                </button>
                <button class="action-btn delete-btn" onclick="deleteFile('${filename}')">
                    <i class="fas fa-trash"></i>
                    Delete
                </button>
            </div>
        `;
    fileList.appendChild(fileItem);
  }

  // Share Modal Functionality
  window.showShareModal = function (link) {
    shareLink.value = link;
    shareModal.style.display = "block";
  };

  copyLinkBtn.addEventListener("click", () => {
    shareLink.select();
    document.execCommand("copy");
    alert("Link copied to clipboard!");
  });

  closeModalBtn.addEventListener("click", () => {
    shareModal.style.display = "none";
  });

  window.onclick = function (e) {
    if (e.target === shareModal) {
      shareModal.style.display = "none";
    }
  };

  // Delete File Functionality
  window.deleteFile = async function (filename) {
    if (confirm("Are you sure you want to delete this file?")) {
      try {
        const response = await fetch(`/api/files/${filename}`, {
          method: "DELETE",
        });
        const data = await response.json();
        if (data.success) {
          location.reload();
        } else {
          alert(data.message);
        }
      } catch (error) {
        console.error("Error:", error);
        alert("Error deleting file");
      }
    }
  };

  // Logout Functionality
  window.logout = async function () {
    if (confirm("Are you sure you want to logout?")) {
      try {
        const response = await fetch("/logout", {
          method: "POST",
          credentials: "same-origin",
        });
        if (response.ok || response.redirected) {
          window.location.href = "/login";
        } else {
          console.error("Logout failed:", response.status);
          window.location.href = "/login";
        }
      } catch (error) {
        console.error("Logout error:", error);
        window.location.href = "/login";
      }
    }
  };
});

function showPage(pageId) {
  // Remove this function
}

function shareFile(link) {
  // Remove this function
}

function downloadFile(filename) {
  // Remove this function
}

function deleteFile(filename) {
  // Remove this function
}
