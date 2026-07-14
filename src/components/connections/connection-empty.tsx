import Link from "next/link";
import { Clock3 } from "lucide-react";

export function ConnectionEmpty({ kind }: { kind: "accepted" | "incoming" | "outgoing" }) {
  const copy = kind === "accepted"
    ? { title: "Henüz bağlantın yok", body: "Aynı kampüsten öğrencileri keşfet ve güvenli bir tanışma isteği gönder.", href: "/ogrenciler", action: "Öğrencileri keşfet" }
    : kind === "incoming"
      ? { title: "Bekleyen istek yok", body: "Yeni bağlantı istekleri geldiğinde burada görünecek.", href: "", action: "" }
      : { title: "Gönderilmiş istek yok", body: "Yanıt bekleyen bağlantı isteklerin burada görünür.", href: "/ogrenciler", action: "Kampüsü keşfet" };
  return (
    <div className="rounded-[22px] border border-dashed border-[#cfd7e5] bg-[#f9fbfe] px-5 py-8 text-center">
      <span className="mx-auto grid size-10 place-items-center rounded-xl bg-white text-[#8792a6] shadow-sm"><Clock3 className="size-4" /></span>
      <p className="mt-3 text-sm font-extrabold text-[#33405a]">{copy.title}</p>
      <p className="mx-auto mt-1 max-w-sm text-xs font-medium leading-5 text-[#7b879c]">{copy.body}</p>
      {copy.href && <Link href={copy.href} className="mt-4 inline-flex rounded-xl bg-[#13213c] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#2457d6]">{copy.action}</Link>}
    </div>
  );
}
