export function Footer() {
  return (
    <footer className="border-t border-[#D6E6EE] bg-gradient-to-r from-[#F4FAFD]/90 via-[#F4FAF7]/90 to-[#FAF6EE]/90 px-4 sm:px-6 py-3.5 text-xs text-[#5B707E]">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p>
          <strong className="font-semibold text-[#1A5C92]">HydroStrata</strong> — Groundwater Intelligence &amp; Analytics Platform.
          <span className="ml-1">
            Analyzing 2,986,624 observations across 3,332 stations in Assam, Chandigarh, Gujarat, Puducherry, and Telangana (2023–2025).
          </span>
        </p>
        <p className="shrink-0 tabular-nums">
          Units: <span className="font-mono font-semibold text-[#17898D]">m bgl</span> (Meters Below Ground Level)
        </p>
      </div>
    </footer>
  );
}
