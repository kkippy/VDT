import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabaseRest, type AvatarRow } from "@/lib/supabaseRest";
import { getSession } from "@/lib/supabaseSession";
import { getCurrentUser } from "@/lib/supabaseAuth";
import Avatar3DView from "@/components/Avatar3DView";

type AvatarParams = {
  height: number;
  body: number;
  face: number;
};

const defaultParams: AvatarParams = { height: 50, body: 50, face: 50 };

export default function CreateAvatar() {
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avatars, setAvatars] = useState<AvatarRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("我的形象");
  const [baseModel, setBaseModel] = useState("anime");
  const [params, setParams] = useState<AvatarParams>(defaultParams);
  const [userId, setUserId] = useState<string | null>(null);
  const session = getSession();
  const canWrite = !!session?.access_token;

  async function refreshUserAndData() {
    setInitialLoading(true);
    const u = await getCurrentUser();
    setUserId(u?.id ?? null);
    if (!u?.id) {
      setAvatars([]);
      setInitialLoading(false);
      return;
    }
    const rows = await supabaseRest<AvatarRow[]>(`/rest/v1/avatars?select=*&order=is_default.desc,created_at.desc`);
    setAvatars(rows);
    setInitialLoading(false);
  }

  useEffect(() => {
    void refreshUserAndData();
  }, []);

  function onNew() {
    setSelectedId(null);
    setName("我的形象");
    setBaseModel("anime");
    setParams(defaultParams);
    setError(null);
  }

  async function onSave() {
    setLoading(true);
    setError(null);
    try {
      const u = await getCurrentUser();
      if (!u?.id) throw new Error("请先登录");

      if (selectedId) {
        await supabaseRest<AvatarRow[]>(`/rest/v1/avatars?id=eq.${encodeURIComponent(selectedId)}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Prefer: "return=representation",
          },
          body: JSON.stringify({
            name: name.trim() || "未命名形象",
            base_model: baseModel,
            parameters: params,
          }),
        });
      } else {
        const body = {
          user_id: u.id,
          name: name.trim() || "未命名形象",
          base_model: baseModel,
          parameters: params,
          is_default: avatars.length === 0,
        };

        await supabaseRest<AvatarRow[]>(`/rest/v1/avatars`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Prefer: "return=representation",
          },
          body: JSON.stringify(body),
        });
      }

      await refreshUserAndData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存失败");
    } finally {
      setLoading(false);
    }
  }

  async function onEdit(a: AvatarRow) {
    setSelectedId(a.id);
    setName(a.name);
    setBaseModel(a.base_model);
    setParams({
      height: (a.parameters as AvatarParams).height ?? defaultParams.height,
      body: (a.parameters as AvatarParams).body ?? defaultParams.body,
      face: (a.parameters as AvatarParams).face ?? defaultParams.face,
    });
    setError(null);
  }

  async function onSetDefault(id: string) {
    setLoading(true);
    setError(null);
    try {
      const u = await getCurrentUser();
      if (!u?.id) throw new Error("请先登录");

      await supabaseRest<AvatarRow[]>(`/rest/v1/avatars?user_id=eq.${encodeURIComponent(u.id)}&is_default=eq.true`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({ is_default: false }),
      });

      await supabaseRest<AvatarRow[]>(`/rest/v1/avatars?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({ is_default: true }),
      });

      await refreshUserAndData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "设置默认失败");
    } finally {
      setLoading(false);
    }
  }

  async function onDelete(id: string) {
    setLoading(true);
    setError(null);
    try {
      const wasDefault = avatars.find((a) => a.id === id)?.is_default ?? false;
      await supabaseRest<string>(`/rest/v1/avatars?id=eq.${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      await refreshUserAndData();
      if (wasDefault) {
        const u = await getCurrentUser();
        if (!u?.id) return;
        const hasDefault = await supabaseRest<AvatarRow[]>(`/rest/v1/avatars?select=id&is_default=eq.true&limit=1`);
        if (hasDefault.length > 0) return;
        const rows = await supabaseRest<AvatarRow[]>(`/rest/v1/avatars?select=*&order=created_at.desc&limit=1`);
        if (rows[0]?.id) await onSetDefault(rows[0].id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "删除失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-base font-semibold text-zinc-900">形象创建</div>
            <div className="mt-1 text-sm text-zinc-600">本页先做 3D 预览占位 + 参数保存，后续替换为真实 Three.js/R3F。</div>
          </div>
          {!canWrite ? (
            <Link
              to="/profile"
              className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              去登录
            </Link>
          ) : (
            <button
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-sm transition hover:bg-zinc-50 disabled:opacity-60"
              disabled={loading}
              onClick={() => onNew()}
              type="button"
            >
              新建形象
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 h-[500px]">
          <Avatar3DView params={params} baseModel={baseModel} />
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-medium text-zinc-900">参数</div>
          <div className="mt-4 space-y-4">
            <label className="block">
              <div className="text-xs font-medium text-zinc-700">名称</div>
              <input
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none transition focus:border-blue-400"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="block">
              <div className="text-xs font-medium text-zinc-700">预设风格</div>
              <select
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-400"
                value={baseModel}
                onChange={(e) => setBaseModel(e.target.value)}
              >
                <option value="anime">动漫风</option>
                <option value="realistic">写实风</option>
                <option value="cartoon">卡通风</option>
              </select>
            </label>

            <Slider
              label="身高"
              value={params.height}
              onChange={(v) => setParams((p) => ({ ...p, height: v }))}
            />
            <Slider
              label="体型"
              value={params.body}
              onChange={(v) => setParams((p) => ({ ...p, body: v }))}
            />
            <Slider
              label="面部"
              value={params.face}
              onChange={(v) => setParams((p) => ({ ...p, face: v }))}
            />

            {error ? <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div> : null}

            <button
              className="w-full rounded-xl bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
              disabled={loading || initialLoading || !canWrite}
              onClick={() => void onSave()}
              type="button"
            >
              {loading ? "保存中..." : selectedId ? "保存修改" : "保存形象"}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-zinc-900">我的形象</div>
            <div className="mt-1 text-sm text-zinc-600">仅展示当前账号下数据（RLS）。</div>
          </div>
          <div className="text-xs text-zinc-500">{userId ? `user_id: ${userId}` : "未登录"}</div>
        </div>

        {avatars.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-6 text-sm text-zinc-600">暂无形象</div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {avatars.map((a) => (
              <div key={a.id} className="rounded-2xl border border-zinc-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="truncate text-sm font-semibold text-zinc-900">{a.name}</div>
                      {a.is_default ? (
                        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          默认
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 text-xs text-zinc-600">{a.base_model}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!a.is_default ? (
                      <button
                        className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50 disabled:opacity-60"
                        disabled={loading}
                        onClick={() => void onSetDefault(a.id)}
                        type="button"
                      >
                        设为默认
                      </button>
                    ) : null}
                    <button
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50 disabled:opacity-60"
                      disabled={loading}
                      onClick={() => void onEdit(a)}
                      type="button"
                    >
                      编辑
                    </button>
                    <button
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50 disabled:opacity-60"
                      disabled={loading}
                      onClick={() => void onDelete(a.id)}
                      type="button"
                    >
                      删除
                    </button>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <MiniStat label="身高" value={(a.parameters as AvatarParams).height ?? "-"} />
                  <MiniStat label="体型" value={(a.parameters as AvatarParams).body ?? "-"} />
                  <MiniStat label="面部" value={(a.parameters as AvatarParams).face ?? "-"} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Slider(props: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium text-zinc-700">{props.label}</div>
        <div className="text-xs font-medium text-zinc-900">{props.value}</div>
      </div>
      <input
        className="mt-2 w-full"
        type="range"
        min={0}
        max={100}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </label>
  );
}

function MiniStat(props: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-2 py-2">
      <div className="text-[11px] font-medium text-zinc-600">{props.label}</div>
      <div className="mt-1 text-xs font-semibold text-zinc-900">{props.value}</div>
    </div>
  );
}
