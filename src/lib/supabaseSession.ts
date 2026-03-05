const STORAGE_KEY = "vdt.supabase.session.v1";

export type SupabaseSession = {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
  expires_in?: number;
  expires_at?: number;
  user?: { id: string; email?: string };
};

export function getSession(): SupabaseSession | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SupabaseSession;
  } catch {
    return null;
  }
}

export function setSession(session: SupabaseSession | null) {
  if (!session) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function getAccessToken() {
  return getSession()?.access_token ?? null;
}

