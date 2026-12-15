export interface ProjectUrlItem {
  name: string;
  description: string;
  url: string;
  badge: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export function renderProjectUrls(
  container: HTMLElement,
  urls: readonly ProjectUrlItem[]
): void {
  container.innerHTML = `
    <div class="section-header">
      <span class="eyebrow">Quick Access</span>
      <h2>Project Links &amp; Public Endpoints</h2>
      <p>Direct links to our open repository, live public API endpoints, and client portal.</p>
    </div>

    <div class="grid grid--2">
      ${urls
        .map((item) => {
          const external = isExternalUrl(item.url);
          const attrs = external
            ? 'target="_blank" rel="noopener noreferrer"'
            : "";
          return `
            <a class="card link-card" href="${escapeHtml(item.url)}" ${attrs}>
              <div class="link-card__header">
                <span class="pill pill--accent">${escapeHtml(item.badge)}</span>
                <span class="link-card__arrow" aria-hidden="true">${external ? "↗" : "→"}</span>
              </div>
              <h3 class="card__title">${escapeHtml(item.name)}</h3>
              <p class="card__text">${escapeHtml(item.description)}</p>
              <span class="link-card__url">${escapeHtml(item.url)}</span>
            </a>
          `;
        })
        .join("")}
    </div>
  `;
}
