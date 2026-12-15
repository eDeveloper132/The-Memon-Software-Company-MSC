export interface LocationConfig {
  heading: string;
  address: string;
  hours: string;
  emailLabel: string;
  mapEmbedUrl: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderEmbedMap(
  container: HTMLElement,
  location: LocationConfig
): void {
  container.innerHTML = `
    <div class="section-header">
      <span class="eyebrow">Location</span>
      <h2>${escapeHtml(location.heading)}</h2>
      <p>Find our headquarters and working hours.</p>
    </div>

    <div class="map-layout">
      <div class="card map-details">
        <h3 class="card__title">Office Information</h3>
        <dl class="info-list">
          <div class="info-list__item">
            <dt>Address</dt>
            <dd>${escapeHtml(location.address)}</dd>
          </div>
          <div class="info-list__item">
            <dt>Business Hours</dt>
            <dd>${escapeHtml(location.hours)}</dd>
          </div>
          <div class="info-list__item">
            <dt>Direct Inquiries</dt>
            <dd>${escapeHtml(location.emailLabel)}</dd>
          </div>
        </dl>
        <a href="#contact" class="btn btn--primary">Send a Message</a>
      </div>

      <div class="map-frame-wrap">
        <iframe
          class="map-frame"
          src="${escapeHtml(location.mapEmbedUrl)}"
          title="The Memon Software Company Location Map"
          loading="lazy"
          referrerpolicy="no-referrer-when-downgrade"
          allowfullscreen
        ></iframe>
      </div>
    </div>
  `;
}
