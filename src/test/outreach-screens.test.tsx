import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OutreachComposer, type ComposerProps } from "@/components/spectrum-outreach";
import { Tracker } from "@/components/spectrum-tracker";
import { benCv, benTarget, buildFacts, defaultSharedIds, demoApplications } from "@/lib/outreach";
import { benProfile } from "@/lib/spectrum";

const now = new Date("2026-12-21T10:00:00Z");

function composer(overrides: Partial<ComposerProps> = {}) {
  const profile = benProfile();
  const facts = buildFacts(profile, benCv.en);
  const props: ComposerProps = {
    language: "en", profile, cvText: benCv.en, onCvText: vi.fn(), sharedIds: defaultSharedIds(facts), onSharedIds: vi.fn(),
    target: benTarget("en"), onTarget: vi.fn(), original: null, messageFactIds: [], draft: null, onDraft: vi.fn(),
    writing: false, error: false, onWrite: vi.fn(), onMarkSent: vi.fn(), onBack: vi.fn(), onTracker: vi.fn(), trackerCount: 0, ...overrides,
  };
  render(<OutreachComposer {...props} />);
  return props;
}

describe("Outreach composer", () => {
  it("shows CV lines as private until the person picks them", () => {
    const props = composer();
    const cvLine = screen.getByRole("button", { name: /Completed a basic Excel course/ });
    expect(cvLine).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(cvLine);
    expect(props.onSharedIds).toHaveBeenCalledWith(expect.arrayContaining(["cv:completed a basic excel course"]));
  });
  it("shows exactly the facts the message used and how many stayed private", () => {
    const message = { he: { subject: "ש", body: "גוף" }, en: { subject: "Hello Noa", body: "Hi Noa, I’m Ben." } };
    composer({ original: message, draft: message, messageFactIds: ["strength:acting", "strength:focus"] });
    const summary = screen.getByRole("complementary");
    expect(summary).toHaveTextContent("Acting & theater");
    expect(summary).not.toHaveTextContent("Creative storytelling");
    expect(summary).toHaveTextContent("details kept private");
    expect(screen.getByRole("link", { name: /Open in email/ })).toHaveAttribute("href", expect.stringMatching(/^mailto:\?subject=Hello%20Noa/));
  });
});

describe("Hiring tracker", () => {
  it("shows response metrics and lets the person update each employer’s stage", () => {
    const onStage = vi.fn();
    render(<Tracker language="en" apps={demoApplications(now, "en")} now={now} persist={false} onPersist={vi.fn()} onStage={onStage} onRemove={vi.fn()} onClear={vi.fn()} onAdd={vi.fn()} />);
    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByText(/A week with no reply/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Stage: City Library"), { target: { value: "replied" } });
    expect(onStage).toHaveBeenCalledWith("demo-4", "replied");
  });
});
