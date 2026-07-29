import { createServerFn } from "@tanstack/react-start";

export type Category = "meeting_request" | "actionable_task" | "needs_reply" | "fyi" | "spam";
export type Priority = "high" | "medium" | "low";

export interface EmailRecord {
  id: string;
  timestamp: string;
  sender: string;
  subject: string;
  category: Category;
  priority: Priority;
  action_taken: string;
  summary: string;
}

export interface ContactRecord {
  email: string;
  lastSubject: string;
  lastCategory: Category;
  lastContact: string;
}

// Anchor to today's midnight so SSR and client hydration produce identical
// ISO strings (assuming the same day). This avoids React hydration mismatches
// on rendered relative timestamps.
const BASE = (() => {
  const d = new Date();
  d.setHours(20, 30, 0, 0);
  return d;
})();
const hoursAgo = (h: number) =>
  new Date(BASE.getTime() - h * 3600_000).toISOString();

export const MOCK_EMAILS: EmailRecord[] = [
  {
    id: "e1",
    timestamp: hoursAgo(0.5),
    sender: "sarah.chen@acmecorp.com",
    subject: "Q3 planning sync — proposed times",
    category: "meeting_request",
    priority: "high",
    action_taken: "meeting_request",
    summary: "Sarah proposes three time slots next week for the Q3 planning sync; awaiting confirmation.",
  },
  {
    id: "e2",
    timestamp: hoursAgo(1.2),
    sender: "legal@northwind.io",
    subject: "Signed MSA attached — please countersign",
    category: "actionable_task",
    priority: "high",
    action_taken: "actionable_task",
    summary: "Northwind returned the signed MSA and needs a countersignature before Friday to close the deal.",
  },
  {
    id: "e3",
    timestamp: hoursAgo(2.1),
    sender: "marco@stellarlabs.dev",
    subject: "Re: API integration questions",
    category: "needs_reply",
    priority: "medium",
    action_taken: "needs_reply",
    summary: "Marco is blocked on webhook retry semantics and requested a short written clarification.",
  },
  {
    id: "e4",
    timestamp: hoursAgo(3.4),
    sender: "newsletter@producthunt.com",
    subject: "Today's top launches",
    category: "fyi",
    priority: "low",
    action_taken: "fyi",
    summary: "Daily digest of trending launches; no action required.",
  },
  {
    id: "e5",
    timestamp: hoursAgo(4.7),
    sender: "winner@lucky-draw-92.xyz",
    subject: "You have been selected!!!",
    category: "spam",
    priority: "low",
    action_taken: "spam",
    summary: "Suspicious sweepstakes email flagged and quarantined.",
  },
  {
    id: "e6",
    timestamp: hoursAgo(5.5),
    sender: "priya.raman@zenith-vc.com",
    subject: "Intro call next Tuesday?",
    category: "meeting_request",
    priority: "medium",
    action_taken: "meeting_request",
    summary: "Priya from Zenith VC requesting a 30-minute intro call sometime next Tuesday.",
  },
  {
    id: "e7",
    timestamp: hoursAgo(6.8),
    sender: "ops@vendorly.com",
    subject: "Invoice #4821 — payment due",
    category: "actionable_task",
    priority: "medium",
    action_taken: "actionable_task",
    summary: "Vendorly invoice #4821 for $2,340 is due in 5 days; forward to finance for approval.",
  },
  {
    id: "e8",
    timestamp: hoursAgo(8.1),
    sender: "dana.kim@lighthouse.co",
    subject: "Feedback on the pitch deck",
    category: "needs_reply",
    priority: "high",
    action_taken: "needs_reply",
    summary: "Dana shared detailed slide-level feedback on the pitch deck and expects a response before the board meeting.",
  },
  {
    id: "e9",
    timestamp: hoursAgo(10.3),
    sender: "updates@github.com",
    subject: "Weekly digest for your organization",
    category: "fyi",
    priority: "low",
    action_taken: "fyi",
    summary: "Weekly GitHub activity summary across your organization repositories.",
  },
  {
    id: "e10",
    timestamp: hoursAgo(23),
    sender: "sarah.chen@acmecorp.com",
    subject: "Prep doc for Q3 sync",
    category: "fyi",
    priority: "low",
    action_taken: "fyi",
    summary: "Sarah shared a shared-doc link with pre-read materials for the upcoming Q3 planning sync.",
  },
];

function deriveContacts(emails: EmailRecord[]): ContactRecord[] {
  const map = new Map<string, EmailRecord>();
  for (const e of emails) {
    const prev = map.get(e.sender);
    if (!prev || new Date(e.timestamp) > new Date(prev.timestamp)) map.set(e.sender, e);
  }
  return [...map.values()].map((e) => ({
    email: e.sender,
    lastSubject: e.subject,
    lastCategory: e.category,
    lastContact: e.timestamp,
  }));
}

const EMAIL_LOG_URL = "https://hinahina.app.n8n.cloud/webhook/email-log";
const CONTACTS_URL = "https://hinahina.app.n8n.cloud/webhook/contacts";

function cleanSender(sender: string): string {
  if (!sender) return "";
  try {
    const parsed = JSON.parse(sender);
    if (parsed && typeof parsed === "object") {
      if (parsed.text) {
        // Strip quotes around the display name if any
        return parsed.text.replace(/^["']|["']$/g, '');
      }
      if (Array.isArray(parsed.value) && parsed.value[0]?.address) {
        const item = parsed.value[0];
        return item.name ? `${item.name} <${item.address}>` : item.address;
      }
    }
  } catch (e) {
    // Not valid JSON, return original
  }
  return sender;
}

const fetchEmailsServer = createServerFn({ method: "GET" })
  .handler(async (): Promise<EmailRecord[]> => {
    const response = await fetch(EMAIL_LOG_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch emails: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("Invalid response format for emails: expected an array");
    }
    return data.map((e: any, index: number) => ({
      id: e.id || e.row_number?.toString() || `${e.sender}-${e.timestamp}-${index}`,
      timestamp: e.timestamp || new Date().toISOString(),
      sender: cleanSender(e.sender),
      subject: e.subject || "",
      category: (e.category || "fyi") as Category,
      priority: (e.priority || "low") as Priority,
      action_taken: e.action_taken || e.category || "fyi",
      summary: e.summary || e.subject || "No summary available.",
    })).sort(
      (a: EmailRecord, b: EmailRecord) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  });

const fetchContactsServer = createServerFn({ method: "GET" })
  .handler(async (): Promise<ContactRecord[]> => {
    const response = await fetch(CONTACTS_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch contacts: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("Invalid response format for contacts: expected an array");
    }
    return data.map((c: any) => {
      const rawEmail = c.Email || c.email || "";
      const email = cleanSender(rawEmail);
      const lastSubject = c.LastSubject || c.lastSubject || "";
      const lastCategory = (c.LastCategory || c.lastCategory || "fyi") as Category;
      const lastContact = c.LastContact || c.lastContact || new Date().toISOString();
      return {
        email,
        lastSubject,
        lastCategory,
        lastContact,
      };
    }).sort(
      (a: ContactRecord, b: ContactRecord) => new Date(b.lastContact).getTime() - new Date(a.lastContact).getTime()
    );
  });

// Data source abstraction — swap this to a real API later.
export const dataSource = {
  async listEmails(): Promise<EmailRecord[]> {
    try {
      return await fetchEmailsServer();
    } catch (error) {
      console.warn("Failed to fetch live emails via server function, falling back to mock data:", error);
      return MOCK_EMAILS;
    }
  },
  async listContacts(): Promise<ContactRecord[]> {
    try {
      return await fetchContactsServer();
    } catch (error) {
      console.warn("Failed to fetch live contacts via server function, falling back to derived mock contacts:", error);
      return deriveContacts(MOCK_EMAILS);
    }
  },
};

export const CATEGORY_LABELS: Record<Category, string> = {
  meeting_request: "Meeting",
  actionable_task: "Task",
  needs_reply: "Reply",
  fyi: "FYI",
  spam: "Spam",
};

export const CATEGORY_ORDER: Category[] = [
  "meeting_request",
  "actionable_task",
  "needs_reply",
  "fyi",
  "spam",
];

export const PRIORITY_ORDER: Priority[] = ["high", "medium", "low"];