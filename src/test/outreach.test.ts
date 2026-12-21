import { describe, expect, it } from "vitest";
import {
  buildFacts, canWriteOutreach, cvTextToFacts, defaultSharedIds, demoApplications, emptyTarget, mailtoHref, MAX_CV_FACTS,
  needsFollowUp, newApplication, outreachInputSchema, outreachMetrics, parseStoredApplications, serializeApplications, setStage,
} from "@/lib/outreach";
import { benProfile } from "@/lib/spectrum";

const day = 86_400_000;
const now = new Date("2026-12-21T10:00:00Z");
const target = { employer: "Kesem Studio", role: "Production assistant", contactName: "", channel: "email" as const };

describe("CV to shareable facts", () => {
  it("splits pasted CV lines and bullets into separate, de-duplicated facts", () => {
    expect(cvTextToFacts("- Built sets for 2 years\n• Built sets for 2 years\n1. Library volunteer; Excel course\n\n  ")).toEqual(["Built sets for 2 years", "Library volunteer", "Excel course"]);
  });
  it("caps the number and length of CV facts", () => {
    const facts = cvTextToFacts(Array.from({ length: 20 }, (_, i) => `Line ${i} ${"x".repeat(200)}`).join("\n"));
    expect(facts).toHaveLength(MAX_CV_FACTS);
    expect(facts.every((f) => f.length <= 160)).toBe(true);
  });
  it("keeps CV lines private by default and shares only strengths", () => {
    const facts = buildFacts(benProfile(), "Built sets\nExcel course");
    const shared = defaultSharedIds(facts);
    expect(facts.filter((f) => f.source === "cv")).toHaveLength(2);
    expect(shared.some((id) => id.startsWith("cv:"))).toBe(false);
    expect(shared.some((id) => id.startsWith("role:"))).toBe(false);
    expect(shared).toEqual(["strength:acting", "strength:focus", "strength:story"]);
  });
});

describe("Writing an outreach message", () => {
  it("needs an employer, a role and at least one chosen fact", () => {
    expect(canWriteOutreach(emptyTarget(), 2)).toBe(false);
    expect(canWriteOutreach(target, 0)).toBe(false);
    expect(canWriteOutreach(target, 2)).toBe(true);
    expect(canWriteOutreach(target, 9)).toBe(false);
  });
  it("validates what reaches the server", () => {
    expect(outreachInputSchema.safeParse({ name: "Ben", ...target, facts: ["Deep focus"] }).success).toBe(true);
    expect(outreachInputSchema.safeParse({ name: "Ben", ...target, facts: [] }).success).toBe(false);
  });
  it("builds a mailto link without a recipient, so the person chooses who gets it", () => {
    expect(mailtoHref({ subject: "Hi & hello", body: "Line 1\nLine 2" })).toBe("mailto:?subject=Hi%20%26%20hello&body=Line%201%0ALine%202");
  });
});

describe("Hiring progress", () => {
  const sent = (daysAgo: number) => newApplication(target, [], new Date(now.getTime() - daysAgo * day), false);

  it("counts declines as employer responses but not as interviews", () => {
    const declined = setStage(sent(10), "declined", new Date(now.getTime() - 5 * day));
    const m = outreachMetrics([declined, sent(2)], now);
    expect(m.responded).toBe(1);
    expect(m.responseRate).toBe(50);
    expect(m.interviews).toBe(0);
    expect(m.avgDaysToReply).toBe(5);
  });
  it("tracks the funnel from sent to hired", () => {
    let app = sent(20);
    for (const [stage, ago] of [["replied", 18], ["interview", 12], ["offer", 4]] as const) app = setStage(app, stage, new Date(now.getTime() - ago * day));
    const m = outreachMetrics([app, sent(3)], now);
    expect(m.funnel.map((s) => s.count)).toEqual([2, 1, 1, 1, 0]);
    expect(m.offerRate).toBe(50);
  });
  it("treats moving back as a correction, not as progress", () => {
    const wrong = setStage(setStage(sent(5), "interview", now), "replied", now);
    expect(outreachMetrics([wrong], now).interviews).toBe(0);
    const undone = setStage(setStage(sent(5), "declined", now), "sent", now);
    expect(outreachMetrics([undone], now).responded).toBe(0);
  });
  it("suggests a follow-up after a week without a reply", () => {
    expect(needsFollowUp(sent(8), now)).toBe(true);
    expect(needsFollowUp(sent(3), now)).toBe(false);
    expect(outreachMetrics([sent(8), sent(1)], now).followUps).toBe(1);
  });
  it("gives the Ben demo real numbers to show", () => {
    const m = outreachMetrics(demoApplications(now, "en"), now);
    expect(m.sent).toBe(4);
    expect(m.responseRate).toBe(75);
    expect(m.interviews).toBe(2);
    expect(m.offers).toBe(1);
  });
});

describe("On-device storage", () => {
  it("never stores demo entries and stores no message text or CV", () => {
    const real = newApplication(target, [], now, false);
    const raw = serializeApplications([...demoApplications(now, "en"), real]);
    expect(parseStoredApplications(raw)).toEqual([real]);
    expect(raw).not.toMatch(/body|subject|cv"/i);
  });
  it("ignores corrupt storage", () => {
    expect(parseStoredApplications("{not json")).toBeNull();
    expect(parseStoredApplications(JSON.stringify([{ id: 1 }]))).toBeNull();
  });
});
