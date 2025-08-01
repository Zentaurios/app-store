'use server';

import { createClient } from '@/utils/supabase/server';
import { App } from '@/types';

export async function getUserApps(userId: string): Promise<App[]> {
  const supabase = await createClient();
  
  const { data: apps, error } = await supabase
    .from('apps')
    .select(`
      id,
      creator_id,
      status,
      demo_url,
      category_id,
      subcategory_id,
      v0_chat_id,
      generation_prompt,
      created_at,
      updated_at,
      categories (
        id,
        name,
        icon
      ),
      subcategories (
        id,
        name
      )
    `)
    .eq('creator_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching user apps:', error);
    throw new Error('Failed to fetch apps');
  }

  return apps || [];
}

export async function refreshAppStatus(appId: string): Promise<App | null> {
  const supabase = await createClient();
  
  const { data: app, error } = await supabase
    .from('apps')
    .select(`
      id,
      creator_id,
      status,
      demo_url,
      category_id,
      subcategory_id,
      v0_chat_id,
      generation_prompt,
      created_at,
      updated_at,
      categories (
        id,
        name,
        icon
      ),
      subcategories (
        id,
        name
      )
    `)
    .eq('id', appId)
    .single();

  if (error) {
    console.error('Error refreshing app status:', error);
    return null;
  }

  return app;
}

export async function getAppById(appId: string, userId: string): Promise<App | null> {
  const supabase = await createClient();
  
  const { data: app, error } = await supabase
    .from('apps')
    .select(`
      id,
      creator_id,
      status,
      demo_url,
      category_id,
      subcategory_id,
      v0_chat_id,
      generation_prompt,
      created_at,
      updated_at,
      categories (
        id,
        name,
        icon
      ),
      subcategories (
        id,
        name
      )
    `)
    .eq('id', appId)
    .eq('creator_id', userId)
    .single();

  if (error) {
    console.error('Error fetching app by ID:', error);
    return null;
  }

  return app;
}
