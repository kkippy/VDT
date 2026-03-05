export function getSupabaseConfig() {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (!url) throw new Error("缺少环境变量 VITE_SUPABASE_URL");
  if (!anonKey) throw new Error("缺少环境变量 VITE_SUPABASE_ANON_KEY");

  return { url, anonKey };
}

