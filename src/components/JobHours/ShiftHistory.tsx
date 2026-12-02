import { useState } from "react";
import { useJobStore, type WorkShift } from "../../store/useJobStore";
import { formatClockTime, formatHours, formatShiftDate } from "../../utils/job";
import ConfirmDeleteModal from "../Activities/ConfirmDeleteModal";
import TrashIcon from "../icons/TrashIcon";

const ShiftHistory: React.FC<{ shifts: WorkShift[] }> = ({ shifts }) => {
    const deleteShift = useJobStore((state) => state.deleteShift);
    const [pendingId, setPendingId] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const pendingShift = shifts.find((shift) => shift.id === pendingId) ?? null;

    const handleConfirm = async () => {
        if (pendingShift === null) return;

        const id = pendingShift.id;
        setPendingId(null);
        setDeletingId(id);
        setError(null);

        const deleted = await deleteShift(id);

        if (!deleted) {
            setError("Não foi possível excluir o registro. Tente novamente.");
        }

        setDeletingId(null);
    };

    return (
        <section className="rounded-2xl border border-white/10 bg-black/20 p-3">
            <ConfirmDeleteModal
                open={pendingShift !== null}
                onClose={() => setPendingId(null)}
                confirm={handleConfirm}
                itemTitle={
                    pendingShift
                        ? `o registro de horas de ${formatShiftDate(pendingShift.work_date)}`
                        : ""
                }
            />

            <header className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Horas registradas
                </h4>
                <span className="text-[10px] text-slate-500">{shifts.length}</span>
            </header>

            {error && (
                <p className="mt-2 text-[10px] text-red-300">{error}</p>
            )}

            <ul className="flex flex-col mt-3 space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {shifts.length === 0 && (
                    <li className="text-center text-xs text-slate-500 py-2">
                        Nenhuma hora registrada.
                    </li>
                )}

                {shifts.map((shift) => (
                    <li
                        key={shift.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-black/20 px-2.5 py-1.5 text-left"
                    >
                        <div className="flex flex-col">
                            <span className="text-xs text-slate-300">
                                {formatShiftDate(shift.work_date)}
                            </span>
                            <span className="text-[10px] text-slate-500">
                                {formatClockTime(shift.clock_in)} - {formatClockTime(shift.clock_out)}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-white">
                                {formatHours(Number(shift.hours_worked))}
                            </span>
                            <button
                                type="button"
                                onClick={() => setPendingId(shift.id)}
                                disabled={deletingId === shift.id}
                                title="Excluir registro de horas"
                                aria-label={`Excluir registro de horas de ${formatShiftDate(shift.work_date)}`}
                                className="shrink-0 -m-2 flex h-8 w-8 items-center justify-center cursor-pointer text-slate-500 transition-colors hover:text-red-400 disabled:cursor-wait disabled:opacity-40"
                            >
                                <TrashIcon className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
};

export default ShiftHistory;
