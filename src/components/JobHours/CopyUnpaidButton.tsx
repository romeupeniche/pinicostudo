import { useEffect, useRef, useState } from "react";
import { type WorkPayment, type WorkShift } from "../../store/useJobStore";
import { copyTextToClipboard } from "../../utils/clipboard";
import { buildUnpaidHoursText } from "../../utils/unpaidHours";
import CheckIcon from "../icons/CheckIcon";
import CloseIcon from "../icons/CloseIcon";
import CopyIcon from "../icons/CopyIcon";

type CopyStatus = "idle" | "copied" | "error";

const CopyUnpaidButton: React.FC<{
    shifts: WorkShift[];
    payments: WorkPayment[];
    disabled: boolean;
    includePrices: boolean;
}> = ({ shifts, payments, disabled, includePrices }) => {
    const [status, setStatus] = useState<CopyStatus>("idle");
    const resetTimer = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (resetTimer.current !== null) {
                window.clearTimeout(resetTimer.current);
            }
        };
    }, []);

    const showStatus = (nextStatus: CopyStatus) => {
        setStatus(nextStatus);

        if (resetTimer.current !== null) {
            window.clearTimeout(resetTimer.current);
        }

        resetTimer.current = window.setTimeout(() => {
            setStatus("idle");
        }, 2200);
    };

    const handleCopy = async () => {
        if (disabled) return;

        const text = buildUnpaidHoursText(shifts, payments, includePrices);

        if (!text) {
            showStatus("error");
            return;
        }

        try {
            await copyTextToClipboard(text);
            showStatus("copied");
        } catch {
            showStatus("error");
        }
    };

    const statusClassName = status === "copied"
        ? "border-emerald-700/50 bg-emerald-950/30 text-emerald-300"
        : status === "error"
            ? "border-red-800/50 bg-red-950/30 text-red-300"
            : "border-white/20 bg-black/30 text-slate-300 hover:bg-white/5";

    return (
        <button
            type="button"
            onClick={handleCopy}
            disabled={disabled}
            title={disabled ? "Nada a receber" : "Copiar horas não pagas"}
            aria-label={disabled ? "Nada a receber" : "Copiar horas não pagas"}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-40 ${statusClassName}`}
        >
            {status === "copied" ? (
                <CheckIcon className="w-3.5 h-3.5" />
            ) : status === "error" ? (
                <CloseIcon className="w-3.5 h-3.5" />
            ) : (
                <CopyIcon className="w-3.5 h-3.5" />
            )}
            <span aria-live="polite">
                {status === "copied" ? "Copiado!" : status === "error" ? "Erro" : "Copiar"}
            </span>
        </button>
    );
};

export default CopyUnpaidButton;
