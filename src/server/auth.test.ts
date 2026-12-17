import { beforeEach, describe, expect, it } from "vitest";
import { resetTestDb } from "../../tests/db";
import { createAuth } from "./auth-core";
import { db } from "./db/client";

const auth = () => createAuth({ db: db(), baseURL: "http://localhost:3000", secret: "t".repeat(44), plugins: [] });

describe("auth against the real schema", () => {
  beforeEach(resetTestDb);

  it("signs a user up and back in with email and password", async () => {
    const signUp = await auth().api.signUpEmail({ body: { name: "Kai", email: "kai@test.local", password: "correct-horse" } });
    expect(signUp.user.email).toBe("kai@test.local");

    const signIn = await auth().api.signInEmail({ body: { email: "kai@test.local", password: "correct-horse" } });
    expect(signIn.token).toEqual(expect.any(String));
  });

  it("rejects a wrong password", async () => {
    await auth().api.signUpEmail({ body: { name: "Kai", email: "kai@test.local", password: "correct-horse" } });
    await expect(auth().api.signInEmail({ body: { email: "kai@test.local", password: "wrong-horse" } })).rejects.toThrow();
  });

  it("rejects passwords shorter than 8 characters", async () => {
    await expect(auth().api.signUpEmail({ body: { name: "Kai", email: "kai@test.local", password: "short" } })).rejects.toThrow();
  });
});
