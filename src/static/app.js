document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const signupDialog = document.getElementById("signup-dialog");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const signupMessage = document.getElementById("signup-message");
  const submitButton = signupForm.querySelector('button[type="submit"]');
  let selectedActivity = "";
  let isSubmitting = false;
  let messageTimeout;

  function showMessage(message, type) {
    clearTimeout(messageTimeout);
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    messageTimeout = setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  document.getElementById("cancel-signup").addEventListener("click", () => {
    signupDialog.close();
  });

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft =
          details.max_participants - details.participants.length;

        // Create participants HTML with delete icons instead of bullet points
        const participantsHTML =
          details.participants.length > 0
            ? `<div class="participants-section">
              <h5>Participants:</h5>
              <ul class="participants-list">
                ${details.participants
                  .map(
                    (email) =>
                      `<li><span class="participant-email">${email}</span><button class="delete-btn" data-activity="${name}" data-email="${email}">❌</button></li>`
                  )
                  .join("")}
              </ul>
            </div>`
            : `<p><em>No participants yet</em></p>`;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants-container">
            ${participantsHTML}
          </div>
        `;

        const registerButton = document.createElement("button");
        registerButton.type = "button";
        registerButton.textContent = "Register Student";
        registerButton.addEventListener("click", () => {
          if (isSubmitting) return;
          selectedActivity = name;
          signupForm.reset();
          signupMessage.className = "message hidden";
          document.getElementById("signup-activity").textContent = name;
          signupDialog.showModal();
        });
        activityCard.appendChild(registerButton);
        activitiesList.appendChild(activityCard);
      });

      // Add event listeners to delete buttons
      document.querySelectorAll(".delete-btn").forEach((button) => {
        button.addEventListener("click", handleUnregister);
      });
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle unregister functionality
  async function handleUnregister(event) {
    const button = event.target;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");

        // Refresh activities list to show updated participants
        fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to unregister. Please try again.", "error");
      console.error("Error unregistering:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = selectedActivity;
    if (isSubmitting) return;
    isSubmitting = true;
    submitButton.disabled = true;
    signupMessage.className = "message hidden";

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        signupDialog.close();
        showMessage(result.message, "success");
        signupForm.reset();

        // Refresh activities list to show updated participants
        fetchActivities();
      } else {
        const message = result.detail || "An error occurred";
        if (signupDialog.open) {
          signupMessage.textContent = message;
          signupMessage.className = "message error";
        } else {
          showMessage(message, "error");
        }
      }
    } catch (error) {
      const message = "Failed to sign up. Please try again.";
      if (signupDialog.open) {
        signupMessage.textContent = message;
        signupMessage.className = "message error";
      } else {
        showMessage(message, "error");
      }
      console.error("Error signing up:", error);
    } finally {
      isSubmitting = false;
      submitButton.disabled = false;
    }
  });

  // Initialize app
  fetchActivities();
});
