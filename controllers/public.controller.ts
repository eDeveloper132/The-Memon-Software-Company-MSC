import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { getDatabaseStatus } from "../config/database.js";
import { AppError, asyncHandler } from "../middlewares/error.middleware.js";
import { sendContactInquiryEmail } from "../services/email.service.js";
import {
  emitToRole,
  isSocketServerInitialized,
} from "../services/socket.service.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const COMPANY_INFO = {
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
      stack: ["Socket.IO", "Node.js", "JWT", "Redis/Atlas"],
    },
    {
      id: "secure-auth-gateway",
      title: "Centralized Identity & Auth Gateway",
      category: "Security",
      status: "Production Ready",
      summary:
        "Hardened authentication microservice featuring domain-separated JWT keys, OTP recovery emails, and brute-force protection.",
      stack: ["TypeScript", "bcrypt", "Nodemailer", "Helmet"],
    },
    {
      id: "cloud-commerce-api",
      title: "Cloud Commerce & Operations API",
      category: "Cloud API",
      status: "Case Study",
      summary:
        "High-throughput order, inventory, and client telemetry backend engineered with strict schema validation and audit logs.",
      stack: ["Express", "Mongoose", "REST", "Vercel"],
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
    {
      name: "Public Company Info JSON",
      description: "Structured company profile, services, projects, and team metadata API.",
      url: "/api/info",
      badge: "REST API",
    },
    {
      name: "Client Authentication Portal",
      description: "Sign in, create an account, or recover access to protected MSC workspaces.",
      url: "/sign_in.html",
      badge: "Portal",
    },
  ],
  team: [
    {
      name: "Muhammad Ilyas",
      role: "Founder & Lead Software Engineer",
      specialty: "Full-Stack Architecture, TypeScript, Security & Cloud Systems",
      initials: "MI",
    },
    {
      name: "Backend Systems Team",
      role: "API & Real-Time Engineering",
      specialty: "Express 5, MongoDB Data Isolation, Socket.IO & Email Automation",
      initials: "BS",
    },
    {
      name: "Frontend Experience Team",
      role: "UI/UX & Web Components",
      specialty: "Responsive Design Systems, Accessible HTML5 & Modular TypeScript",
      initials: "FE",
    },
    {
      name: "Quality & Security Team",
      role: "DevSecOps & Reliability",
      specialty: "Auth Hardening, Rate Limiting, Input Sanitization & Audit Logging",
      initials: "QS",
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
} as const;

export const getHealth = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    service: "The Memon Software Company (MSC) API",
    status: "ok",
    uptimeSeconds: Math.floor(process.uptime()),
    database: getDatabaseStatus(),
    socketInitialized: isSocketServerInitialized(),
    timestamp: new Date().toISOString(),
  });
};

export const getCompanyInfo = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    data: COMPANY_INFO,
  });
};

export const submitContactForm = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as Record<string, unknown> | undefined;
    const senderName =
      typeof body?.["senderName"] === "string" ? body["senderName"].trim() : "";
    const senderEmail =
      typeof body?.["senderEmail"] === "string" ? body["senderEmail"].trim() : "";
    const subject =
      typeof body?.["subject"] === "string" ? body["subject"].trim() : "";
    const message =
      typeof body?.["message"] === "string" ? body["message"].trim() : "";

    if (senderName.length < 2 || senderName.length > 100) {
      throw new AppError(
        "Please provide your name (2 to 100 characters).",
        400,
        "INVALID_CONTACT_NAME"
      );
    }

    if (!EMAIL_PATTERN.test(senderEmail) || senderEmail.length > 160) {
      throw new AppError(
        "Please provide a valid email address.",
        400,
        "INVALID_CONTACT_EMAIL"
      );
    }

    if (message.length < 10 || message.length > 3000) {
      throw new AppError(
        "Please enter a message between 10 and 3000 characters.",
        400,
        "INVALID_CONTACT_MESSAGE"
      );
    }

    const result = await sendContactInquiryEmail({
      senderName,
      senderEmail,
      ...(subject ? { subject } : {}),
      message,
    });

    if (isSocketServerInitialized()) {
      emitToRole("admin", "notification", {
        id: randomUUID(),
        title: "New Contact Inquiry",
        message: `${senderName} (${senderEmail}) submitted a message.`,
        type: "info",
        createdAt: new Date().toISOString(),
      });
    }

    res.status(200).json({
      success: true,
      message: "Thank you for contacting MSC. Your message has been received.",
      messageId: result.messageId,
    });
  }
);
