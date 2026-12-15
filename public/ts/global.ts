import { renderContactForm } from "../components/contact_form.js";
import { renderEmbedMap } from "../components/embed_map.js";
import type { LocationConfig } from "../components/embed_map.js";
import { renderFooter } from "../components/footer.js";
import { renderHeader } from "../components/header.js";
import { renderProjectUrls } from "../components/project_urls.js";
import type { ProjectUrlItem } from "../components/project_urls.js";
import { renderProjectsGallery } from "../components/projects_gallery.js";
import type { ProjectItem } from "../components/projects_gallery.js";
import { renderTeamGallery } from "../components/team_pictures_gallery.js";
import type { TeamMember } from "../components/team_pictures_gallery.js";

interface ServiceItem {
  title: string;
  summary: string;
  icon: string;
}

interface StatItem {
  label: string;
  value: string;
}

interface CompanyInfoPayload {
  company: {
    name: string;
    shortName: string;
    tagline: string;
    description: string;
    logoUrl: string;
    founded: number;
    repositoryUrl: string;
  };
  stats: readonly StatItem[];
  services: readonly ServiceItem[];
  projects: readonly ProjectItem[];
  projectUrls: readonly ProjectUrlItem[];
  team: readonly TeamMember[];
  location: LocationConfig;
}

const FALLBACK_INFO: CompanyInfoPayload = {
  company: {
    name: "The Memon Software Company (MSC) Pvt Ltd",
    shortName: "MSC",
    tagline: "Engineering Scalable Web, Real-Time & Cloud Software Solutions",
    description:
      "The Memon Software Company (MSC) Pvt Ltd builds reliable full-stack applications, real-time communication platforms, enterprise portals, and cloud-ready APIs designed for modern businesses.",
    logoUrl: "/assets/logo/logo.jpg",
    founded: 2026,
    repositoryUrl: "https://github.com/eDeveloper132/The-Memon-Software-Company-MSC",
  },
  stats: [
    { label: "Core Architecture", value: "TypeScript + Node.js" },
    { label: "Security Baseline", value: "JWT + Helmet + RBAC" },
    { label: "Real-Time Engine", value: "Socket.IO v4" },
    { label: "Cloud Target", value: "Vercel + MongoDB Atlas" },
  ],
  services: [
    {
      title: "Full-Stack Web Engineering",
      summary:
        "End-to-end TypeScript web applications with modular UI architecture, RESTful Express 5 APIs, and responsive interfaces.",
      icon: "code",
    },
    {
      title: "Real-Time Systems & Sockets",
      summary:
        "Low-latency live notifications, presence tracking, and authenticated room messaging powered by Socket.IO.",
      icon: "bolt",
    },
    {
      title: "Security & Identity Architecture",
      summary:
        "Centralized JWT authentication, HTTP-only cookie sessions, bcrypt password hardening, rate limiting, and NoSQL sanitization.",
      icon: "shield",
    },
    {
      title: "Database & Cloud Integrations",
      summary:
        "Isolated MongoDB data modeling, automated transactional email workflows, and zero-downtime cloud deployments.",
      icon: "cloud",
    },
  ],
  projects: [
    {
      id: "msc-core-platform",
      title: "MSC Enterprise Portal",
      category: "Web Platform",
      status: "Active Development",
      summary:
        "Company portal uniting public showcase pages, centralized JWT security, role-based access, and Socket.IO messaging.",
      stack: ["TypeScript", "Express 5", "MongoDB", "Socket.IO"],
    },
    {
      id: "realtime-collab-hub",
      title: "Real-Time Collaboration Suite",
      category: "Real-Time",
      status: "Production Ready",
      summary:
        "Authenticated room-based messaging with multi-device presence detection, live alerts, and role-scoped broadcasts.",
      stack: ["Socket.IO", "Node.js", "JWT", "Atlas"],
    },
  ],
  projectUrls: [
    {
      name: "MSC Official Repository",
      description: "Main source repository, Prompt History Records (PHR), and architecture docs.",
      url: "https://github.com/eDeveloper132/The-Memon-Software-Company-MSC",
      badge: "GitHub",
    },
    {
      name: "Live API Health Check",
      description: "Public real-time status endpoint for server uptime and subsystem checks.",
      url: "/health",
      badge: "Endpoint",
    },
  ],
  team: [
    {
      name: "Muhammad Ilyas",
      role: "Founder & Lead Software Engineer",
      specialty: "Full-Stack Architecture, TypeScript, Security & Cloud Systems",
      initials: "MI",
    },
  ],
  location: {
    heading: "Visit or Connect with MSC",
    address: "The Memon Software Company (MSC) Pvt Ltd — Karachi, Pakistan",
    hours: "Monday – Saturday, 9:00 AM – 6:00 PM (PKT)",
    emailLabel: "Reach us via the inquiry form below",
    mapEmbedUrl:
      "https://maps.google.com/maps?q=Karachi,Pakistan&t=&z=12&ie=UTF8&iwloc=&output=embed",
  },
};

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getServiceGlyph(icon: string): string {
  switch (icon) {
    case "code":
      return "&lt;/&gt;";
    case "bolt":
      return "⚡";
    case "shield":
      return "🛡";
    default:
      return "☁";
  }
}

async function loadCompanyInfo(): Promise<CompanyInfoPayload> {
  try {
    const response = await fetch("/api/info", {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return FALLBACK_INFO;
    }
    const json = (await response.json()) as {
      success?: boolean;
      data?: CompanyInfoPayload;
    };
    return json.success && json.data ? json.data : FALLBACK_INFO;
  } catch {
    return FALLBACK_INFO;
  }
}

async function updateLiveHealthBadge(): Promise<void> {
  const badge = document.querySelector<HTMLElement>("#live-status-badge");
  if (!badge) {
    return;
  }
  try {
    const res = await fetch("/health", { headers: { Accept: "application/json" } });
    if (!res.ok) {
      throw new Error("Health check failed");
    }
    const data = (await res.json()) as { status?: string; uptimeSeconds?: number };
    badge.textContent = `System Online · Uptime ${data.uptimeSeconds ?? 0}s`;
    badge.classList.add("status-badge--online");
  } catch {
    badge.textContent = "Public Information Mode";
  }
}

function renderStats(stats: readonly StatItem[]): void {
  const el = document.querySelector<HTMLElement>("#msc-stats");
  if (!el) {
    return;
  }
  el.innerHTML = stats
    .map(
      (item) => `
      <div class="stat-item">
        <span class="stat-item__value">${escapeHtml(item.value)}</span>
        <span class="stat-item__label">${escapeHtml(item.label)}</span>
      </div>
    `
    )
    .join("");
}

function renderServices(services: readonly ServiceItem[]): void {
  const el = document.querySelector<HTMLElement>("#msc-services-grid");
  if (!el) {
    return;
  }
  el.innerHTML = services
    .map(
      (service) => `
      <article class="card service-card">
        <div class="service-card__icon" aria-hidden="true">${getServiceGlyph(service.icon)}</div>
        <h3 class="card__title">${escapeHtml(service.title)}</h3>
        <p class="card__text">${escapeHtml(service.summary)}</p>
      </article>
    `
    )
    .join("");
}

async function bootstrapInfoPage(): Promise<void> {
  const info = await loadCompanyInfo();

  const taglineEl = document.querySelector<HTMLElement>("#hero-tagline");
  const descEl = document.querySelector<HTMLElement>("#hero-description");
  if (taglineEl) {
    taglineEl.textContent = info.company.tagline;
  }
  if (descEl) {
    descEl.textContent = info.company.description;
  }

  const headerMount = document.querySelector<HTMLElement>("#site-header");
  if (headerMount) {
    renderHeader(headerMount, {
      brandName: info.company.name,
      shortName: info.company.shortName,
      logoUrl: info.company.logoUrl,
    });
  }

  renderStats(info.stats);
  renderServices(info.services);

  const projectsMount = document.querySelector<HTMLElement>("#projects-section");
  if (projectsMount) {
    renderProjectsGallery(projectsMount, info.projects);
  }

  const urlsMount = document.querySelector<HTMLElement>("#project-urls-section");
  if (urlsMount) {
    renderProjectUrls(urlsMount, info.projectUrls);
  }

  const teamMount = document.querySelector<HTMLElement>("#team-section");
  if (teamMount) {
    renderTeamGallery(teamMount, info.team);
  }

  const mapMount = document.querySelector<HTMLElement>("#location-section");
  if (mapMount) {
    renderEmbedMap(mapMount, info.location);
  }

  const contactMount = document.querySelector<HTMLElement>("#contact-section");
  if (contactMount) {
    renderContactForm(contactMount);
  }

  const footerMount = document.querySelector<HTMLElement>("#site-footer");
  if (footerMount) {
    renderFooter(footerMount, {
      companyName: info.company.name,
      logoUrl: info.company.logoUrl,
      repositoryUrl: info.company.repositoryUrl,
    });
  }

  void updateLiveHealthBadge();
}

document.addEventListener("DOMContentLoaded", () => {
  void bootstrapInfoPage();
});
