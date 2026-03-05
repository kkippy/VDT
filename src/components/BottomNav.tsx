import { Home, Shirt, User, GalleryHorizontalEnd, Settings } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

type NavItem = {
  to: string;
  label: string;
  Icon: typeof Home;
};

const items: NavItem[] = [
  { to: "/", label: "首页", Icon: Home },
  { to: "/create-avatar", label: "形象", Icon: User },
  { to: "/try-on", label: "试穿", Icon: Shirt },
  { to: "/gallery", label: "历史", Icon: GalleryHorizontalEnd },
  { to: "/settings", label: "设置", Icon: Settings },
];

export default function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-2">
        {items.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            className={({ isActive }) =>
              cn(
                "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs transition",
                isActive ? "bg-blue-50 text-blue-700" : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900",
              )
            }
            end={it.to === "/"}
          >
            <it.Icon className="h-5 w-5" />
            <span className="truncate">{it.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

