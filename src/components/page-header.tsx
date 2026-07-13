interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#2457d6]">{eyebrow}</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c] sm:text-[36px]">{title}</h1>
        <p className="mt-2 text-sm font-medium leading-6 text-[#63708a]">{description}</p>
      </div>
      {action}
    </header>
  );
}
