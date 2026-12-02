import type { ReactNode } from "react";

interface SegmentedOption<T extends string | number> {
    value: T;
    label: ReactNode;
}

interface SegmentedControlProps<T extends string | number> {
    options: SegmentedOption<T>[];
    value: T;
    onChange: (value: T) => void;
    ariaLabel: string;
    size?: "sm" | "md";
    className?: string;
}

function SegmentedControl<T extends string | number>({
    options,
    value,
    onChange,
    ariaLabel,
    size = "md",
    className = "",
}: SegmentedControlProps<T>) {
    const optionClassName = size === "sm"
        ? "min-h-8 px-2.5 text-[11px]"
        : "min-h-8 px-3.5 text-[12px]";

    return (
        <div
            role="tablist"
            aria-label={ariaLabel}
            className={`inline-flex items-center gap-0.5 rounded-full border border-white/10 bg-black/25 p-0.5 ${className}`}
        >
            {options.map((option) => {
                const selected = option.value === value;

                return (
                    <button
                        key={option.value}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => onChange(option.value)}
                        className={`flex cursor-pointer items-center justify-center rounded-full font-medium transition-colors duration-200 ${optionClassName} ${selected
                            ? "bg-white/10 text-white"
                            : "text-slate-400 hover:text-slate-200"
                            }`}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

export default SegmentedControl;
