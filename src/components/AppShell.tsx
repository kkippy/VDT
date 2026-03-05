import { type ReactNode } from "react";
import BottomNav from "@/components/BottomNav";

export default function AppShell(props: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-white text-zinc-900">
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 pb-20 pt-4">
        {props.children}
      </div>
      <BottomNav />
    </div>
  );
}

