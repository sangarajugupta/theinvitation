export default function AccountLoading() {
  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <header className="h-[68px] border-b border-[#eee4da] bg-[#fffaf5]/95 px-5 sm:px-6 flex items-center justify-between max-w-[1160px] mx-auto">
        <div className="font-serif text-[24px] font-semibold tracking-tight text-[#1d1b1a]">
          the<span className="text-[#b4453a] italic">Invitation</span>
        </div>
        <div className="h-8 w-28 rounded-full bg-[#f3eae0] animate-pulse" />
      </header>

      <main className="max-w-[1140px] mx-auto px-5 sm:px-6 pb-20">
        <div className="h-10 w-44 mx-auto my-8 rounded-xl bg-[#f3eae0] animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
          <div className="h-72 rounded-[20px] bg-white border border-[#eee4da] animate-pulse" />
          <div className="h-96 rounded-[24px] bg-white border border-[#eee4da] p-6 space-y-5">
            <div className="h-36 rounded-[18px] bg-[#1f425d]/20 animate-pulse" />
            <div className="grid grid-cols-3 gap-3.5">
              <div className="h-20 rounded-2xl bg-[#fffaf5] border border-[#eee4da] animate-pulse" />
              <div className="h-20 rounded-2xl bg-[#fffaf5] border border-[#eee4da] animate-pulse" />
              <div className="h-20 rounded-2xl bg-[#fffaf5] border border-[#eee4da] animate-pulse" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
