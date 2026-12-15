export interface TeamMember {
  name: string;
  role: string;
  specialty: string;
  initials: string;
  avatarUrl?: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderTeamGallery(
  container: HTMLElement,
  team: readonly TeamMember[]
): void {
  container.innerHTML = `
    <div class="section-header">
      <span class="eyebrow">Our People</span>
      <h2>Leadership &amp; Engineering Teams</h2>
      <p>Dedicated specialists collaborating across backend systems, web interfaces, and security engineering.</p>
    </div>

    <div class="grid grid--4">
      ${team
        .map((member) => {
          const avatarHtml = member.avatarUrl
            ? `<img src="${escapeHtml(member.avatarUrl)}" alt="${escapeHtml(member.name)}" class="team-card__img" />`
            : `<div class="team-card__avatar" aria-hidden="true">${escapeHtml(member.initials)}</div>`;

          return `
            <article class="card team-card">
              ${avatarHtml}
              <h3 class="card__title">${escapeHtml(member.name)}</h3>
              <p class="team-card__role">${escapeHtml(member.role)}</p>
              <p class="card__text">${escapeHtml(member.specialty)}</p>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}
