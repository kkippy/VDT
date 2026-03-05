import { getSupabaseConfig } from "@/lib/supabaseConfig";
import { setSession, type SupabaseSession } from "@/lib/supabaseSession";

type TokenResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: { id: string; email?: string };
};

type GoTrueError = {
  error?: string;
  error_description?: string;
  msg?: string;
  message?: string;
};

async function readGoTrueError(res: Response) {
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return (await res.json()) as GoTrueError;
    } catch {
      return null;
    }
  }
  try {
    const txt = await res.text();
    return { message: txt } as GoTrueError;
  } catch {
    return null;
  }
}

function formatGoTrueError(e: GoTrueError | null, fallback: string) {
  if (!e) return fallback;
  return e.error_description || e.message || e.msg || e.error || fallback;
}

export async function signUpWithPassword(email: string, password: string) {
  const { url, anonKey } = getSupabaseConfig();
  const res = await fetch(`${url}/auth/v1/signup`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const err = await readGoTrueError(res);
    throw new Error(formatGoTrueError(err, "注册失败"));
  }

  const json = (await res.json()) as { user?: { id: string; email?: string }; session?: SupabaseSession | null };
  if (json.session?.access_token) setSession(json.session);
  return json;
}

export async function signInWithPassword(email: string, password: string) {
  const { url, anonKey } = getSupabaseConfig();
  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const err = await readGoTrueError(res);
    throw new Error(formatGoTrueError(err, "登录失败"));
  }

  const json = (await res.json()) as TokenResponse;
  setSession({
    access_token: json.access_token,
    refresh_token: json.refresh_token,
    token_type: json.token_type,
    expires_in: json.expires_in,
    user: json.user,
  });

  return json;
}

export async function signOut() {
  const { url, anonKey } = getSupabaseConfig();
  const session = localStorage.getItem("vdt.supabase.session.v1");
  const accessToken = session ? (JSON.parse(session) as SupabaseSession).access_token : null;
  if (accessToken) {
    await fetch(`${url}/auth/v1/logout`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
  }
  setSession(null);
}

export async function getCurrentUser() {
  const { url, anonKey } = getSupabaseConfig();
  const session = localStorage.getItem("vdt.supabase.session.v1");
  const accessToken = session ? (JSON.parse(session) as SupabaseSession).access_token : null;
  if (!accessToken) return null;

  const res = await fetch(`${url}/auth/v1/user`, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) return null;
  const json = (await res.json()) as { id: string; email?: string };
  return json;
}
