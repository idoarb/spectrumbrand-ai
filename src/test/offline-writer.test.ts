import { describe, expect, it } from "vitest";
import { writeOfflineOutreach, writeOfflinePosts } from "@/lib/offline-writer";

describe("Offline writers (GitHub Pages build)", () => {
  it("writes bilingual posts from the chosen chips only, with Ben’s Hebrew name", () => {
    const posts = writeOfflinePosts({ name: "Ben", strengths: ["Acting & theater", "Deep focus"], roles: ["QA tester"] });
    expect(posts.en.linkedin).toContain("acting & theater and deep focus");
    expect(posts.he.linkedin).toContain("אני בן");
    expect(posts.he.linkedin).toContain("משחק ותיאטרון וריכוז עמוק");
    expect(posts.he.facebook.match(/\p{Extended_Pictographic}/gu)?.length).toBe(1);
    expect(`${posts.he.linkedin}${posts.en.linkedin}`).not.toMatch(/autis|אוטיס|spectrum|רצף/i);
  });
  it("writes the outreach message from exactly the facts the person shared", () => {
    const facts = ["Deep focus", "Built sets for the drama club for 2 years"];
    const msg = writeOfflineOutreach({ name: "Dana", employer: "Kesem", role: "Production assistant", contactName: "Noa", channel: "email", facts });
    expect(msg.en.body).toContain("Hi Noa,");
    expect(msg.en.body).toContain("– Built sets for the drama club for 2 years");
    expect(msg.he.body).toContain("– ריכוז עמוק");
    expect(msg.he.body).toContain("ב-Kesem");
    expect(msg.en.subject).toBe("Production assistant role – Dana");
  });
  it("leaves the subject empty for LinkedIn messages", () => {
    const msg = writeOfflineOutreach({ name: "Dana", employer: "סטודיו קסם", role: "עיצוב", contactName: "", channel: "linkedin", facts: ["Deep focus"] });
    expect(msg.he.subject).toBe("");
    expect(msg.he.body).toContain("שלום לצוות סטודיו קסם,");
    expect(msg.he.body).toContain("בסטודיו קסם");
  });
});
