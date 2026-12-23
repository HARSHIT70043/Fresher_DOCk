export default function Logo({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#262626] bg-[#141414]">
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="5" height="12" rx="1" fill="#F5F5F5" />
          <rect x="9" y="2" width="5" height="5" rx="1" fill="#D4FF72" />
          <rect x="9" y="9" width="5" height="5" rx="1" fill="#52525B" />
        </svg>
      </div>
      {!compact && (
        <span className="text-[15px] font-semibold tracking-tight text-[#F5F5F5]">
          FresherDock
        </span>
      )}
    </div>
  );
}
