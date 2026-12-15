export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  status: string;
  summary: string;
  stack: readonly string[];
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderCards(projects: readonly ProjectItem[]): string {
  return projects
    .map(
      (project) => `
      <article class="card project-card" data-category="${escapeHtml(project.category)}">
        <div class="project-card__top">
          <span class="pill pill--accent">${escapeHtml(project.category)}</span>
          <span class="pill pill--subtle">${escapeHtml(project.status)}</span>
        </div>
        <h3 class="card__title">${escapeHtml(project.title)}</h3>
        <p class="card__text">${escapeHtml(project.summary)}</p>
        <ul class="tag-list" aria-label="Technology stack">
          ${project.stack.map((tech) => `<li class="tag">${escapeHtml(tech)}</li>`).join("")}
        </ul>
      </article>
    `
    )
    .join("");
}

export function renderProjectsGallery(
  container: HTMLElement,
  projects: readonly ProjectItem[]
): void {
  const categories = ["All", ...new Set(projects.map((p) => p.category))];

  container.innerHTML = `
    <div class="section-header">
      <span class="eyebrow">Portfolio</span>
      <h2>Featured Software Projects</h2>
      <p>Explore the architectures, real-time systems, and enterprise solutions engineered at MSC.</p>
    </div>

    <div class="filter-bar" role="tablist" aria-label="Filter projects by category">
      ${categories
        .map(
          (cat, index) => `
        <button
          type="button"
          class="filter-btn ${index === 0 ? "is-active" : ""}"
          data-filter="${escapeHtml(cat)}"
          role="tab"
          aria-selected="${index === 0 ? "true" : "false"}"
        >
          ${escapeHtml(cat)}
        </button>
      `
        )
        .join("")}
    </div>

    <div class="grid grid--2" id="projects-grid">
      ${renderCards(projects)}
    </div>
  `;

  const grid = container.querySelector<HTMLElement>("#projects-grid");
  const buttons = container.querySelectorAll<HTMLButtonElement>(".filter-btn");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const selected = btn.dataset["filter"] ?? "All";
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });

      if (grid) {
        const filtered =
          selected === "All"
            ? projects
            : projects.filter((p) => p.category === selected);
        grid.innerHTML = renderCards(filtered);
      }
    });
  });
}
