import type { CarServiceType } from "../../constants/car";
import {
    formatCarRemaining,
    formatOdometer,
    getCarDueStatus,
    type CarDueInfo,
    type CarDueStatus,
} from "../../utils/car";
import EllipsisIcon from "../icons/EllipsisIcon";

const CARD_STYLES: Record<CarDueStatus, { card: string; value: string; bar: string; badge: string; badgeLabel: string }> = {
    overdue: {
        card: "border-red-500/30 bg-red-950/20 hover:bg-red-950/30",
        value: "text-red-300",
        bar: "bg-red-400/80",
        badge: "border-red-500/30 bg-red-500/10 text-red-300",
        badgeLabel: "Atrasado",
    },
    soon: {
        card: "border-amber-500/25 bg-amber-950/15 hover:bg-amber-950/25",
        value: "text-amber-300",
        bar: "bg-amber-400/80",
        badge: "border-amber-500/30 bg-amber-500/10 text-amber-300",
        badgeLabel: "Atenção",
    },
    ok: {
        card: "border-emerald-800/40 bg-emerald-950/15 hover:bg-emerald-950/25",
        value: "text-emerald-300",
        bar: "bg-emerald-400/80",
        badge: "border-emerald-700/40 bg-emerald-500/10 text-emerald-300",
        badgeLabel: "Em dia",
    },
};

const NextServices: React.FC<{
    nextServices: CarDueInfo[];
    onSelect: (type: CarServiceType) => void;
    onOpenAll: () => void;
}> = ({ nextServices, onSelect, onOpenAll }) => {
    return (
        <section className="flex flex-col space-y-2">
            <header className="flex items-center justify-between px-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Próximos serviços
                </h4>
                <button
                    type="button"
                    onClick={onOpenAll}
                    title="Ver todos os serviços"
                    aria-label="Ver todos os serviços"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-black/20 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
                >
                    <EllipsisIcon className="h-4 w-4" />
                </button>
            </header>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {nextServices.map((due) => {
                    const status = getCarDueStatus(due);
                    const styles = CARD_STYLES[status];
                    const progress = Math.min(
                        100,
                        Math.max(0, (1 - due.remaining / due.intervalApplied) * 100),
                    );

                    return (
                        <button
                            key={due.type.key}
                            type="button"
                            onClick={() => onSelect(due.type)}
                            className={`flex min-h-36 cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${styles.card}`}
                        >
                            <div>
                                <div className="flex items-start justify-between gap-2">
                                    <span className="text-[10px] uppercase tracking-wider text-slate-500">
                                        {due.isReminder ? "Lembrete" : "Próximo serviço"}
                                    </span>
                                    <span className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${styles.badge}`}>
                                        {styles.badgeLabel}
                                    </span>
                                </div>
                                <h4 className="mt-1.5 break-words text-base font-semibold leading-tight text-white">
                                    {due.type.label}
                                </h4>
                                <p className="mt-0.5 text-[10px] text-slate-500">
                                    A cada {formatOdometer(due.intervalApplied)}
                                    {due.basedOnInspection ? " (inspeção)" : ""}
                                </p>
                                <p className="text-[10px] text-slate-600">
                                    {due.lastEntry
                                        ? due.basedOnInspection
                                            ? `Inspeção: ${formatOdometer(due.lastEntry.odometer)}`
                                            : due.isReminder
                                                ? `Última vez: ${formatOdometer(due.lastEntry.odometer)}`
                                                : `Última troca: ${formatOdometer(due.lastEntry.odometer)}`
                                        : "Sem registro anterior"}
                                </p>
                            </div>

                            <div className="mt-3">
                                <div className="flex items-end justify-between gap-2">
                                    <span className={`text-sm font-semibold ${styles.value}`}>
                                        {formatCarRemaining(due)}
                                    </span>
                                    <span className="text-right text-[10px] text-slate-400">
                                        Próxima: {formatOdometer(due.dueOdometer)}
                                    </span>
                                </div>
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                                    <span
                                        className={`block h-full rounded-full transition-[width] ${styles.bar}`}
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </section>
    );
};

export default NextServices;
