import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { CarServiceType } from "../../constants/car";
import {
  findCarServiceTypeByExactName,
  formatOdometer,
  getUniqueCarServiceType,
  searchCarServiceTypes,
} from "../../utils/car";
import { carInputClassName } from "./carStyles";

const CarServiceNameInput: React.FC<{
    value: string;
    matchedType: CarServiceType | null;
    onChange: (value: string, serviceKey: string | null) => void;
    disabled?: boolean;
}> = ({ value, matchedType, onChange, disabled = false }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const listboxId = useId();
    const [open, setOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(0);

    const suggestions = useMemo(() => searchCarServiceTypes(value), [value]);
    const hasQuery = value.trim().length > 0;
    const showCustomHint = hasQuery && suggestions.length === 0;
    const showSelectionHint = hasQuery && !matchedType && suggestions.length > 0;

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event: PointerEvent) => {
            if (!containerRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, [open]);

    const handleValueChange = (nextValue: string) => {
        const exactMatch = findCarServiceTypeByExactName(nextValue);
        const uniqueMatch = exactMatch ?? getUniqueCarServiceType(nextValue);

        onChange(nextValue, uniqueMatch?.key ?? null);
        setOpen(true);
        setHighlightedIndex(0);
    };

    const selectType = (type: CarServiceType) => {
        onChange(type.label, type.key);
        setOpen(false);
        setHighlightedIndex(0);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
            setHighlightedIndex((index) =>
                Math.min(index + 1, Math.max(suggestions.length - 1, 0)),
            );
            return;
        }

        if (event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            setHighlightedIndex((index) => Math.max(index - 1, 0));
            return;
        }

        if (event.key === "Enter" && open && suggestions[highlightedIndex]) {
            event.preventDefault();
            selectType(suggestions[highlightedIndex]);
            return;
        }

        if (event.key === "Escape") {
            setOpen(false);
        }
    };

    return (
        <div ref={containerRef} className="relative">
            <input
                id="car-service-name"
                type="text"
                value={value}
                onChange={(e) => handleValueChange(e.target.value)}
                onFocus={() => setOpen(true)}
                onBlur={(e) => {
                    if (!containerRef.current?.contains(e.relatedTarget as Node)) {
                        setOpen(false);
                    }
                }}
                onKeyDown={handleKeyDown}
                disabled={disabled}
                autoComplete="off"
                role="combobox"
                aria-expanded={open}
                aria-controls={listboxId}
                aria-autocomplete="list"
                placeholder="Ex.: Óleo e filtro do motor"
                className={carInputClassName}
            />

            {open && (
                <div
                    id={listboxId}
                    role="listbox"
                    className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-white/15 bg-[#1a1b21] p-1 shadow-xl shadow-black/50"
                >
                    {suggestions.length === 0 && (
                        <p className="px-2.5 py-2 text-left text-[11px] text-slate-500">
                            Nenhum serviço cadastrado encontrado. O nome digitado será salvo como serviço personalizado.
                        </p>
                    )}

                    {suggestions.map((type, index) => (
                        <button
                            key={type.key}
                            type="button"
                            role="option"
                            aria-selected={highlightedIndex === index}
                            onMouseDown={(event) => event.preventDefault()}
                            onMouseEnter={() => setHighlightedIndex(index)}
                            onClick={() => selectType(type)}
                            className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${highlightedIndex === index ? "bg-white/10" : "hover:bg-white/5"}`}
                        >
                            <span className="min-w-0">
                                <span className="block truncate text-xs font-medium text-white">
                                    {type.label}
                                </span>
                                <span className="block truncate text-[10px] text-slate-500">
                                    {type.labelEn}
                                </span>
                            </span>
                            <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                                {formatOdometer(type.interval)}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            {matchedType && (
                <p className="mt-1.5 text-left text-[10px] text-emerald-300/80">
                    {matchedType.reportable === false
                        ? "Lembrete — não conta como serviço e não aparece no relatório."
                        : `Intervalo recomendado: a cada ${formatOdometer(matchedType.interval)}`}
                </p>
            )}

            {showCustomHint && (
                <p className="mt-1.5 text-left text-[10px] text-slate-500">
                    Serviço personalizado — será registrado com esse nome.
                </p>
            )}

            {showSelectionHint && (
                <p className="mt-1.5 text-left text-[10px] text-amber-300/80">
                    Selecione um dos serviços sugeridos para acompanhar o intervalo.
                </p>
            )}
        </div>
    );
};

export default CarServiceNameInput;
