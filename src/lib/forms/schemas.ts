import { isValidPhoneNumber } from "libphonenumber-js";
import { z } from "zod";

export const recipeUploadSchema = z.object({
  name: z.string().trim().min(1, "Recipe name is required"),
  description: z.string().optional(),
  ingredients: z.string().optional(),
  allergens: z.string().optional(),
  recipe_fact: z.string().optional(),
  vimeo_id: z.string().optional(),
  survey_url: z
    .string()
    .optional()
    .refine(
      (v) => !v || v.trim() === "" || /^https?:\/\//i.test(v.trim()),
      "Enter a valid URL starting with http:// or https://",
    ),
  skill_id: z.string().nullable().optional(),
  tip_id: z.string().nullable().optional(),
  is_protected: z.boolean(),
});

export type RecipeUploadValues = z.infer<typeof recipeUploadSchema>;

export const skillUploadSchema = z.object({
  name: z.string().trim().min(1, "Skill name is required"),
  vimeo_id: z.string().optional(),
  description: z.string().optional(),
  image_key: z.string().nullable().optional(),
});

export type SkillUploadValues = z.infer<typeof skillUploadSchema>;

export const tipUploadSchema = z.object({
  name: z.string().trim().min(1, "Tip name is required"),
  vimeo_id: z.string().optional(),
  description: z.string().optional(),
  image_key: z.string().nullable().optional(),
});

export type TipUploadValues = z.infer<typeof tipUploadSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  remember_me: z.boolean(),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, "Reset token is required"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm_password: z.string().min(8, "Confirm your password"),
  })
  .refine((v) => v.password === v.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const profileDetailsSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required"),
  last_name: z.string().trim().min(1, "Last name is required"),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .refine((v) => isValidPhoneNumber(v), "Enter a valid phone number"),
  delivery_address: z.string().trim().min(1, "Delivery address is required"),
});

export type ProfileDetailsValues = z.infer<typeof profileDetailsSchema>;

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(8, "Current password is required"),
    new_password: z.string().min(8, "New password must be at least 8 characters"),
    confirm_password: z.string().min(8, "Confirm your new password"),
  })
  .refine((v) => v.new_password === v.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export const inviteLinkSchema = z.object({
  invite_link: z.string().trim().min(1, "Invitation link or token is required"),
});

export type InviteLinkValues = z.infer<typeof inviteLinkSchema>;

export const registerInviteSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm_password: z.string().min(8, "Confirm your password"),
  })
  .refine((v) => v.password === v.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type RegisterInviteValues = z.infer<typeof registerInviteSchema>;

export const programCreateSchema = z.object({
  name: z.string().trim().min(1, "Program name is required"),
  start_at: z.string().optional(),
  weeks: z
    .string()
    .trim()
    .min(1, "Number of weeks is required")
    .refine((v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 1 && n <= 104;
    }, "Enter a whole number between 1 and 104"),
});

export type ProgramCreateValues = z.infer<typeof programCreateSchema>;

export const clientInviteSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  program_id: z.string().min(1, "Program is required"),
  sponsor_client_id: z.string().nullable().optional(),
});

export type ClientInviteValues = z.infer<typeof clientInviteSchema>;

export const emailInviteSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address"),
    role_hint: z.enum(["USER", "CLIENT", "ADMIN"]),
    program_id: z.string().nullable().optional(),
    sponsor_client_id: z.string().nullable().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.role_hint === "USER" && !v.program_id) {
      ctx.addIssue({
        code: "custom",
        message: "Program is required for participant invites",
        path: ["program_id"],
      });
    }
  });

export type EmailInviteValues = z.infer<typeof emailInviteSchema>;

export const openInviteSchema = z
  .object({
    role_hint: z.enum(["USER", "CLIENT", "ADMIN"]),
    program_id: z.string().nullable().optional(),
    max_uses: z
      .string()
      .trim()
      .min(1, "Max uses is required")
      .refine((v) => {
        const n = Number(v);
        return Number.isInteger(n) && n >= 1;
      }, "Enter a whole number of at least 1"),
    expires_in_days: z
      .string()
      .trim()
      .optional()
      .refine(
        (v) => !v || v.trim() === "" || (Number.isInteger(Number(v)) && Number(v) >= 1),
        "Enter a whole number of at least 1",
      ),
    expires_at: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.role_hint === "USER" && !v.program_id) {
      ctx.addIssue({
        code: "custom",
        message: "Program is required for participant invites",
        path: ["program_id"],
      });
    }
  });

export type OpenInviteValues = z.infer<typeof openInviteSchema>;

/** Reuse for recipe edit dialogs (same fields as upload). */
export const recipeEditSchema = recipeUploadSchema;
export type RecipeEditValues = RecipeUploadValues;
