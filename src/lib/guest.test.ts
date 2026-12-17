import { describe, expect, it } from "vitest";
import { parseGuest } from "./guest";

describe("parseGuest", () => {
  it("accepts a full name and an email, normalised", () => {
    expect(parseGuest({ name: "  Ana   Souza ", email: " Ana@Mail.COM " })).toEqual({ ok: true, guest: { name: "Ana Souza", email: "ana@mail.com" } });
  });

  it("asks for first and last name", () => {
    expect(parseGuest({ name: "Ana", email: "ana@mail.com" })).toEqual({ ok: false, field: "name", error: "Digite nome e sobrenome." });
  });

  it("rejects an invalid email", () => {
    expect(parseGuest({ name: "Ana Souza", email: "ana@" })).toEqual({ ok: false, field: "email", error: "Digite um email válido." });
  });

  it("treats missing fields as empty", () => {
    expect(parseGuest({ name: null, email: null })).toMatchObject({ ok: false, field: "name" });
  });
});
