import { Check } from "lucide-react";

const STEPS = [
  { short: "Saúde", full: "Atendimento & Saúde" },
  { short: "Pessoal", full: "Informações Pessoais" },
  { short: "Endereço", full: "Endereço & Dados Adicionais" },
];

export function Stepper({ step, onGo }: { step: number; onGo: (n: number) => void }) {
  return (
    <ol className="relative flex" aria-label="Progresso do cadastro">
      <div className="absolute left-[16.667%] right-[16.667%] top-[17px] h-0.5 bg-line" aria-hidden>
        <div className="h-full bg-olive transition-all duration-500 ease-out" style={{ width: `${step * 50}%` }} />
      </div>
      {STEPS.map(({ short, full: label }, i) => {
        const done = i < step, active = i === step;
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center gap-2 px-1 text-center">
            <button
              type="button" disabled={!done} onClick={() => onGo(i)}
              aria-current={active ? "step" : undefined} aria-label={`Etapa ${i + 1}: ${label}`}
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-300 ${
                done ? "border-rose bg-rose text-white"
                : active ? "border-olive bg-white text-olive-soft ring-4 ring-olive/10"
                : "border-line bg-white text-taupe"
              }`}
            >
              {done ? <Check size={16} strokeWidth={3} /> : i + 1}
            </button>
            <span className={`text-xs leading-tight ${active ? "font-semibold text-carbon" : "text-taupe"}`}>
              <span className="sm:hidden">{short}</span><span className="hidden sm:inline">{label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
