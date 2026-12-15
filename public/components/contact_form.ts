interface ContactApiResponse {
  success?: boolean;
  message?: string;
}

export function renderContactForm(container: HTMLElement): void {
  container.innerHTML = `
    <div class="section-header">
      <span class="eyebrow">Get In Touch</span>
      <h2>Start a Conversation with MSC</h2>
      <p>Have a software project, partnership idea, or technical question? Send us a message directly.</p>
    </div>

    <form id="msc-contact-form" class="card contact-form" novalidate>
      <div class="form-grid">
        <div class="form-field">
          <label for="contact-name">Full Name</label>
          <input
            id="contact-name"
            name="senderName"
            type="text"
            required
            minlength="2"
            maxlength="100"
            placeholder="Your full name"
            autocomplete="name"
          />
        </div>

        <div class="form-field">
          <label for="contact-email">Email Address</label>
          <input
            id="contact-email"
            name="senderEmail"
            type="email"
            required
            maxlength="160"
            placeholder="you@company.com"
            autocomplete="email"
          />
        </div>
      </div>

      <div class="form-field">
        <label for="contact-subject">Subject</label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          maxlength="150"
          placeholder="Project inquiry, consultation, support..."
        />
      </div>

      <div class="form-field">
        <label for="contact-message">Message</label>
        <textarea
          id="contact-message"
          name="message"
          rows="5"
          required
          minlength="10"
          maxlength="3000"
          placeholder="Tell us about your project goals, timeline, and requirements..."
        ></textarea>
      </div>

      <div class="contact-form__footer">
        <button type="submit" class="btn btn--primary" id="contact-submit-btn">
          Send Inquiry
        </button>
        <p id="contact-status" class="form-status" role="status" aria-live="polite"></p>
      </div>
    </form>
  `;

  const form = container.querySelector<HTMLFormElement>("#msc-contact-form");
  const submitBtn = container.querySelector<HTMLButtonElement>("#contact-submit-btn");
  const statusEl = container.querySelector<HTMLParagraphElement>("#contact-status");

  if (!form || !submitBtn || !statusEl) {
    return;
  }

  const setStatus = (text: string, type: "idle" | "success" | "error"): void => {
    statusEl.textContent = text;
    statusEl.className = `form-status ${type !== "idle" ? `form-status--${type}` : ""}`;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const senderName = String(formData.get("senderName") ?? "").trim();
    const senderEmail = String(formData.get("senderEmail") ?? "").trim();
    const subject = String(formData.get("subject") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();

    if (senderName.length < 2) {
      setStatus("Please enter your name (at least 2 characters).", "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
      setStatus("Please enter a valid email address.", "error");
      return;
    }
    if (message.length < 10) {
      setStatus("Please write a message of at least 10 characters.", "error");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
    setStatus("Submitting your inquiry...", "idle");

    try {
      const response = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderName, senderEmail, subject, message }),
      });

      const payload = (await response.json()) as ContactApiResponse;
      if (!response.ok || !payload.success) {
        setStatus(
          payload.message ?? "Could not send your message right now. Please try again.",
          "error"
        );
        return;
      }

      form.reset();
      setStatus(
        payload.message ?? "Thank you! Your message has been sent to MSC.",
        "success"
      );
    } catch {
      setStatus("Network error while sending your message. Please try again.", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send Inquiry";
    }
  });
}
