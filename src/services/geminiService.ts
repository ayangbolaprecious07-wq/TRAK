import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import type { GeminiRequestPayload, GeminiResponsePayload } from '@/types/app';

export async function invokeGeminiAssistant(
  payload: GeminiRequestPayload
): Promise<GeminiResponsePayload> {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Configure Supabase and deploy the gemini-assistant Edge Function to use AI features.'
    );
  }

  if (!navigator.onLine) {
    throw new Error(
      'You are offline. Gemini AI assistance requires an internet connection, though your saved drafts remain editable.'
    );
  }

  const supabase = getSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();

  if (!sessionData.session?.access_token) {
    throw new Error('Your session has expired. Please sign in again.');
  }

  const { data, error } = await supabase.functions.invoke<GeminiResponsePayload>(
    'gemini-assistant',
    {
      body: payload,
      headers: {
        Authorization: `Bearer ${sessionData.session.access_token}`,
      },
    }
  );

  if (error) {
    throw new Error(
      error.message || 'Unable to reach Gemini AI assistant. Please try again.'
    );
  }

  if (!data || !data.content) {
    throw new Error('Gemini returned an empty response. Please retry.');
  }

  return data;
}