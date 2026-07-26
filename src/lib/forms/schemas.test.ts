import { describe, expect, it } from "vitest";

import {
  changePasswordSchema,
  clientInviteSchema,
  emailInviteSchema,
  forgotPasswordSchema,
  inviteLinkSchema,
  loginSchema,
  openInviteSchema,
  profileDetailsSchema,
  programCreateSchema,
  recipeUploadSchema,
  registerInviteSchema,
  resetPasswordSchema,
  skillUploadSchema,
  tipUploadSchema,
} from "@/lib/forms/schemas";

describe("loginSchema", () => {
  it("accepts valid credentials", () => {
    expect(
      loginSchema.safeParse({
        email: "a@b.com",
        password: "Password1",
        remember_me: true,
      }).success,
    ).toBe(true);
  });

  it("rejects invalid email and short password", () => {
    const res = loginSchema.safeParse({
      email: "not-an-email",
      password: "short",
      remember_me: false,
    });
    expect(res.success).toBe(false);
  });
});

describe("forgotPasswordSchema / resetPasswordSchema", () => {
  it("requires email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "" }).success).toBe(false);
    expect(forgotPasswordSchema.safeParse({ email: "ok@ex.com" }).success).toBe(true);
  });

  it("requires matching passwords and token", () => {
    expect(
      resetPasswordSchema.safeParse({
        token: "abc",
        password: "Password1",
        confirm_password: "Password2",
      }).success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({
        token: "",
        password: "Password1",
        confirm_password: "Password1",
      }).success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({
        token: "tok",
        password: "Password1",
        confirm_password: "Password1",
      }).success,
    ).toBe(true);
  });
});

describe("profileDetailsSchema", () => {
  it("requires core fields and a valid international phone", () => {
    expect(
      profileDetailsSchema.safeParse({
        first_name: "A",
        last_name: "B",
        phone: "123",
        delivery_address: "Here",
      }).success,
    ).toBe(false);
    expect(
      profileDetailsSchema.safeParse({
        first_name: "A",
        last_name: "B",
        phone: "+15550100",
        delivery_address: "Here",
      }).success,
    ).toBe(false);
    expect(
      profileDetailsSchema.safeParse({
        first_name: "A",
        last_name: "B",
        phone: "+14155552671",
        delivery_address: "Here",
      }).success,
    ).toBe(true);
  });
});

describe("changePasswordSchema / registerInviteSchema", () => {
  it("rejects mismatched confirm password", () => {
    expect(
      changePasswordSchema.safeParse({
        current_password: "Password1",
        new_password: "Password2",
        confirm_password: "Password3",
      }).success,
    ).toBe(false);
    expect(
      registerInviteSchema.safeParse({
        email: "a@b.com",
        password: "Password1",
        confirm_password: "Password1",
      }).success,
    ).toBe(true);
  });
});

describe("recipeUploadSchema", () => {
  it("requires name and validates survey URL when set", () => {
    expect(
      recipeUploadSchema.safeParse({ name: "", is_protected: false }).success,
    ).toBe(false);
    expect(
      recipeUploadSchema.safeParse({
        name: "Soup",
        is_protected: false,
        survey_url: "not-a-url",
      }).success,
    ).toBe(false);
    expect(
      recipeUploadSchema.safeParse({
        name: "Soup",
        is_protected: false,
        survey_url: "https://example.com/survey",
      }).success,
    ).toBe(true);
    expect(
      recipeUploadSchema.safeParse({
        name: "Soup",
        is_protected: false,
        survey_url: "",
      }).success,
    ).toBe(true);
  });
});

describe("skillUploadSchema / tipUploadSchema", () => {
  it("requires name", () => {
    expect(skillUploadSchema.safeParse({ name: "  " }).success).toBe(false);
    expect(tipUploadSchema.safeParse({ name: "Tip" }).success).toBe(true);
  });
});

describe("programCreateSchema", () => {
  it("validates weeks range", () => {
    expect(
      programCreateSchema.safeParse({ name: "P", weeks: "0" }).success,
    ).toBe(false);
    expect(
      programCreateSchema.safeParse({ name: "P", weeks: "8" }).success,
    ).toBe(true);
    expect(
      programCreateSchema.safeParse({ name: "P", weeks: "105" }).success,
    ).toBe(false);
  });
});

describe("invite schemas", () => {
  it("inviteLinkSchema requires non-empty link", () => {
    expect(inviteLinkSchema.safeParse({ invite_link: "  " }).success).toBe(false);
    expect(inviteLinkSchema.safeParse({ invite_link: "tok" }).success).toBe(true);
  });

  it("emailInviteSchema requires program for USER", () => {
    expect(
      emailInviteSchema.safeParse({
        email: "a@b.com",
        role_hint: "USER",
        program_id: null,
      }).success,
    ).toBe(false);
    expect(
      emailInviteSchema.safeParse({
        email: "a@b.com",
        role_hint: "USER",
        program_id: "prog-1",
      }).success,
    ).toBe(true);
    expect(
      emailInviteSchema.safeParse({
        email: "a@b.com",
        role_hint: "CLIENT",
      }).success,
    ).toBe(true);
  });

  it("openInviteSchema validates max uses and USER program", () => {
    expect(
      openInviteSchema.safeParse({
        role_hint: "USER",
        max_uses: "0",
        program_id: "p1",
      }).success,
    ).toBe(false);
    expect(
      openInviteSchema.safeParse({
        role_hint: "USER",
        max_uses: "5",
        program_id: null,
      }).success,
    ).toBe(false);
    expect(
      openInviteSchema.safeParse({
        role_hint: "ADMIN",
        max_uses: "2",
      }).success,
    ).toBe(true);
  });

  it("clientInviteSchema requires email and program", () => {
    expect(
      clientInviteSchema.safeParse({ email: "a@b.com", program_id: "" }).success,
    ).toBe(false);
    expect(
      clientInviteSchema.safeParse({
        email: "a@b.com",
        program_id: "p1",
      }).success,
    ).toBe(true);
  });
});
