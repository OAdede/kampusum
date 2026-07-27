"use client";

import { useState } from "react";
import { LoaderCircle, ShieldOff, UserRoundCheck } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { BlockedCampusUser } from "@/lib/campus-data";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
}

export function BlockedUsers({ initialUsers }: { initialUsers: BlockedCampusUser[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const unblock = async (user: BlockedCampusUser) => {
    setPendingId(user.id);
    try {
      const response = await fetch(`/api/users/${encodeURIComponent(user.id)}/block`, { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Engel kaldırılamadı.");
      setUsers((current) => current.filter((item) => item.id !== user.id));
      toast.success(`${user.name} için engel kaldırıldı`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Engel kaldırılamadı.");
    } finally {
      setPendingId(null);
    }
  };

  return (
    <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f1f4f8] text-[#63708a]"><ShieldOff className="size-5" /></span>
        <div>
          <h2 className="font-heading text-base font-bold text-[#13213c]">Engellenen hesaplar</h2>
          <p className="mt-1 text-xs font-semibold leading-5 text-[#7b879c]">Engellediğin kişilerin içerikleri ve etkileşimleri sana gösterilmez.</p>
        </div>
      </div>
      {users.length === 0 ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#f8f9fc] px-3 py-3 text-xs font-semibold text-[#7b879c]"><UserRoundCheck className="size-4 text-[#2d8a62]" />Engellediğin bir hesap yok.</div>
      ) : (
        <div className="mt-4 space-y-3">
          {users.map((user) => (
            <div key={user.id} className="flex items-center gap-3 rounded-xl border border-[#e4e9f1] p-3">
              <Avatar className="size-9">
                {user.image && <AvatarImage src={user.image} alt="" />}
                <AvatarFallback className="bg-[#e8efff] text-xs font-extrabold text-[#2457d6]">{initials(user.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-[#273550]">{user.name}</p>
                <p className="mt-0.5 truncate text-[11px] font-semibold text-[#8792a6]">{user.department}</p>
              </div>
              <Button type="button" size="sm" variant="outline" disabled={pendingId === user.id} onClick={() => void unblock(user)} className="rounded-lg text-xs font-extrabold">
                {pendingId === user.id && <LoaderCircle className="size-3.5 animate-spin" />}
                Engeli kaldır
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

