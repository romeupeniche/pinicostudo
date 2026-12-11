import {
    formatCarDate,
    formatCarRemaining,
    formatOdometer,
    getCarDueStatus,
    type CarDueInfo,
} from "../../utils/car";
import CloseIcon from "../icons/CloseIcon";

const STATUS_TEXT = {
    overdue: "text-red-300",
    soon: "text-amber-300",
    ok: "text-emerald-300",
};

const AllServicesModal: React.FC<{
    open: boolean;
    dueServices: CarDueInfo[];
    onClose: () => void;
}> = ({ open, dueServices, onClose }) => {
    if (!open) return null;

    return (
        <div
            onClick={onClose}
            className="fixed left-1/2 top-1/2 z-50 flex h-full w-full -translate-x-1/2 -translate-y-1/2 items-center justify-center p-4 backdrop-blur-xs"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-white/20 bg-black/80 p-4 sm:p-5"
            >
                <header className="flex items-start justify-between gap-3">
                    <div>
                        <h3 className="text-sm font-semibold text-white">Todos os serviços</h3>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                            Ordenados do mais próximo para o mais distante.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Fechar"
                        className="-m-1 cursor-pointer p-1 transition-colors hover:text-red-800"
                    >
                        <CloseIcon className="h-4 w-4" />
                    </button>
                </header>

                <ul className="mt-4 flex min-h-0 flex-col space-y-1.5 overflow-y-auto pr-1">
                    {dueServices.map((due) => {
                        const status = getCarDueStatus(due);
                        const progress = Math.min(
                            100,
                            Math.max(0, (1 - due.remaining / due.intervalApplied) * 100),
                        );

                        return (
                            <li
                                key={due.type.key}
                                className="rounded-xl border border-white/5 bg-black/20 px-2.5 py-2"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <p className="break-words text-xs font-medium text-white">
                                                {due.type.label}
                                            </p>
                                            {due.isReminder && (
                                                <span className="rounded-full border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-sky-300">
                                                    Lembrete
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-0.5 text-[10px] text-slate-500">
                                            A cada {formatOdometer(due.intervalApplied)}
                                            {due.basedOnInspection ? " (inspeção)" : ""}
                                            {due.lastEntry
                                                ? ` • ${due.basedOnInspection ? "Inspeção" : due.isReminder ? "Última vez" : "Última troca"}: ${formatOdometer(due.lastEntry.odometer)} em ${formatCarDate(due.lastEntry.service_date)}`
                                                : " • Sem registro anterior"}
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <p className={`text-[11px] font-semibold ${STATUS_TEXT[status]}`}>
                                            {formatCarRemaining(due)}
                                        </p>
                                        <p className="text-[10px] text-slate-500">
                                            Próxima: {formatOdometer(due.dueOdometer)}
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
                                    <span
                                        className={`block h-full rounded-full ${status === "overdue" ? "bg-red-400/80" : status === "soon" ? "bg-amber-400/80" : "bg-emerald-400/80"}`}
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </div>
    );
};

export default AllServicesModal;
