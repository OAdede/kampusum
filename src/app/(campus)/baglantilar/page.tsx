import type { Metadata } from "next";
import { CheckCircle2, Send, UserRoundPlus } from "lucide-react";
import { ConnectionCard } from "@/components/connections/connection-card";
import { ConnectionEmpty } from "@/components/connections/connection-empty";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { getConnectionHub } from "@/lib/social-data";

export const metadata: Metadata = { title: "Bağlantılarım" };

export default async function ConnectionsPage() {
  const hub = await getConnectionHub();
  const total = hub.accepted.length + hub.incoming.length + hub.outgoing.length;
  return (
    <>
      <PageHeader eyebrow="Kampüs çevren" title="Bağlantılarım" description="Yalnızca aynı üniversitedeki öğrencilerle karşılıklı onayla bağlantı kur; mesajlaşma kabulden sonra açılır." />
      <section className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Bağlantı", value: hub.accepted.length, icon: CheckCircle2, tone: "bg-[#e5f6ee] text-[#257052]" },
          { label: "Gelen istek", value: hub.incoming.length, icon: UserRoundPlus, tone: "bg-[#e8efff] text-[#2457d6]" },
          { label: "Yanıt bekleyen", value: hub.outgoing.length, icon: Send, tone: "bg-[#fff1c9] text-[#79590b]" },
        ].map((item) => <div key={item.label} className="flex items-center gap-3 rounded-[18px] border border-[#dfe5ef] bg-white p-4"><span className={`grid size-10 place-items-center rounded-xl ${item.tone}`}><item.icon className="size-4" /></span><div><p className="font-heading text-xl font-bold text-[#13213c]">{item.value}</p><p className="text-[10px] font-bold text-[#7b879c]">{item.label}</p></div></div>)}
      </section>
      {total === 0 && <div className="mb-5 rounded-[22px] border border-[#b9d2ff] bg-[#e8efff] p-5 text-sm font-semibold leading-6 text-[#334f82]">Kampüs çevreni oluşturmak için öğrenci dizininden bir profil açıp bağlantı isteği gönderebilirsin. Karşı taraf kabul etmeden mesaj gönderilemez.</div>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
        <section className="rounded-[26px] border border-[#dfe5ef] bg-white/65 p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between"><div><p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#2457d6]">Karşılıklı onay</p><h2 className="mt-1 font-heading text-xl font-bold text-[#13213c]">Bağlantıların</h2></div><Badge variant="secondary" className="rounded-lg">{hub.accepted.length}</Badge></div>
          <div className="grid gap-3 lg:grid-cols-2">{hub.accepted.map((item) => <ConnectionCard key={item.id} item={item} />)}{hub.accepted.length === 0 && <div className="lg:col-span-2"><ConnectionEmpty kind="accepted" /></div>}</div>
        </section>
        <div className="space-y-5">
          <section className="rounded-[26px] border border-[#dfe5ef] bg-white/65 p-4 sm:p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-heading text-lg font-bold text-[#13213c]">Gelen istekler</h2><Badge className="rounded-lg bg-[#2457d6]">{hub.incoming.length}</Badge></div><div className="space-y-3">{hub.incoming.map((item) => <ConnectionCard key={item.id} item={item} />)}{hub.incoming.length === 0 && <ConnectionEmpty kind="incoming" />}</div></section>
          <section className="rounded-[26px] border border-[#dfe5ef] bg-white/65 p-4 sm:p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-heading text-lg font-bold text-[#13213c]">Gönderilen istekler</h2><Badge variant="secondary" className="rounded-lg">{hub.outgoing.length}</Badge></div><div className="space-y-3">{hub.outgoing.map((item) => <ConnectionCard key={item.id} item={item} />)}{hub.outgoing.length === 0 && <ConnectionEmpty kind="outgoing" />}</div></section>
        </div>
      </div>
    </>
  );
}
