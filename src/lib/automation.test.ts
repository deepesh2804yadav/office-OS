import { describe, expect, it } from "vitest";
import { computeIsStale, extractActionItems, summarizeMonthly } from "./automation";
import { NAMING_CONVENTION } from "./constants";

describe("computeIsStale", () => {
  it("flags open items older than 48h", () => {
    const old = new Date(Date.now() - 49 * 60 * 60 * 1000);
    expect(computeIsStale(old, "in_progress")).toBe(true);
  });
  it("never flags done items", () => {
    const old = new Date(Date.now() - 100 * 60 * 60 * 1000);
    expect(computeIsStale(old, "done")).toBe(false);
  });
  it("ignores fresh items", () => {
    expect(computeIsStale(new Date(), "blocked")).toBe(false);
  });
});

describe("extractActionItems", () => {
  it("pulls ACTION/TODO/checkbox lines and owners", () => {
    const notes = `
Discussed agency lag.
ACTION: Send internal escalation note to Avery @Jordan
TODO: Confirm interview slots for Maya @Avery
- Follow up: naming convention on board deck
Random chatter should be ignored
    `;
    const items = extractActionItems(notes);
    expect(items).toHaveLength(3);
    expect(items[0].owner).toBe("Jordan");
    expect(items[1].owner).toBe("Avery");
    expect(items[2].description).toMatch(/naming convention/i);
  });
});

describe("naming convention", () => {
  it("accepts TEAM_slug_vN", () => {
    expect(NAMING_CONVENTION.test("LEGAL_vendor-msa_v2.pdf")).toBe(true);
    expect(NAMING_CONVENTION.test("messy board deck FINAL(2).pptx")).toBe(false);
  });
});

describe("monthly summary", () => {
  it("rolls closed vs stuck", () => {
    const text = summarizeMonthly([
      {
        weekOf: new Date(),
        closedItems: JSON.stringify([{ title: "Closed A" }]),
        stuckItems: JSON.stringify([{ title: "Stuck B", reason: "stale" }]),
        needsDecision: JSON.stringify([]),
      },
    ]);
    expect(text).toContain("Closed A");
    expect(text).toContain("Stuck B");
  });
});
