"use client"

type Props<Id extends string> = { label: string; options: readonly (readonly [Id, string])[]; value: Id | null; onChange: (id: Id) => void; className?: string }

/** Yan yana duran seçenekler; seçili olan dolgulu görünür. Dar ekranda düğmeler verilen genişliği paylaşır. */
export function Segment<Id extends string>({ label, options, value, onChange, className = "" }: Props<Id>) {
  return (
    <div role="group" aria-label={label} className={`flex h-11 shrink-0 items-center rounded-xl border border-edge bg-raised px-1 ${className}`}>
      {options.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`h-9 flex-auto rounded-lg px-2.5 font-medium transition-colors md:px-3.5 ${value === id ? "bg-ink text-ground" : "text-ink hover:bg-ground/40"}`}>{name}</button>
      ))}
    </div>
  )
}
