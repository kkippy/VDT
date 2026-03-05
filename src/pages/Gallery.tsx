import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCurrentUser } from "@/lib/supabaseAuth";
import { getSession } from "@/lib/supabaseSession";
import { supabaseRest, type TryOnHistoryRow } from "@/lib/supabaseRest";

export default function Gallery() {
  const [rows, setRows] = useState<TryOnHistoryRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const session = getSession();

  async function refresh() {
    setBusy(true);
    setError(null);
    try {
      const u = await getCurrentUser();
      setUserId(u?.id ?? null);
      if (!u?.id) {
        setRows([]);
        return;
      }
      const data = await supabaseRest<TryOnHistoryRow[]>(`/rest/v1/try_on_history?select=*&order=created_at.desc&limit=50`);
      setRows(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-base font-semibold text-zinc-900">试穿历史</div>
            <div className="mt-1 text-sm text-zinc-600">按账号隔离（RLS），展示最近 50 条。</div>
          </div>
          <button
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-sm transition hover:bg-zinc-50 disabled:opacity-60"
            onClick={() => void refresh()}
            disabled={busy}
            type="button"
          >
            {busy ? "刷新中..." : "刷新"}
          </button>
        </div>

        {!session?.access_token ? (
          <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-6 text-sm text-zinc-600">
            需要先 <Link to="/profile" className="font-medium text-blue-700 hover:text-blue-800">登录</Link>
          </div>
        ) : null}
        {error ? <div className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div> : null}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600">暂无记录</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-3">
          {rows.map((r) => (
            <div key={r.id} className="rounded-2xl border border-zinc-200 bg-white p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-zinc-500">{new Date(r.created_at).toLocaleString()}</div>
                  <div className="mt-1 text-sm font-semibold text-zinc-900">{r.item_type}</div>
                </div>
                <StatusBadge status={r.status} />
              </div>
              {r.error_message ? (
                <div className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{r.error_message}</div>
              ) : null}
              <div className="mt-2 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
                <img src={r.result_image_url || r.item_image_url} alt="item" className="h-40 w-full object-cover" />
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="text-xs text-zinc-500">{userId ? `user_id: ${userId}` : ""}</div>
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
