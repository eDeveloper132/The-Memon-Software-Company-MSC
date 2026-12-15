export interface FooterConfig {
  companyName: string;
  logoUrl: string;
  repositoryUrl: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderFooter(container: HTMLElement, config: FooterConfig): void {
  const year = new Date().getFullYear();
  const safeName = escapeHtml(config.companyName);
  const safeLogo = escapeHtml(config.logoUrl);
  const safeRepo = escapeHtml(config.repositoryUrl);

  container.innerHTML = `
    <div class="site-footer">
      <div class="container site-footer__grid">
        <div class="site-footer__brand">
          <div class="site-footer__brand-row">
            <img src="${safeLogo}" alt="MSC Logo" class="site-footer__logo" width="40" height="40" />
            <strong>${safeName}</strong>
          </div>
          <p class="site-footer__desc">
            Building dependable full-stack web applications, real-time systems, and secure cloud infrastructure.
          </p>
        </div>

        <div class="site-footer__col">
          <h4>Navigation</h4>
          <ul>
            <li><a href="#about">About MSC</a></li>
            <li><a href="#services">Services</a></li>
            <li><a href="#projects">Projects</a></li>
            <li><a href="#team">Team</a></li>
          </ul>
        </div>

        <div class="site-footer__col">
          <h4>Portal &amp; APIs</h4>
          <ul>
            <li><a href="/sign_in.html">Sign In</a></li>
            <li><a href="/sign_up.html">Create Account</a></li>
            <li><a href="/health">Server Health</a></li>
            <li><a href="${safeRepo}" target="_blank" rel="noopener noreferrer">GitHub Repository</a></li>
          </ul>
        </div>
      </div>

      <div class="site-footer__bottom">
        <div class="container site-footer__bottom-inner">
          <span>&copy; ${year} ${safeName}. All rights reserved.</span>
          <span>Licensed under MIT</span>
        </div>
      </div>
    </div>
  `;
}
