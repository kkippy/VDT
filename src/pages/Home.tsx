import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";

export default function Home() {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-zinc-200 bg-gradient-to-br from-blue-50 via-white to-white p-6">
        <div className="flex items-center gap-2 text-blue-700">
          <Sparkles className="h-5 w-5" />
          <span className="text-sm font-medium">Universal 3D Avatar · Web MVP</span>
        </div>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-900">创建你的虚拟形象，开始试穿</h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-600">
          先用最小可运行骨架打通：登录 → 形象参数保存 → 试穿图片上传与记录。
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/create-avatar"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            去创建形象
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/try-on"
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm font-medium text-zinc-900 shadow-sm transition hover:bg-zinc-50"
          >
            去试穿
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/profile"
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm font-medium text-zinc-900 shadow-sm transition hover:bg-zinc-50"
          >
            登录 / 账号
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-medium text-zinc-900">/create-avatar</div>
          <div className="mt-1 text-sm text-zinc-600">形象参数滑块 + 保存到 Supabase</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-medium text-zinc-900">/try-on</div>
          <div className="mt-1 text-sm text-zinc-600">上传图片到 Storage + 写入试穿记录</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-medium text-zinc-900">/gallery</div>
          <div className="mt-1 text-sm text-zinc-600">查看历史记录（最小版）</div>
        </div>
      </div>
    </div>
  );
}

