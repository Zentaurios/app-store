import { z } from 'zod';
import type { AppType, PlatformType, AppStatus, PopularityTier } from '@/types/database';

// ===========================================
// DATABASE ENUM SCHEMAS
// ===========================================

export const AppTypeSchema = z.enum([
  'web3-dapp', 
  'social-app', 
  'utility-app', 
  'game', 
  'defi', 
  'nft', 
  'dao'
]);

export const PlatformTypeSchema = z.enum([
  'base-app', 
  'farcaster', 
  'telegram', 
  'pwa'
]);

export const AppStatusSchema = z.enum([
  'draft', 
  'pending_review', 
  'approved', 
  'rejected', 
  'published', 
  'generating', 
  'completed', 
  'failed'
]);

export const PopularityTierSchema = z.enum([
  'new', 
  'emerging', 
  'popular', 
  'very_popular'
]);

// ===========================================
// BASIC FIELD VALIDATION
// ===========================================

export const UUIDSchema = z.string().uuid('Invalid UUID format');

export const SlugSchema = z.string()
  .min(1, 'Slug is required')
  .max(100, 'Slug must be less than 100 characters')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must contain only lowercase letters, numbers, and hyphens');

export const ColorSchema = z.string()
  .regex(/^#[0-9A-F]{6}$/i, 'Color must be a valid hex color (e.g., #FF0000)')
  .default('#6B7280');

export const UrlSchema = z.string().url('Invalid URL format').optional();

export const EmailSchema = z.string().email('Invalid email format').optional();

// ===========================================
// CATEGORY VALIDATION SCHEMAS
// ===========================================

export const CategoryInsertSchema = z.object({
  name: z.string()
    .min(1, 'Category name is required')
    .max(50, 'Category name must be less than 50 characters')
    .trim(),
  slug: SlugSchema,
  description: z.string()
    .max(200, 'Description must be less than 200 characters')
    .trim()
    .optional(),
  icon: z.string()
    .min(1, 'Icon is required')
    .max(10, 'Icon must be less than 10 characters'),
  color: ColorSchema,
  sort_order: z.number().int().min(0).default(0),
  active: z.boolean().default(true)
});

export const CategoryUpdateSchema = CategoryInsertSchema.partial().extend({
  id: UUIDSchema
});

export const CategorySchema = CategoryInsertSchema.extend({
  id: UUIDSchema,
  app_count: z.number().int().min(0).default(0),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});

// ===========================================
// SUBCATEGORY VALIDATION SCHEMAS
// ===========================================

export const SubcategoryInsertSchema = z.object({
  category_id: UUIDSchema,
  name: z.string()
    .min(1, 'Subcategory name is required')
    .max(50, 'Subcategory name must be less than 50 characters')
    .trim(),
  slug: SlugSchema,
  description: z.string()
    .max(200, 'Description must be less than 200 characters')
    .trim()
    .optional(),
  sort_order: z.number().int().min(0).default(0),
  active: z.boolean().default(true)
});

export const SubcategoryUpdateSchema = SubcategoryInsertSchema.partial().extend({
  id: UUIDSchema
});

export const SubcategorySchema = SubcategoryInsertSchema.extend({
  id: UUIDSchema,
  app_count: z.number().int().min(0).default(0),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});

// ===========================================
// TAG VALIDATION SCHEMAS
// ===========================================

export const TagInsertSchema = z.object({
  name: z.string()
    .min(1, 'Tag name is required')
    .max(50, 'Tag name must be less than 50 characters')
    .trim()
    .transform(name => name.toLowerCase()),
  slug: SlugSchema.optional(), // Auto-generated if not provided
  description: z.string()
    .max(200, 'Description must be less than 200 characters')
    .trim()
    .optional(),
  color: ColorSchema,
  is_verified: z.boolean().default(false),
  created_by: UUIDSchema.optional()
});

export const TagUpdateSchema = TagInsertSchema.partial().extend({
  id: UUIDSchema,
  usage_count: z.number().int().min(0).optional(),
  popularity_tier: PopularityTierSchema.optional(),
  last_used_at: z.string().datetime().optional()
});

export const TagSchema = TagInsertSchema.extend({
  id: UUIDSchema,
  slug: SlugSchema,
  usage_count: z.number().int().min(0).default(0),
  popularity_tier: PopularityTierSchema.default('new'),
  last_used_at: z.string().datetime().nullable(),
  search_vector: z.unknown().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});

// ===========================================
// APP VALIDATION SCHEMAS
// ===========================================

export const AppInsertSchema = z.object({
  title: z.string()
    .min(1, 'App title is required')
    .max(100, 'Title must be less than 100 characters')
    .trim(),
  description: z.string()
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description must be less than 2000 characters')
    .trim(),
  short_description: z.string()
    .max(200, 'Short description must be less than 200 characters')
    .trim()
    .optional(),
  creator_id: UUIDSchema,
  category_id: UUIDSchema,
  subcategory_id: UUIDSchema.optional(),
  app_type: AppTypeSchema,
  supported_platforms: z.array(PlatformTypeSchema)
    .min(1, 'At least one platform is required')
    .max(4, 'Maximum 4 platforms allowed'),
  primary_platform: PlatformTypeSchema,
  generation_prompt: z.string()
    .min(10, 'Generation prompt must be at least 10 characters')
    .max(2000, 'Generation prompt must be less than 2000 characters')
    .trim()
    .optional(),
  v0_chat_id: z.string().optional(),
  status: AppStatusSchema.default('draft'),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  app_code: z.string().optional(),
  app_bundle_hash: z.string().optional(),
  preview_images: z.array(z.string().url()).max(10, 'Maximum 10 preview images').optional(),
  demo_url: UrlSchema,
  nft_contract_address: z.string()
    .regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address')
    .optional(),
  nft_token_id: z.number().int().min(0).optional(),
  price_eth: z.number().min(0).max(1000000).optional(),
  price_usd: z.number().min(0).max(1000000).optional(),
  download_count: z.number().int().min(0).default(0),
  view_count: z.number().int().min(0).default(0),
  rating_avg: z.number().min(0).max(5).optional(),
  rating_count: z.number().int().min(0).default(0),
  trending_score: z.number().min(0).default(0),
  version: z.string()
    .regex(/^\d+\.\d+\.\d+$/, 'Version must follow semantic versioning (e.g., 1.0.0)')
    .default('1.0.0')
}).refine(
  (data) => data.supported_platforms.includes(data.primary_platform),
  {
    message: 'Primary platform must be included in supported platforms',
    path: ['primary_platform']
  }
);

export const AppUpdateSchema = AppInsertSchema.partial().extend({
  id: UUIDSchema
});

export const AppSchema = AppInsertSchema.extend({
  id: UUIDSchema,
  published_at: z.string().datetime().nullable(),
  search_vector: z.unknown().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});

// ===========================================
// APP-TAG RELATIONSHIP SCHEMAS
// ===========================================

export const AppTagInsertSchema = z.object({
  app_id: UUIDSchema,
  tag_id: UUIDSchema,
  created_by: UUIDSchema.optional()
});

export const AppTagSchema = AppTagInsertSchema.extend({
  id: UUIDSchema,
  created_at: z.string().datetime()
});

// ===========================================
// SEARCH & QUERY SCHEMAS
// ===========================================

export const TagSearchSchema = z.object({
  query: z.string()
    .min(1, 'Search query is required')
    .max(100, 'Search query must be less than 100 characters')
    .trim(),
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).default(0),
  category_context: z.string().optional()
});

export const AppSearchSchema = z.object({
  query: z.string()
    .max(100, 'Search query must be less than 100 characters')
    .trim()
    .optional(),
  category_id: UUIDSchema.optional(),
  subcategory_id: UUIDSchema.optional(),
  tag_ids: z.array(UUIDSchema).max(10).optional(),
  platforms: z.array(PlatformTypeSchema).optional(),
  app_types: z.array(AppTypeSchema).optional(),
  status: z.array(AppStatusSchema).optional(),
  featured: z.boolean().optional(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
  sort_by: z.enum(['created_at', 'updated_at', 'trending_score', 'rating_avg', 'download_count']).default('created_at'),
  sort_order: z.enum(['asc', 'desc']).default('desc')
});

// ===========================================
// FORM VALIDATION SCHEMAS
// ===========================================

export const CreateAppFormSchema = z.object({
  title: z.string()
    .min(1, 'App title is required')
    .max(100, 'Title must be less than 100 characters')
    .trim(),
  description: z.string()
    .min(10, 'Description must be at least 10 characters')
    .max(1000, 'Description must be less than 1000 characters')
    .trim(),
  short_description: z.string()
    .max(200, 'Short description must be less than 200 characters')
    .trim()
    .optional(),
  category_id: UUIDSchema,
  subcategory_id: UUIDSchema.optional(),
  app_type: AppTypeSchema,
  supported_platforms: z.array(PlatformTypeSchema)
    .min(1, 'At least one platform is required')
    .max(4, 'Maximum 4 platforms allowed'),
  primary_platform: PlatformTypeSchema,
  generation_prompt: z.string()
    .min(10, 'Please describe what you want to build (at least 10 characters)')
    .max(1000, 'Description is too long (maximum 1000 characters)')
    .trim(),
  tags: z.array(UUIDSchema)
    .max(10, 'Maximum 10 tags allowed')
    .optional(),
  price_usd: z.number()
    .min(0, 'Price cannot be negative')
    .max(999999, 'Price is too high')
    .optional()
}).refine(
  (data) => data.supported_platforms.includes(data.primary_platform),
  {
    message: 'Primary platform must be included in supported platforms',
    path: ['primary_platform']
  }
);

export const CreateTagFormSchema = z.object({
  name: z.string()
    .min(1, 'Tag name is required')
    .max(50, 'Tag name must be less than 50 characters')
    .trim()
    .transform(name => name.toLowerCase()),
  description: z.string()
    .max(200, 'Description must be less than 200 characters')
    .trim()
    .optional(),
  color: ColorSchema
});

export const UpdateAppFormSchema = CreateAppFormSchema.partial().extend({
  id: UUIDSchema
});

// ===========================================
// GENERATION & DEPLOYMENT SCHEMAS
// ===========================================

export const GenerationRequestSchema = z.object({
  prompt: z.string()
    .min(10, 'Prompt must be at least 10 characters')
    .max(2000, 'Prompt must be less than 2000 characters')
    .trim(),
  appType: AppTypeSchema,
  selectedPlatforms: z.array(PlatformTypeSchema).min(1),
  categoryId: UUIDSchema,
  subcategoryId: UUIDSchema.optional(),
  tags: z.array(UUIDSchema).max(10).optional()
});

export const DeploymentConfigSchema = z.object({
  provider: z.enum(['github', 'vercel', 'walrus', 'ipfs', 'arweave']),
  settings: z.object({
    repositoryName: z.string()
      .min(1)
      .max(100)
      .regex(/^[a-zA-Z0-9._-]+$/, 'Invalid repository name')
      .optional(),
    customDomain: z.string()
      .regex(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Invalid domain format')
      .optional(),
    environmentVariables: z.record(z.string(), z.string()).optional(),
    buildSettings: z.record(z.string(), z.unknown()).optional()
  })
});

// ===========================================
// API RESPONSE SCHEMAS
// ===========================================

export const ApiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema.optional(),
    error: z.string().optional(),
    message: z.string().optional()
  });

export const PaginatedResponseSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    total: z.number().int().min(0),
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    totalPages: z.number().int().min(0)
  });

// ===========================================
// VALIDATION HELPER FUNCTIONS
// ===========================================

export function validateAppData(data: unknown) {
  return CreateAppFormSchema.safeParse(data);
}

export function validateTagData(data: unknown) {
  return CreateTagFormSchema.safeParse(data);
}

export function validateSearchParams(data: unknown) {
  return AppSearchSchema.safeParse(data);
}

export function validateUUID(value: string) {
  return UUIDSchema.safeParse(value);
}

export function validateSlug(value: string) {
  return SlugSchema.safeParse(value);
}

export function validatePlatforms(platforms: unknown) {
  return z.array(PlatformTypeSchema).min(1).safeParse(platforms);
}

export function validateAppType(appType: unknown) {
  return AppTypeSchema.safeParse(appType);
}

// ===========================================
// TYPE EXPORTS
// ===========================================

export type CreateAppFormData = z.infer<typeof CreateAppFormSchema>;
export type CreateTagFormData = z.infer<typeof CreateTagFormSchema>;
export type UpdateAppFormData = z.infer<typeof UpdateAppFormSchema>;
export type GenerationRequestData = z.infer<typeof GenerationRequestSchema>;
export type DeploymentConfigData = z.infer<typeof DeploymentConfigSchema>;
export type TagSearchData = z.infer<typeof TagSearchSchema>;
export type AppSearchData = z.infer<typeof AppSearchSchema>;

// ===========================================
// CUSTOM VALIDATION RULES
// ===========================================

// Custom validation for platform compatibility
export const validatePlatformCompatibility = (platforms: PlatformType[], appType: AppType) => {
  const incompatibleCombinations: Record<AppType, PlatformType[]> = {
    'defi': ['farcaster'], // DeFi apps may not work well in Farcaster frames
    'dao': ['farcaster', 'telegram'], // DAO tools need full web interface
    'nft': ['telegram'], // NFT apps work better on web platforms
    'web3-dapp': [], // Web3 dapps are compatible with all platforms
    'social-app': [], // Social apps work on all platforms
    'utility-app': [], // Utility apps work on all platforms
    'game': [] // Games work on all platforms
  };

  const incompatible = incompatibleCombinations[appType] || [];
  const hasIncompatible = platforms.some(platform => incompatible.includes(platform));

  return !hasIncompatible;
};

// Custom validation for required fields based on app type
export const getRequiredFieldsByAppType = (appType: AppType) => {
  const baseFields = ['title', 'description', 'category_id', 'app_type', 'supported_platforms', 'primary_platform'];
  
  const typeSpecificFields: Record<AppType, string[]> = {
    'web3-dapp': ['generation_prompt'],
    'defi': ['generation_prompt'],
    'dao': ['generation_prompt'],
    'nft': ['generation_prompt'],
    'social-app': ['generation_prompt'],
    'utility-app': ['generation_prompt'],
    'game': ['generation_prompt']
  };

  return [...baseFields, ...(typeSpecificFields[appType] || [])];
};

// Export all schemas for use in components and server actions
export {
  AppTypeSchema,
  PlatformTypeSchema,
  AppStatusSchema,
  PopularityTierSchema,
  CategorySchema,
  SubcategorySchema,
  TagSchema,
  AppSchema,
  AppTagSchema
};
