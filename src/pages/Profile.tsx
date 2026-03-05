import { useEffect, useState } from "react";
import { signInWithPassword, signOut, signUpWithPassword, getCurrentUser } from "@/lib/supabaseAuth";
import { getSession } from "@/lib/supabaseSession";

export default function Profile() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const session = getSession();

  async function refreshUser() {
    const u = await getCurrentUser();
    setUserId(u?.id ?? null);
    setUserEmail(u?.email ?? null);
  }

  useEffect(() => {
    void refreshUser();
  }, []);

  async function onSubmit() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "signup") {
        const r = await signUpWithPassword(email.trim(), password);
        if (!r.session?.access_token) {
          setNotice("注册请求已提交：请到邮箱完成确认后，再切换到登录。");
        } else {
          setNotice("注册成功，已自动登录。");
        }
      } else {
        await signInWithPassword(email.trim(), password);
        setNotice("登录成功。");
      }
      await refreshUser();
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失败");
    } finally {
      setBusy(false);
    }
  }

  async function onSignOut() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await signOut();
      setUserId(null);
      setUserEmail(null);
      setNotice("已退出登录。");
    } catch (e) {
      setError(e instanceof Error ? e.message : "退出失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="text-base font-semibold text-zinc-900">账号</div>
        <div className="mt-1 text-sm text-zinc-600">本页用于让 RLS 生效：登录后才能写入形象与试穿记录。</div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium text-zinc-900">{mode === "signin" ? "登录" : "注册"}</div>
            <button
              className="text-sm font-medium text-blue-700 transition hover:text-blue-800"
              onClick={() => setMode((m) => (m === "signin" ? "signup" : "signin"))}
              type="button"
            >
              切换到{mode === "signin" ? "注册" : "登录"}
            </button>
          </div>

          <div className="mt-4 space-y-3">
            <label className="block">
              <div className="text-xs font-medium text-zinc-700">邮箱</div>
              <input
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none transition focus:border-blue-400"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                type="email"
              />
            </label>
            <label className="block">
              <div className="text-xs font-medium text-zinc-700">密码</div>
              <input
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none transition focus:border-blue-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 6 位"
                type="password"
              />
            </label>
            {error ? <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div> : null}
            {notice ? <div className="rounded-xl bg-blue-50 px-3 py-2 text-sm text-blue-800">{notice}</div> : null}
            <button
              className="w-full rounded-xl bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
              onClick={() => void onSubmit()}
              disabled={busy || !email.trim() || password.length < 6}
              type="button"
            >
              {busy ? "处理中..." : mode === "signin" ? "登录" : "注册"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-medium text-zinc-900">当前会话</div>
          <div className="mt-3 space-y-2 text-sm text-zinc-700">
            <div className="flex items-center justify-between gap-3">
              <span className="text-zinc-500">状态</span>
              <span className="font-medium">{userId ? "已登录" : "未登录"}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-zinc-500">用户 ID</span>
              <span className="truncate font-mono text-xs">{userId ?? "-"}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-zinc-500">邮箱</span>
              <span className="truncate">{userEmail ?? "-"}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-zinc-500">Token</span>
              <span className="truncate font-mono text-xs">{session?.access_token ? "已保存" : "-"}</span>
            </div>
          </div>
          <button
            className="mt-4 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-sm transition hover:bg-zinc-50 disabled:opacity-60"
            onClick={() => void onSignOut()}
            disabled={busy || !userId}
            type="button"
          >
            退出登录
          </button>
        </div>
      </div>
    </div>
  );
}
