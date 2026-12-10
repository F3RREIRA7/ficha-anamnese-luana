import type { ReactNode } from "react";

export function Field({ label, required, hint, children, className = "" }: {
  label: string; required?: boolean; hint?: string; children: ReactNode; className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-[13px] font-semibold text-carbon">
        {label}{required && <span className="ml-0.5 text-[#9A4A2E]" aria-hidden> *</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-taupe">{hint}</p>}
    </div>
  );
}

export function YesNo({ value, onChange, name }: { value: "Sim" | "Não"; onChange: (v: "Sim" | "Não") => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="inline-flex rounded-xl border border-line bg-alabaster p-1">
      {(["Não", "Sim"] as const).map((opt) => (
        <button
          key={opt} type="button" role="radio" aria-checked={value === opt} onClick={() => onChange(opt)}
          className={`min-h-11 rounded-lg px-7 py-2 text-sm font-semibold transition ${
            value === opt ? "bg-olive text-white shadow-sm" : "text-taupe hover:text-carbon"
          }`}
        >{opt}</button>
      ))}
    </div>
  );
}
