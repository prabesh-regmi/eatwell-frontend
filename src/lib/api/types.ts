export type Role = "ADMIN" | "USER" | "CLIENT";

export type GuideProgress = {
  status: "completed" | "skipped";
  version: number;
  updated_at?: string | null;
};

export type User = {
  id: string;
  email: string;
  role: Role;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  delivery_address: string | null;
  photo_url: string | null;
  profile_completed: boolean;
  sponsor_client_id: string | null;
  /** Auth method: password, future google/apple/… */
  provider?: string;
  /** How the account was created: INVITE | ADMIN | MIGRATED */
  creation_source?: string;
  permissions: string[];
  times_visited: number;
  /** Named product tours keyed by guide_key (e.g. sidebar_nav, upload_tabs). */
  guides?: Record<string, GuideProgress>;
};

/** Admin list/search user with enrollment + sponsor display fields. */
export type AdminUser = User & {
  program_id: string | null;
  program_name: string | null;
  sponsor_client_name: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
};

export type InvitationKind = "email" | "open";

export type InvitationCreateRequest = {
  email?: string | null;
  kind?: InvitationKind;
  max_uses?: number;
  role_hint?: Role;
  program_id?: string | null;
  sponsor_client_id?: string | null;
  expires_at?: string | null;
  expires_in_days?: number | null;
};

export type InvitationPublic = {
  email: string | null;
  kind: string;
  max_uses: number;
  use_count: number;
  role_hint: Role;
  program_id: string | null;
  sponsor_client_id: string | null;
  expires_at: string;
  accepted: boolean;
};

export type InvitationCreateResponse = {
  id: string;
  email: string | null;
  kind: string;
  max_uses: number;
  use_count: number;
  role_hint: Role;
  expires_at: string;
  invite_url: string;
  redeem_token?: string | null;
  token: string | null;
};

export type InvitationAdminItem = {
  id: string;
  email: string | null;
  kind: string;
  role_hint: Role;
  program_id: string | null;
  max_uses: number;
  use_count: number;
  expires_at: string;
  created_at: string;
  invite_url: string | null;
  accepted_at: string | null;
};

export type InvitationListResponse = {
  items: InvitationAdminItem[];
};

export type MessageResponse = {
  message: string;
};

export type RecipeAsset = {
  id: string;
  storage_key: string;
  kind: "COVER" | "INSTRUCTION" | "NUTRITION" | string;
  sort_order: number;
  content_type: string | null;
  url?: string | null;
};

export type Recipe = {
  id: string;
  name: string;
  description: string | null;
  ingredients: string | null;
  allergens: string | null;
  recipe_fact: string | null;
  vimeo_id: string | null;
  survey_url: string | null;
  skill_id: string | null;
  tip_id: string | null;
  avg_rating: number;
  num_ratings: number;
  num_favorites: number;
  is_protected: boolean;
  deleted_at: string | null;
  deleted_by_user_id?: string | null;
  deleted_by_name?: string | null;
  created_at: string;
  updated_at: string;
  created_by_user_id?: string | null;
  updated_by_user_id?: string | null;
  created_by_name?: string | null;
  updated_by_name?: string | null;
  week?: number | null;
  program_id?: string | null;
  assets?: RecipeAsset[];
};

export type RecipeAssetInput = {
  storage_key: string;
  kind: "COVER" | "INSTRUCTION" | "NUTRITION" | string;
  sort_order?: number;
  content_type?: string | null;
};

export type RecipeCreate = {
  name: string;
  description?: string | null;
  ingredients?: string | null;
  allergens?: string | null;
  recipe_fact?: string | null;
  vimeo_id?: string | null;
  survey_url?: string | null;
  skill_id?: string | null;
  tip_id?: string | null;
  is_protected?: boolean;
  assets?: RecipeAssetInput[] | null;
};

export type RecipeUpdate = Partial<RecipeCreate>;

export type Program = {
  id: string;
  name: string;
  number_of_weeks: number;
  start_at: string | null;
  end_at: string | null;
  created_at: string;
  updated_at?: string | null;
  created_by_user_id?: string | null;
  updated_by_user_id?: string | null;
  created_by_name?: string | null;
  updated_by_name?: string | null;
  recipe_count?: number;
  client_count?: number;
};

export type ProgramRecipe = {
  id: string;
  program_id: string;
  recipe_id: string;
  week: number;
};

export type ProgramClient = {
  id: string;
  program_id: string;
  client_user_id: string;
};

export type ProgramDetail = Program & {
  recipes: ProgramRecipe[];
  clients: ProgramClient[];
};

export type Skill = {
  id: string;
  name: string;
  vimeo_id: string | null;
  description: string | null;
  image_key: string | null;
  deleted_at?: string | null;
  deleted_by_user_id?: string | null;
  deleted_by_name?: string | null;
  created_at: string;
  updated_at?: string | null;
  created_by_user_id?: string | null;
  updated_by_user_id?: string | null;
  created_by_name?: string | null;
  updated_by_name?: string | null;
};

export type Tip = {
  id: string;
  name: string;
  vimeo_id: string | null;
  description: string | null;
  image_key: string | null;
  deleted_at?: string | null;
  deleted_by_user_id?: string | null;
  deleted_by_name?: string | null;
  created_at: string;
  updated_at?: string | null;
  created_by_user_id?: string | null;
  updated_by_user_id?: string | null;
  created_by_name?: string | null;
  updated_by_name?: string | null;
};

export type TrashItemType = "recipe" | "skill" | "tip";

export type TrashItem = {
  type: TrashItemType;
  id: string;
  name: string;
  thumb_key: string | null;
  deleted_at: string;
  deleted_by_user_id: string | null;
  deleted_by_name: string | null;
  is_protected: boolean;
  purge_after: string;
};

export type TrashDeleter = {
  id: string;
  name: string;
  email: string;
};

export type TrashListResponse = {
  items: TrashItem[];
  deleters: TrashDeleter[];
};

export type TrashDetail = TrashItem & {
  description?: string | null;
  vimeo_id?: string | null;
  ingredients?: string | null;
  allergens?: string | null;
  recipe_fact?: string | null;
  survey_url?: string | null;
  image_key?: string | null;
  avg_rating?: number | null;
  num_ratings?: number | null;
  num_favorites?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  created_by_name?: string | null;
  updated_by_name?: string | null;
  assets?: RecipeAsset[] | null;
};

export type TargetType = "recipe" | "skill" | "tip";

export type Favorite = {
  id: string;
  user_id: string;
  target_type: TargetType | string;
  target_id: string;
  created_at: string;
};

export type FavoriteToggleResponse = {
  favorited: boolean;
  favorite: Favorite | null;
};

export type Rating = {
  id: string;
  user_id: string;
  recipe_id: string;
  stars: number;
  created_at: string;
  updated_at: string;
};

export type Note = {
  id: string;
  user_id: string;
  recipe_id: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type AdminUserSearchResult = {
  items: AdminUser[];
  total: number;
};

export type AdminUserUpdate = {
  role?: Role | null;
  sponsor_client_id?: string | null;
  program_id?: string | null;
};
