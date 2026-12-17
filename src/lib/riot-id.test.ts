import { describe, expect, it } from "vitest";
import { parseRiotId } from "./riot-id";

describe("parseRiotId", () => {
  it("joins game name and tagline, accepting a leading # in the tag", () => {
    expect(parseRiotId({ name: "  Ace Br ", tag: "#br1" })).toEqual({ ok: true, riotId: "Ace Br#br1" });
    expect(parseRiotId({ name: "Jogadôr", tag: "0001" })).toEqual({ ok: true, riotId: "Jogadôr#0001" });
  });

  it("rejects names outside 3–16 characters", () => {
    expect(parseRiotId({ name: "ab", tag: "BR1" })).toEqual({ ok: false, field: "riotName", error: "O nome de jogo tem de 3 a 16 caracteres." });
    expect(parseRiotId({ name: "a".repeat(17), tag: "BR1" })).toMatchObject({ ok: false, field: "riotName" });
  });

  it("rejects tags that are not 3–5 letters or numbers", () => {
    expect(parseRiotId({ name: "Ace", tag: "b" })).toEqual({ ok: false, field: "riotTag", error: "A tagline tem de 3 a 5 letras ou números." });
    expect(parseRiotId({ name: "Ace", tag: "br-1" })).toMatchObject({ ok: false, field: "riotTag" });
  });

  it("treats missing fields as empty", () => {
    expect(parseRiotId({ name: null, tag: null })).toMatchObject({ ok: false, field: "riotName" });
  });
});
