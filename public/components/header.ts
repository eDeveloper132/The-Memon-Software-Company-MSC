export interface HeaderConfig {
  brandName: string;
  shortName: string;
  logoUrl: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderHeader(container: HTMLElement, config: HeaderConfig): void {
  const safeBrand = escapeHtml(config.brandName);
  const safeShort = escapeHtml(config.shortName);
  const safeLogo = escapeHtml(config.logoUrl);

  container.innerHTML = `
    <nav class="navbar" aria-label="Primary Navigation">
      <div class="container navbar__inner">
        <a href="#top" class="navbar__brand">
          <img src="${safeLogo}" alt="${safeShort} Logo" class="navbar__logo" width="44" height="44" />
          <div class="navbar__brand-text">
            <span class="navbar__short">${safeShort}</span>
            <span class="navbar__full">${safeBrand}</span>
          </div>
        </a>

        <button
          type="button"
          class="navbar__toggle"
          aria-expanded="false"
          aria-controls="primary-nav-links"
          aria-label="Toggle navigation menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <div id="primary-nav-links" class="navbar__links">
          <a href="#about">About</a>
          <a href="#services">Services</a>
          <a href="#projects">Projects</a>
          <a href="#resources">Links</a>
          <a href="#team">Team</a>
          <a href="#location">Location</a>
          <a href="#contact">Contact</a>
          <div class="navbar__actions">
            <a href="/sign_in.html" class="btn btn--ghost">Sign In</a>
            <a href="/sign_up.html" class="btn btn--primary">Get Started</a>
          </div>
        </div>
      </div>
    </nav>
  `;

  const toggleBtn = container.querySelector<HTMLButtonElement>(".navbar__toggle");
  const navLinks = container.querySelector<HTMLElement>("#primary-nav-links");

  if (toggleBtn && navLinks) {
    toggleBtn.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("is-open");
        toggleBtn.setAttribute("aria-expanded", "false");
      });
    });
  }
}
