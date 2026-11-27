import React from "react";
import { DevBar } from "@/components/dev/DevBar";
import { TopHUD } from "@/components/ui/TopHUD";

export default function PlayerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="player-shell flex flex-col">
      <DevBar />
      <TopHUD />
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
