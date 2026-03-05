import { getSupabaseConfig } from "@/lib/supabaseConfig";
import { getAccessToken } from "@/lib/supabaseSession";

export async function supabaseRest<T>(path: string, init?: RequestInit) {
  const { url, anonKey } = getSupabaseConfig();
  const token = getAccessToken();

  const res = await fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: anonKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(formatErrorMessage(txt) || `请求失败: ${path}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) return (await res.json()) as T;
  return (await res.text()) as T;
}

function formatErrorMessage(raw: string) {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const json = JSON.parse(trimmed) as {
        message?: string;
        error_description?: string;
        error?: string;
        details?: string;
        hint?: string;
      };
      return json.message || json.error_description || json.details || json.hint || json.error || trimmed;
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

export type AvatarRow = {
  id: string;
  user_id: string;
  name: string;
  base_model: string;
  parameters: Record<string, unknown>;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type TryOnHistoryRow = {
  id: string;
  user_id: string;
  avatar_id: string;
  item_type: string;
  item_image_url: string;
  status: "pending" | "running" | "done" | "failed";
  result_image_url: string | null;
  error_message: string | null;
  started_at: string | null;
  finished_at: string | null;
  result_data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

function encodeStoragePath(path: string) {
  return path
    .split("/")
    .map((p) => encodeURIComponent(p))
    .join("/");
}

export function getPublicStorageUrl(bucket: string, objectPath: string) {
  const { url } = getSupabaseConfig();
  return `${url}/storage/v1/object/public/${encodeURIComponent(bucket)}/${encodeStoragePath(objectPath)}`;
}

export async function uploadToBucket(bucket: string, objectPath: string, file: File) {
  const { url, anonKey } = getSupabaseConfig();
  const token = getAccessToken();
  if (!token) throw new Error("请先登录");

  const res = await fetch(`${url}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeStoragePath(objectPath)}`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
      "Content-Type": file.type || "application/octet-stream",
      "x-upsert": "true",
    },
    body: file,
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(formatErrorMessage(txt) || "上传失败");
  }

  return await res.json();
}
