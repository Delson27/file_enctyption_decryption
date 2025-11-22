document.addEventListener("DOMContentLoaded", function () {
  const profileForm = document.getElementById("profile-form");
  const passwordForm = document.getElementById("password-form");
  const themeSwitch = document.getElementById("theme-switch");
  const themeLabel = document.getElementById("theme-label");
  const logoutBtn = document.getElementById("logout-btn");
  const deleteAccountBtn = document.getElementById("delete-account-btn");

  // Theme switching
  const currentTheme = localStorage.getItem("theme") || "light";
  document.body.classList.toggle("dark-theme", currentTheme === "dark");
  themeSwitch.checked = currentTheme === "dark";
  themeLabel.textContent = currentTheme === "dark" ? "Dark Mode" : "Light Mode";

  themeSwitch.addEventListener("change", function () {
    const isDark = this.checked;
    document.body.classList.toggle("dark-theme", isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
    themeLabel.textContent = isDark ? "Dark Mode" : "Light Mode";
  });

  // Profile update
  profileForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const formData = {
      username: document.getElementById("username").value,
      email: document.getElementById("email").value,
    };

    try {
      const response = await fetch("/api/settings/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (data.success) {
        alert("Profile updated successfully");
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Error:", error);
      alert("An error occurred while updating profile");
    }
  });

  // Password change
  passwordForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const newPassword = document.getElementById("new-password").value;
    const confirmPassword = document.getElementById(
      "confirm-new-password"
    ).value;

    if (newPassword !== confirmPassword) {
      alert("New passwords do not match");
      return;
    }

    const formData = {
      currentPassword: document.getElementById("current-password").value,
      newPassword: newPassword,
    };

    try {
      const response = await fetch("/api/settings/password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (data.success) {
        alert("Password changed successfully");
        passwordForm.reset();
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Error:", error);
      alert("An error occurred while changing password");
    }
  });

  // Logout
  logoutBtn.addEventListener("click", async function () {
    if (confirm("Are you sure you want to logout?")) {
      try {
        const response = await fetch("/logout", {
          method: "POST",
        });

        if (response.ok) {
          window.location.href = "/login";
        }
      } catch (error) {
        console.error("Error:", error);
        alert("An error occurred while logging out");
      }
    }
  });

  // Delete account
  deleteAccountBtn.addEventListener("click", async function () {
    if (
      confirm(
        "Are you sure you want to delete your account? This action cannot be undone."
      )
    ) {
      try {
        const response = await fetch("/api/settings/delete-account", {
          method: "POST",
        });

        const data = await response.json();
        if (data.success) {
          alert("Account deleted successfully");
          window.location.href = "/";
        } else {
          alert(data.message);
        }
      } catch (error) {
        console.error("Error:", error);
        alert("An error occurred while deleting account");
      }
    }
  });
});

// Password toggle function
function togglePassword(inputId) {
  const input = document.getElementById(inputId);
  const icon = input.nextElementSibling.querySelector("i");

  if (input.type === "password") {
    input.type = "text";
    icon.classList.remove("fa-eye-slash");
    icon.classList.add("fa-eye");
  } else {
    input.type = "password";
    icon.classList.remove("fa-eye");
    icon.classList.add("fa-eye-slash");
  }
}
