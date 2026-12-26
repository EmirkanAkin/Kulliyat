import { CheckIcon, WarningIcon } from "./icons";

export default function Toast({ toast }) {
  const isError = toast?.type === "error";
  return (
    <div role={isError ? "alert" : "status"} className="pointer-events-none fixed inset-x-4 bottom-8 z-[100] flex justify-center">
      {toast && (
        <div
          key={toast.key}
          className={`relative flex w-full max-w-[420px] items-start gap-4 border px-6 py-4 ${toast.leaving ? "animate-toast-out" : "animate-toast-in"} ${
            isError
              ? "border-[#a33] bg-[#0e0404] text-[#e06a5c] shadow-[0_0_40px_rgba(180,30,30,0.25)]"
              : "border-[#b89e6e] bg-[#0a0a0a] text-[#d4af37] shadow-[0_0_40px_rgba(184,158,110,0.15)]"
          }`}
        >
          <span className="mt-0.5 shrink-0">{isError ? <WarningIcon /> : <CheckIcon />}</span>
          <div className="flex flex-col gap-1 font-serif">
            <p className="text-[11px] tracking-[0.2em] uppercase">{toast.title}</p>
            {toast.message && <p className="font-sans text-[12px] leading-relaxed text-[#E6DFC8]">{toast.message}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
