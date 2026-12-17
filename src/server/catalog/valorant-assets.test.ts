import { describe, expect, it } from "vitest";
import { buildAgentIndex, buildBuddyIndex, fetchAgentIndex } from "./valorant-assets";

const agents = {
  data: [
    {
      uuid: "a1",
      displayName: "Neon",
      displayIcon: "https://media/neon.png",
      fullPortrait: "https://media/neon-full.png",
      role: { displayName: "Duelista" },
      backgroundGradientColors: ["413476ff", "0f1923ff"],
    },
    { uuid: "a2", displayName: "Sem retrato", displayIcon: null, fullPortrait: null, role: null, backgroundGradientColors: null },
  ],
};

const buddies = {
  data: [
    { uuid: "b1", displayName: "Chaveiro Moeda de VALORANT", displayIcon: "https://media/b1.png" },
    { uuid: "b2", displayName: "Sem ícone", displayIcon: null },
  ],
};

describe("buildAgentIndex", () => {
  it("maps agent uuids to name, role, icons and the agent's own color", () => {
    expect(buildAgentIndex(agents)["a1"]).toEqual({
      name: "Neon",
      role: "Duelista",
      icon: "https://media/neon.png",
      portrait: "https://media/neon-full.png",
      color: "#413476",
    });
  });

  it("drops agents without an icon", () => {
    expect(buildAgentIndex(agents)["a2"]).toBeUndefined();
  });
});

describe("buildBuddyIndex", () => {
  it("maps buddy uuids to a short name without the 'Chaveiro' prefix", () => {
    expect(buildBuddyIndex(buddies)["b1"]).toEqual({ name: "Moeda de VALORANT", icon: "https://media/b1.png" });
    expect(buildBuddyIndex(buddies)["b2"]).toBeUndefined();
  });
});

describe("fetchAgentIndex", () => {
  it("throws on an HTTP error so a failure is never cached", async () => {
    const failing: typeof fetch = async () => new Response("{}", { status: 503 });
    await expect(fetchAgentIndex(failing)).rejects.toThrow(/503/);
  });
});
