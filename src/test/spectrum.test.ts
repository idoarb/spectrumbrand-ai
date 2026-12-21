import { describe, expect, it } from "vitest";
import { benProfile, canContinue, emptyProfile, profileName, selectedRoles, selectedStrengths, WRITING_MINIMUM_MS } from "@/lib/spectrum";

describe("SpectrumBrand profile journey", () => {
  it("requires a name before proceeding", () => {
    const profile = emptyProfile();
    expect(canContinue(profile, 0)).toBe(false);
    profile.name = "  ";
    expect(canContinue(profile, 0)).toBe(false);
    profile.name = "Dana";
    expect(canContinue(profile, 0)).toBe(true);
  });
  it("accepts tapped strengths or a custom passion", () => {
    const profile = emptyProfile();
    expect(canContinue(profile, 1)).toBe(false);
    profile.strengthIds = ["acting"];
    expect(canContinue(profile, 1)).toBe(true);
    profile.strengthIds = [];
    profile.passion = "Animation";
    expect(canContinue(profile, 1)).toBe(true);
  });
  it("accepts quick-tap roles or a custom job", () => {
    const profile = emptyProfile();
    expect(canContinue(profile, 2)).toBe(false);
    profile.roleIds = ["qa"];
    expect(canContinue(profile, 2)).toBe(true);
    profile.roleIds = [];
    profile.customRole = "Library assistant";
    expect(canContinue(profile, 2)).toBe(true);
  });
  it("prefills Ben with acting, deep focus and creative storytelling", () => {
    expect(selectedStrengths(benProfile(), "en")).toEqual(["Acting & theater", "Deep focus", "Creative storytelling"]);
  });
  it("prefills Ben with creative assistant or QA tester roles", () => {
    expect(selectedRoles(benProfile(), "en")).toEqual(["Creative assistant", "QA tester"]);
  });
  it("keeps Ben’s demo name natural in both languages without changing personal names", () => {
    expect(profileName(benProfile(), "he")).toBe("בן");
    expect(profileName(benProfile(), "en")).toBe("Ben");
    expect(profileName({ ...emptyProfile(), name: "דנה" }, "en")).toBe("דנה");
  });
  it("shows the animated writing stage for at least 2.5 seconds", () => {
    expect(WRITING_MINIMUM_MS).toBe(2500);
  });
});