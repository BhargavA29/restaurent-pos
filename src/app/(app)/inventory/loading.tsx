export default function InventoryLoading() {
  return (
    <div aria-busy="true" aria-label="Loading inventory" className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-normal leading-tight">Inventory</h1>
          <div className="skeleton mt-2 h-4 w-40" />
        </div>
        <div className="skeleton h-11 w-40 rounded-control" />
      </header>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="skeleton h-11 w-full rounded-control sm:max-w-xs" />
        <div className="flex gap-2">
          <div className="skeleton h-11 w-16 rounded-control" />
          <div className="skeleton h-11 w-36 rounded-control" />
        </div>
      </div>

      {[4, 3].map((rows, sectionIdx) => (
        <section key={sectionIdx} className="flex flex-col gap-3">
          <div className="skeleton h-5 w-28" />
          <ul className="divide-y divide-hairline rounded-card border border-hairline bg-card">
            {Array.from({ length: rows }, (_, idx) => (
              <li
                key={idx}
                className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-4 md:grid-cols-[minmax(11rem,15rem)_1fr_auto_auto] md:gap-x-5"
              >
                <div className="col-span-2 flex flex-col gap-1.5 md:col-span-1">
                  <div className="skeleton h-4 w-36" />
                  <div className="skeleton h-3 w-44" />
                </div>
                <div className="skeleton col-span-2 h-2 w-full rounded-full md:col-span-1" />
                <div className="skeleton h-11 w-44 rounded-control" />
                <div className="skeleton h-11 w-14 justify-self-end rounded-control" />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
