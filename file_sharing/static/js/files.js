document.addEventListener("DOMContentLoaded", function () {
  const searchInput = document.getElementById("search-files");
  const shareModal = document.getElementById("share-modal");
  const shareLink = document.getElementById("share-link");
  const copyLinkBtn = document.getElementById("copy-link");
  const closeModalBtn = document.querySelector(".close-modal");
  const fileCards = document.querySelectorAll(".file-card");

  // Search functionality
  searchInput.addEventListener("input", function (e) {
    const searchTerm = e.target.value.toLowerCase();
    fileCards.forEach((card) => {
      const filename = card.dataset.filename.toLowerCase();
      card.style.display = filename.includes(searchTerm) ? "block" : "none";
    });
  });

  // Share functionality
  document.querySelectorAll(".share-btn").forEach((btn) => {
    btn.addEventListener("click", async function () {
      const fileId = this.dataset.id;
      try {
        const response = await fetch(`/api/files/${fileId}/share`, {
          method: "POST",
        });
        const data = await response.json();
        if (data.success) {
          shareLink.value = data.shareLink;
          shareModal.style.display = "block";
        }
      } catch (error) {
        console.error("Error:", error);
        alert("Error generating share link");
      }
    });
  });

  // Copy link functionality
  copyLinkBtn.addEventListener("click", function () {
    shareLink.select();
    document.execCommand("copy");
    alert("Link copied to clipboard!");
  });

  // Close modal
  closeModalBtn.addEventListener("click", function () {
    shareModal.style.display = "none";
  });

  // Close modal when clicking outside
  window.addEventListener("click", function (e) {
    if (e.target === shareModal) {
      shareModal.style.display = "none";
    }
  });

  // Download functionality
  document.querySelectorAll(".download-btn").forEach((btn) => {
    btn.addEventListener("click", async function () {
      const fileId = this.dataset.id;
      try {
        const response = await fetch(`/api/files/${fileId}/download`);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = this.closest(".file-card").dataset.filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } catch (error) {
        console.error("Error:", error);
        alert("Error downloading file");
      }
    });
  });

  // Delete functionality
  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", async function () {
      if (confirm("Are you sure you want to delete this file?")) {
        const fileId = this.dataset.id;
        try {
          const response = await fetch(`/api/files/${fileId}`, {
            method: "DELETE",
          });
          const data = await response.json();
          if (data.success) {
            this.closest(".file-card").remove();
          } else {
            alert(data.message);
          }
        } catch (error) {
          console.error("Error:", error);
          alert("Error deleting file");
        }
      }
    });
  });

  // Logout functionality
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
