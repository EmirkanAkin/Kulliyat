export default function Toast({ toast }) {
  const isError = toast?.type === "error";
  return (
    <div role={isError ? "alert" : "status"} className="pointer-events-none fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 md:bottom-6 flex justify-center">
      {toast && <p key={toast.key} className={`max-w-[460px] animate-rise rounded-2xl px-5 py-3.5 font-medium shadow-2xl ${isError ? "border border-accent bg-panel text-ink" : "bg-ink text-ground"}`}>{toast.message}</p>}
    </div>
  );
}
