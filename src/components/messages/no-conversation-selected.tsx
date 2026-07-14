import { MessageCircle } from "lucide-react";

export function NoConversationSelected() {
  return <div className="hidden min-h-[560px] place-items-center bg-[radial-gradient(circle_at_center,#f4f7ff_0,transparent_58%)] p-8 text-center md:grid"><div><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#13213c] text-white shadow-lg"><MessageCircle className="size-6" /></span><h2 className="mt-5 font-heading text-xl font-bold text-[#13213c]">Kampüs sohbetlerin</h2><p className="mx-auto mt-2 max-w-sm text-sm font-medium leading-6 text-[#7b879c]">Soldan bir bağlantını seç. Mesajların yalnızca iki katılımcıya görünür.</p></div></div>;
}
