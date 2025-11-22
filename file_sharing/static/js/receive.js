document.addEventListener("DOMContentLoaded", function () {
  const receiveForm = document.getElementById("receive-form");

  receiveForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const fileLink = document.getElementById("file-link").value;
    const password = document.getElementById("file-password").value;

    // Extract file ID from link
    const fileId = fileLink.split("/").pop();

    try {
      const formData = new FormData();
      formData.append("password", password);

      const response = await fetch(`/download/${fileId}`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (data.success) {
        // Create and trigger download
        const blob = new Blob([base64ToArrayBuffer(data.data)]);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = data.filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        // Clear form
        receiveForm.reset();
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Error:", error);
      alert("Error downloading file");
    }
  });

  function base64ToArrayBuffer(base64) {
    const binaryString = window.atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }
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
