import { z } from "zod";
import { roles, strengths, type Language, type Profile } from "./spectrum";

/*
 * Outreach journey: CV facts -> a message to one employer -> tracking the employer's reply.
 * Browser-safe: no server imports, so the composer, tracker and server function share it.
 */

export type FactSource = "strength" | "role" | "cv";
export interface ShareableFact { id: string; source: FactSource; label: LocalizedFact }
type LocalizedFact = Record<Language, string>;

export const MAX_CV_FACTS = 8;
export const MAX_SHARED_FACTS = 8;
export const FOLLOW_UP_AFTER_DAYS = 7;

/** Splits pasted CV text into short, separate facts the person can share or keep private. */
export function cvTextToFacts(cv: string): string[] {
  const seen = new Set<string>();
  const facts: string[] = [];
  for (const raw of cv.split(/\r?\n|•|·|;/)) {
    const line = raw.replace(/^[\s\-–—*\d.)]+/, "").replace(/\s+/g, " ").trim().slice(0, 160).trim();
    if (line.length < 3 || seen.has(line.toLowerCase())) continue;
    seen.add(line.toLowerCase());
    facts.push(line);
    if (facts.length === MAX_CV_FACTS) break;
  }
  return facts;
}

export function buildFacts(profile: Profile, cvText: string): ShareableFact[] {
  const same = (text: string): LocalizedFact => ({ he: text, en: text });
  return [
    ...strengths.filter((s) => profile.strengthIds.includes(s.id)).map((s) => ({ id: `strength:${s.id}`, source: "strength" as const, label: { ...s.label } })),
    ...(profile.passion.trim() ? [{ id: "strength:passion", source: "strength" as const, label: same(profile.passion.trim()) }] : []),
    ...roles.filter((r) => profile.roleIds.includes(r.id)).map((r) => ({ id: `role:${r.id}`, source: "role" as const, label: { ...r.label } })),
    ...(profile.customRole.trim() ? [{ id: "role:custom", source: "role" as const, label: same(profile.customRole.trim()) }] : []),
    ...cvTextToFacts(cvText).map((line) => ({ id: `cv:${line.toLowerCase()}`, source: "cv" as const, label: same(line) })),
  ];
}

/** Strengths are on by default; every CV line stays private until the person turns it on. */
export const defaultSharedIds = (facts: ShareableFact[]) => facts.filter((f) => f.source === "strength").map((f) => f.id);

export type Channel = "email" | "linkedin";
export interface OutreachTarget { employer: string; role: string; contactName: string; channel: Channel }
export const emptyTarget = (): OutreachTarget => ({ employer: "", role: "", contactName: "", channel: "email" });

export function canWriteOutreach(target: OutreachTarget, sharedCount: number): boolean {
  return target.employer.trim().length > 0 && target.role.trim().length > 0 && sharedCount > 0 && sharedCount <= MAX_SHARED_FACTS;
}

export const outreachInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  employer: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(160),
  contactName: z.string().trim().max(80),
  channel: z.enum(["email", "linkedin"]),
  facts: z.array(z.string().trim().min(1).max(160)).min(1).max(MAX_SHARED_FACTS),
});
export type OutreachInput = z.infer<typeof outreachInputSchema>;

const messageSchema = z.object({ subject: z.string(), body: z.string().min(1) });
export const bilingualMessageSchema = z.object({ he: messageSchema, en: messageSchema });
export type OutreachMessage = z.infer<typeof messageSchema>;
export type BilingualMessage = z.infer<typeof bilingualMessageSchema>;

export function mailtoHref(message: OutreachMessage): string {
  return `mailto:?subject=${encodeURIComponent(message.subject)}&body=${encodeURIComponent(message.body)}`;
}

/* ---------- Hiring progress ---------- */

export const pipelineStages = ["sent", "replied", "interview", "offer", "hired"] as const;
export const closedStages = ["declined", "noReply"] as const;
export type Stage = (typeof pipelineStages)[number] | (typeof closedStages)[number];
export const allStages: Stage[] = [...pipelineStages, ...closedStages];
const RESPONDED: Stage[] = ["replied", "interview", "offer", "hired", "declined"];
const rank = (stage: Stage) => (pipelineStages as readonly string[]).indexOf(stage);

export interface Application {
  id: string;
  employer: string;
  role: string;
  channel: Channel;
  sentAt: string;
  stage: Stage;
  history: { stage: Stage; at: string }[];
  sharedFactCount: number;
  cvFactCount: number;
  isDemo: boolean;
}

export function newApplication(target: OutreachTarget, shared: ShareableFact[], at: Date, isDemo: boolean): Application {
  const sentAt = at.toISOString();
  return {
    id: `${at.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    employer: target.employer.trim(), role: target.role.trim(), channel: target.channel, sentAt,
    stage: "sent", history: [{ stage: "sent", at: sentAt }],
    sharedFactCount: shared.length, cvFactCount: shared.filter((f) => f.source === "cv").length, isDemo,
  };
}

/**
 * Moving back along the pipeline is a correction: later steps that never happened are dropped.
 * Only the current closed stage (declined / no reply) is kept, so a mistaken one is undone too.
 */
export function setStage(app: Application, stage: Stage, at: Date): Application {
  if (stage === app.stage) return app;
  const target = rank(stage);
  const kept = app.history.filter((h) => rank(h.stage) >= 0 && (target < 0 || rank(h.stage) < target));
  return { ...app, stage, history: [...kept, { stage, at: at.toISOString() }] };
}

const reached = (app: Application, stages: Stage[]) => app.history.some((h) => stages.includes(h.stage));
export const daysBetween = (from: string, to: Date) => Math.max(0, Math.floor((to.getTime() - new Date(from).getTime()) / 86_400_000));
export const needsFollowUp = (app: Application, now: Date) => app.stage === "sent" && daysBetween(app.sentAt, now) >= FOLLOW_UP_AFTER_DAYS;

export interface OutreachMetrics {
  sent: number; responded: number; interviews: number; offers: number; hired: number;
  responseRate: number; interviewRate: number; offerRate: number;
  avgDaysToReply: number | null; followUps: number;
  funnel: { stage: Stage; count: number }[];
}

export function outreachMetrics(apps: Application[], now: Date): OutreachMetrics {
  const sent = apps.length;
  const responded = apps.filter((a) => reached(a, RESPONDED));
  const interviews = apps.filter((a) => reached(a, ["interview", "offer", "hired"])).length;
  const offers = apps.filter((a) => reached(a, ["offer", "hired"])).length;
  const hired = apps.filter((a) => reached(a, ["hired"])).length;
  const replyDays = responded.map((a) => {
    const first = a.history.find((h) => RESPONDED.includes(h.stage));
    return first ? daysBetween(a.sentAt, new Date(first.at)) : 0;
  });
  const pct = (n: number) => (sent ? Math.round((n / sent) * 100) : 0);
  return {
    sent, responded: responded.length, interviews, offers, hired,
    responseRate: pct(responded.length), interviewRate: pct(interviews), offerRate: pct(offers),
    avgDaysToReply: replyDays.length ? Math.round((replyDays.reduce((a, b) => a + b, 0) / replyDays.length) * 10) / 10 : null,
    followUps: apps.filter((a) => needsFollowUp(a, now)).length,
    funnel: [
      { stage: "sent", count: sent },
      { stage: "replied", count: responded.length },
      { stage: "interview", count: interviews },
      { stage: "offer", count: offers },
      { stage: "hired", count: hired },
    ],
  };
}

/* ---------- On-device storage (opt-in only; demo entries are never stored) ---------- */

export const TRACKER_STORAGE_KEY = "spectrumbrand.tracker.v1";
const applicationSchema = z.object({
  id: z.string(), employer: z.string().max(120), role: z.string().max(160), channel: z.enum(["email", "linkedin"]),
  sentAt: z.string(), stage: z.enum(allStages as [Stage, ...Stage[]]),
  history: z.array(z.object({ stage: z.enum(allStages as [Stage, ...Stage[]]), at: z.string() })),
  sharedFactCount: z.number(), cvFactCount: z.number(), isDemo: z.boolean(),
});

export function parseStoredApplications(raw: string | null): Application[] | null {
  if (!raw) return null;
  try { return z.array(applicationSchema).parse(JSON.parse(raw)); } catch { return null; }
}
export const serializeApplications = (apps: Application[]) => JSON.stringify(apps.filter((a) => !a.isDemo));

/* ---------- Demo: Ben's CV and a few past applications so the journey shows real numbers ---------- */

export const benCv: Record<Language, string> = {
  en: "Built props and sets for the school drama club for 2 years\nTested 3 indie games for friends and wrote bug notes\nCompleted a basic Excel course\nVolunteer at the community library on Fridays",
  he: "בניתי תפאורה ואביזרים לחוג הדרמה של בית הספר במשך שנתיים\nבדקתי 3 משחקי אינדי לחברים וכתבתי דוחות באגים\nסיימתי קורס אקסל בסיסי\nמתנדב בספרייה הקהילתית בימי שישי",
};
export const benTarget = (language: Language): OutreachTarget => ({
  employer: language === "he" ? "סטודיו קסם אנימציה" : "Kesem Animation Studio",
  role: language === "he" ? "עוזר/ת הפקה" : "Production assistant",
  contactName: language === "he" ? "נועה" : "Noa", channel: "email",
});

export function demoApplications(now: Date, language: Language): Application[] {
  const day = 86_400_000;
  const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * day).toISOString();
  const he = language === "he";
  const make = (id: string, employer: string, role: string, steps: [[Stage, number], ...[Stage, number][]]): Application => ({
    id: `demo-${id}`, employer, role, channel: "email", sentAt: at(steps[0][1]),
    stage: steps.at(-1)![0], history: steps.map(([stage, ago]) => ({ stage, at: at(ago) })),
    sharedFactCount: 4, cvFactCount: 2, isDemo: true,
  });
  return [
    make("1", he ? "בודקי איכות בע״מ" : "QualityFirst Labs", he ? "בודק/ת תוכנה QA" : "QA tester", [["sent", 21], ["replied", 17], ["interview", 12], ["offer", 3]]),
    make("2", he ? "תיאטרון הקהילה" : "Community Theater", he ? "עוזר/ת הפקה" : "Production assistant", [["sent", 18], ["replied", 15], ["interview", 9]]),
    make("3", he ? "פיקסל גיימס" : "Pixel Games", he ? "בודק/ת משחקים" : "Game tester", [["sent", 14], ["declined", 10]]),
    make("4", he ? "ספריית העיר" : "City Library", he ? "עוזר/ת דיגיטל" : "Digital assistant", [["sent", 10]]),
  ];
}

/* ---------- Copy ---------- */

interface OutreachCopy {
  composerBadge: string; composerTitle: string; composerHint: string;
  cvTitle: string; cvHint: string; cvPlaceholder: string;
  factsTitle: string; factsHint: string; factSource: Record<FactSource, string>; shared: string; private: string; factsLimit: string;
  targetTitle: string; employer: string; role: string; contactName: string; contactHint: string;
  channel: string; channels: Record<Channel, string>;
  write: string; writing: string; writeError: string;
  messageTitle: string; messageHint: string; subject: string; body: string; edited: string; restore: string;
  sharedSummary: string; stale: string; notShared: (n: number) => string; nothingSent: string;
  copyMessage: string; copied: string; openEmail: string; markSent: string; back: string; toTracker: string;
  trackerBadge: string; trackerTitle: string; trackerHint: string; empty: string; addEmployer: string;
  metrics: { sent: string; responseRate: string; interviews: string; offers: string; avgReply: string; days: string; none: string };
  funnelTitle: string; listTitle: string; sentOn: string; daysAgo: (n: number) => string; followUp: string;
  stage: string; stages: Record<Stage, string>; remove: string;
  storeTitle: string; storeHint: string; storeOn: string; storeOff: string; clearAll: string; confirmClear: string;
  demoNote: string; vsCv: { title: string; points: [string, string, string] };
}

export const outreachCopy: Record<Language, OutreachCopy> = {
  he: {
    composerBadge: "שלב הבא: פנייה למעסיק", composerTitle: "פנייה אישית, עם הפרטים שאתם בוחרים.", composerHint: "ממה שכבר עשיתם — למעסיק אחד, במילים שלכם.",
    cvTitle: "מקורות החיים שלכם", cvHint: "הדביקו את קורות החיים או כתבו שורה לכל דבר שעשיתם. כל שורה הופכת לפרט נפרד.", cvPlaceholder: "למשל: התנדבתי בספרייה הקהילתית שנה וחצי",
    factsTitle: "מה יופיע בפנייה?", factsHint: "רק פרטים מסומנים נשלחים לכתיבה. שורות מקורות החיים פרטיות עד שתבחרו בהן.",
    factSource: { strength: "חוזקה", role: "תפקיד", cv: "מקורות חיים" }, shared: "ייכלל", private: "פרטי", factsLimit: `אפשר לבחור עד ${MAX_SHARED_FACTS} פרטים.`,
    targetTitle: "למי פונים?", employer: "שם המעסיק", role: "התפקיד", contactName: "שם איש/אשת הקשר (לא חובה)", contactHint: "אם יש לכם שם — הפנייה תהיה אישית יותר.",
    channel: "איך שולחים?", channels: { email: "מייל", linkedin: "הודעה בלינקדאין" },
    write: "כותבים את הפנייה", writing: "כותבים פנייה מהפרטים שבחרתם…", writeError: "לא הצלחנו לכתוב את הפנייה. הפרטים שלכם נשמרו — אפשר לנסות שוב.",
    messageTitle: "הפנייה שלכם", messageHint: "אפשר לשנות כל מילה. אתם שולחים — לא אנחנו.", subject: "נושא", body: "תוכן ההודעה", edited: "ערכתם את ההודעה", restore: "חזרה לנוסח המקורי",
    sharedSummary: "מה המעסיק יראה", stale: "שיניתם את הפרטים אחרי הכתיבה — כתבו שוב כדי לעדכן את ההודעה.", notShared: (n) => n === 1 ? "פרט אחד נשאר פרטי" : `${n} פרטים נשארו פרטיים`, nothingSent: "שום דבר לא נשלח אוטומטית. מעתיקים, שולחים בעצמכם ומסמנים כאן.",
    copyMessage: "העתקת ההודעה", copied: "ההודעה הועתקה", openEmail: "פתיחה במייל", markSent: "שלחתי — עוקבים אחרי התגובה", back: "חזרה לפרטים", toTracker: "הפניות שלי",
    trackerBadge: "מעקב אחרי התהליך", trackerTitle: "מי ענה, ואיפה אתם בתהליך.", trackerHint: "מעדכנים שלב כשמעסיק עונה. המספרים מראים מה עובד.", empty: "עוד לא סימנתם פנייה שנשלחה. כשתשלחו — היא תופיע כאן.", addEmployer: "פנייה למעסיק נוסף",
    metrics: { sent: "פניות שנשלחו", responseRate: "שיעור תגובה", interviews: "ראיונות", offers: "הצעות עבודה", avgReply: "זמן ממוצע לתשובה", days: "ימים", none: "—" },
    funnelTitle: "ההתקדמות בתהליך הגיוס", listTitle: "הפניות", sentOn: "נשלח", daysAgo: (n) => n === 0 ? "היום" : n === 1 ? "לפני יום" : `לפני ${n} ימים`, followUp: "עבר שבוע בלי תשובה — זה זמן טוב להודעת המשך קצרה.",
    stage: "שלב", stages: { sent: "נשלח", replied: "המעסיק ענה", interview: "ראיון", offer: "הצעת עבודה", hired: "התקבלתי", declined: "לא הפעם", noReply: "לא ענו" }, remove: "מחיקה",
    storeTitle: "שמירה במכשיר הזה", storeHint: "רק שם המעסיק, התפקיד, השלב והתאריכים. בלי קורות חיים ובלי תוכן ההודעות. לא נשלח לשום מקום.", storeOn: "נשמר במכשיר", storeOff: "לא נשמר — נמחק כשסוגרים", clearAll: "מחיקת כל המעקב", confirmClear: "למחוק את כל הפניות מהמעקב?",
    demoNote: "בדמו של בן מוצגות גם פניות לדוגמה, כדי לראות איך נראים המספרים. הן לא נשמרות.",
    vsCv: { title: "לא עוד מחולל קורות חיים", points: ["אתם בוחרים כל פרט שיוצא", "פנייה למעסיק מסוים, לא מסמך כללי", "רואים מי ענה ואיפה אתם בתהליך"] },
  },
  en: {
    composerBadge: "Next step: reach an employer", composerTitle: "A personal note, with only the details you choose.", composerHint: "From what you’ve already done — to one employer, in your words.",
    cvTitle: "Your CV", cvHint: "Paste your CV or write one line for each thing you’ve done. Every line becomes a separate detail.", cvPlaceholder: "For example: Volunteered at the community library for 18 months",
    factsTitle: "What goes into the message?", factsHint: "Only checked details are used for writing. CV lines stay private until you pick them.",
    factSource: { strength: "Strength", role: "Role", cv: "CV" }, shared: "Included", private: "Private", factsLimit: `You can pick up to ${MAX_SHARED_FACTS} details.`,
    targetTitle: "Who are you writing to?", employer: "Employer name", role: "Role", contactName: "Contact person’s name (optional)", contactHint: "If you have a name, the note feels more personal.",
    channel: "How will you send it?", channels: { email: "Email", linkedin: "LinkedIn message" },
    write: "Write my message", writing: "Writing from the details you picked…", writeError: "We couldn’t write the message. Your details are still here — try again.",
    messageTitle: "Your message", messageHint: "Change any word. You send it — we don’t.", subject: "Subject", body: "Message", edited: "You edited this message", restore: "Back to the original wording",
    sharedSummary: "What the employer will see", stale: "You changed the details after writing — write again to update the message.", notShared: (n) => n === 1 ? "1 detail kept private" : `${n} details kept private`, nothingSent: "Nothing is sent automatically. Copy it, send it yourself, then mark it here.",
    copyMessage: "Copy message", copied: "Message copied", openEmail: "Open in email", markSent: "I sent it — track the reply", back: "Back to details", toTracker: "My applications",
    trackerBadge: "Hiring progress", trackerTitle: "Who replied, and where you stand.", trackerHint: "Update the stage when an employer answers. The numbers show what’s working.", empty: "You haven’t marked a message as sent yet. Once you do, it shows up here.", addEmployer: "Reach another employer",
    metrics: { sent: "Messages sent", responseRate: "Response rate", interviews: "Interviews", offers: "Job offers", avgReply: "Average time to reply", days: "days", none: "—" },
    funnelTitle: "Progress through hiring", listTitle: "Applications", sentOn: "Sent", daysAgo: (n) => n === 0 ? "today" : n === 1 ? "1 day ago" : `${n} days ago`, followUp: "A week with no reply — a good time for a short follow-up.",
    stage: "Stage", stages: { sent: "Sent", replied: "Employer replied", interview: "Interview", offer: "Job offer", hired: "Hired", declined: "Not this time", noReply: "No reply" }, remove: "Remove",
    storeTitle: "Keep on this device", storeHint: "Only employer, role, stage and dates. No CV and no message text. Never sent anywhere.", storeOn: "Saved on this device", storeOff: "Not saved — cleared when you close", clearAll: "Delete all tracking", confirmClear: "Delete every application from the tracker?",
    demoNote: "Ben’s demo also shows sample applications so you can see the numbers. They are never saved.",
    vsCv: { title: "Not another CV generator", points: ["You choose every detail that goes out", "A note to a specific employer, not a generic document", "See who replied and where you stand"] },
  },
};
