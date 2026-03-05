import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getCurrentUser } from "@/lib/supabaseAuth";
import { getSession } from "@/lib/supabaseSession";
import { randomId } from "@/lib/utils";
import {
  getPublicStorageUrl,
  supabaseRest,
  type AvatarRow,
  type TryOnHistoryRow,
  uploadToBucket,
} from "@/lib/supabaseRest";

export default function TryOn() {
  const [avatars, setAvatars] = useState<AvatarRow[]>([]);
  const [history, setHistory] = useState<TryOnHistoryRow[]>([]);
  const [avatarId, setAvatarId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [itemType, setItemType] = useState("clothing");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const session = getSession();
  const canWrite = useMemo(() => !!session?.access_token, [session?.access_token]);

  const refresh = useCallback(async () => {
    const u = await getCurrentUser();
    setUserId(u?.id ?? null);
    if (!u?.id) {
      setAvatars([]);
      setHistory([]);
      setAvatarId("");
      return;
    }

    const avatarRows = await supabaseRest<AvatarRow[]>(`/rest/v1/avatars?select=*&order=is_default.desc,created_at.desc`);
    setAvatars(avatarRows);
    setAvatarId((current) => current || avatarRows[0]?.id || "");

    const his = await supabaseRest<TryOnHistoryRow[]>(
      `/rest/v1/try_on_history?select=*&order=created_at.desc&limit=30`,
    );
    setHistory(his);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!session?.access_token) return;
    const t = window.setInterval(() => {
      void refresh();
    }, 2500);
    return () => window.clearInterval(t);
  }, [refresh, session?.access_token]);

  async function onUpload() {
    setBusy(true);
    setError(null);
    try {
      const u = await getCurrentUser();
      if (!u?.id) throw new Error("请先登录");
      if (!avatarId) throw new Error("请先选择形象");
      if (!file) throw new Error("请先选择图片");

      const extRaw = file.name.split(".").pop() ?? "";
      const ext = extRaw.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10);
      const suffix = ext ? `.${ext}` : "";
      const objectPath = `${u.id}/${Date.now()}_${randomId()}${suffix}`;
      await uploadToBucket("tryon-items", objectPath, file);
      const publicUrl = getPublicStorageUrl("tryon-items", objectPath);

      const row = {
        user_id: u.id,
        avatar_id: avatarId,
        item_type: itemType,
        item_image_url: publicUrl,
        status: "pending",
        result_data: { status: "pending" },
      };

      await supabaseRest<TryOnHistoryRow[]>(`/rest/v1/try_on_history`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify(row),
      });

      setFile(null);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失败");
    } finally {
      setBusy(false);
    }
  }

  async function onRetry(id: string) {
    setBusy(true);
    setError(null);
    try {
      await supabaseRest(`/rest/v1/try_on_history?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          status: "pending",
          started_at: null,
          finished_at: null,
          error_message: null,
          result_image_url: null,
          result_data: { status: "pending" },
        }),
      });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "重试失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-base font-semibold text-zinc-900">试穿体验</div>
            <div className="mt-1 text-sm text-zinc-600">任务化：创建试穿任务，等待 Worker 异步处理并回写结果。</div>
          </div>
          {!session?.access_token ? (
            <Link
              to="/profile"
              className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              去登录
            </Link>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-medium text-zinc-900">上传</div>
          <div className="mt-4 space-y-3">
            <label className="block">
              <div className="text-xs font-medium text-zinc-700">选择形象</div>
              <select
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-400"
                value={avatarId}
                onChange={(e) => setAvatarId(e.target.value)}
                disabled={!canWrite}
              >
                <option value="">请选择</option>
                {avatars.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <div className="text-xs font-medium text-zinc-700">物品类型</div>
              <select
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-400"
                value={itemType}
                onChange={(e) => setItemType(e.target.value)}
                disabled={!canWrite}
              >
                <option value="clothing">服装</option>
                <option value="accessory">配饰</option>
                <option value="prop">道具</option>
              </select>
            </label>

            <label className="block">
              <div className="text-xs font-medium text-zinc-700">选择图片</div>
              <input
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm"
                type="file"
                accept="image/*"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                disabled={!canWrite}
              />
            </label>

            {error ? <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div> : null}

            <button
              className="w-full rounded-xl bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
              disabled={busy || !canWrite}
              onClick={() => void onUpload()}
              type="button"
            >
              {busy ? "处理中..." : "上传并生成记录"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium text-zinc-900">最近记录</div>
            <button
              className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50 disabled:opacity-60"
              disabled={busy}
              onClick={() => void refresh()}
              type="button"
            >
              刷新
            </button>
          </div>

          {!session?.access_token ? (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-6 text-sm text-zinc-600">登录后可查看</div>
          ) : history.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-6 text-sm text-zinc-600">暂无记录</div>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {history.map((h) => (
                <div key={h.id} className="rounded-2xl border border-zinc-200 bg-white p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-zinc-500">{new Date(h.created_at).toLocaleString()}</div>
                      <div className="mt-1 text-sm font-semibold text-zinc-900">{h.item_type}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={h.status} />
                      {h.status === "failed" || h.status === "pending" ? (
                        <button
                          className="rounded-xl border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50 disabled:opacity-60"
                          disabled={busy}
                          onClick={() => void onRetry(h.id)}
                          type="button"
                        >
                          重试
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {h.error_message ? (
                    <div className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{h.error_message}</div>
                  ) : null}

                  <div className="mt-2 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
                    <img
                      src={h.result_image_url || h.item_image_url}
                      alt="result"
                      className="h-40 w-full object-cover"
                    />
                  </div>

                  <div className="mt-2 text-xs text-zinc-500">
                    {h.started_at ? `开始: ${new Date(h.started_at).toLocaleTimeString()}` : ""}
                    {h.finished_at ? ` 结束: ${new Date(h.finished_at).toLocaleTimeString()}` : ""}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-3 text-xs text-zinc-500">{userId ? `user_id: ${userId}` : ""}</div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge(props: { status: "pending" | "running" | "done" | "failed" }) {
  const cfg =
    props.status === "done"
      ? { label: "完成", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" }
      : props.status === "running"
        ? { label: "生成中", cls: "bg-blue-50 text-blue-700 border-blue-200" }
        : props.status === "failed"
          ? { label: "失败", cls: "bg-red-50 text-red-700 border-red-200" }
          : { label: "排队中", cls: "bg-zinc-50 text-zinc-700 border-zinc-200" };

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}
