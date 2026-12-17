import { describe, expect, it } from "vitest";
import { buildSkinIndex } from "./valorant-skins";

const payload = {
  status: 200,
  data: [
    { uuid: "a", displayName: "Reaver Vandal", displayIcon: "https://media/a.png", levels: [{ uuid: "a1", displayIcon: "https://media/a1.png" }] },
    { uuid: "b", displayName: "Prime Phantom", displayIcon: null, levels: [{ uuid: "b1", displayIcon: "https://media/b1.png" }] },
    { uuid: "c", displayName: "Standard Classic", displayIcon: null, levels: [] },
  ],
};

describe("buildSkinIndex", () => {
  it("maps skin uuids to name and icon", () => {
    expect(buildSkinIndex(payload).get("a")).toEqual({ name: "Reaver Vandal", icon: "https://media/a.png" });
  });

  it("falls back to the first level icon", () => {
    expect(buildSkinIndex(payload).get("b")?.icon).toBe("https://media/b1.png");
  });

  it("keeps skins without any icon, with a null icon", () => {
    expect(buildSkinIndex(payload).get("c")).toEqual({ name: "Standard Classic", icon: null });
  });
});
