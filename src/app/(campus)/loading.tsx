export default function CampusLoading() {
  return (
    <main className="animate-pulse space-y-6 px-5 py-7 lg:px-10" aria-label="İçerik yükleniyor" aria-busy="true">
      <div className="h-8 w-56 rounded-xl bg-[#e7ebf2]" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <div className="h-52 rounded-[28px] bg-white shadow-sm" />
          <div className="h-72 rounded-[28px] bg-white shadow-sm" />
        </div>
        <div className="h-96 rounded-[28px] bg-white shadow-sm" />
      </div>
      <span className="sr-only">Kampüs içeriği yükleniyor.</span>
    </main>
  );
}
