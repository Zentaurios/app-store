import { z } from 'zod';

// ===========================================
// ZOD VALIDATION SCHEMAS
// ===========================================

export const CreateAppSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title must be less than 100 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters').max(1000, 'Description must be less than 1000 characters'),
  short_description: z.string().max(200, 'Short description must be less than 200 characters').optional(),
  category_id: z.string().uuid('Invalid category ID'),
  subcategory_id: z.string().uuid('Invalid subcategory ID').optional(),
  app_type: z.enum(['web3-dapp', 'social-app', 'utility-app', 'game', 'defi', 'nft', 'dao']),
  supported_platforms: z.array(z.enum(['base-app', 'farcaster', 'telegram', 'pwa'])).min(1, 'At least one platform is required'),
  primary_platform: z.enum(['base-app', 'farcaster', 'telegram', 'pwa']),
  generation_prompt: z.string().min(10, 'Generation prompt must be at least 10 characters'),
  tags: z.array(z.string()).max(10, 'Maximum 10 tags allowed').optional(),
});

export const CreateTagSchema = z.object({
  name: z.string().min(1, 'Tag name is required').max(50, 'Tag name must be less than 50 characters'),
  description: z.string().max(200, 'Description must be less than 200 characters').optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Invalid color format').optional(),
});

export const TagSearchSchema = z.object({
  query: z.string().min(1, 'Search query is required'),
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).default(0),
  category_context: z.string().optional(),
});

// Type exports for convenience
export type CreateAppData = z.infer<typeof CreateAppSchema>;
export type CreateTagData = z.infer<typeof CreateTagSchema>;
export type TagSearchData = z.infer<typeof TagSearchSchema>;
