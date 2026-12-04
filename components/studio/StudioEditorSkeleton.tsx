export function StudioEditorSkeleton() {
  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <header className="h-[68px] border-b border-[#eee4da] bg-[#fffaf5]/95 px-5 sm:px-6 flex items-center justify-between max-w-[1160px] mx-auto">
        <div className="font-serif text-[24px] font-semibold tracking-tight text-[#1d1b1a]">
          the<span className="text-[#b4453a] italic">Invitation</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-24 rounded-full bg-[#f3eae0] animate-pulse" />
          <div className="h-8 w-8 rounded-full bg-[#f3eae0] animate-pulse" />
        </div>
      </header>

      <div className="max-w-[1120px] mx-auto px-6 pt-7 pb-16">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div className="space-y-2">
            <div className="h-6 w-36 rounded-full bg-[#fbe9e2] animate-pulse" />
            <div className="h-9 w-64 rounded-xl bg-[#f3eae0] animate-pulse" />
          </div>
          <div className="flex gap-2.5">
            <div className="h-10 w-32 rounded-full bg-[#f3eae0] animate-pulse" />
            <div className="h-10 w-32 rounded-full bg-[#f3eae0] animate-pulse" />
            <div className="h-10 w-32 rounded-full bg-[#fbe9e2] animate-pulse" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 pt-6 items-start">
          <div className="space-y-4">
            <div className="h-44 rounded-[20px] bg-white border border-[#eee4da] p-6 space-y-3">
              <div className="h-5 w-32 rounded bg-[#f3eae0] animate-pulse" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="h-14 rounded-xl bg-[#fffaf5] border border-[#eee4da] animate-pulse" />
                <div className="h-14 rounded-xl bg-[#fffaf5] border border-[#eee4da] animate-pulse" />
                <div className="h-14 rounded-xl bg-[#fffaf5] border border-[#eee4da] animate-pulse" />
                <div className="h-14 rounded-xl bg-[#fffaf5] border border-[#eee4da] animate-pulse" />
              </div>
            </div>
            <div className="h-64 rounded-[20px] bg-white border border-[#eee4da] p-6 space-y-3">
              <div className="h-5 w-40 rounded bg-[#f3eae0] animate-pulse" />
              <div className="h-11 w-full rounded-xl bg-[#fffaf5] animate-pulse" />
              <div className="h-11 w-full rounded-xl bg-[#fffaf5] animate-pulse" />
            </div>
          </div>

          <div className="hidden lg:block mx-auto w-[310px] h-[610px] rounded-[38px] border-[8px] border-[#1d1b1a] bg-white animate-pulse" />
        </div>
      </div>
    </div>
  );
}
