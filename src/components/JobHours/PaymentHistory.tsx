import { useState } from "react";
import { useJobStore, type WorkPayment } from "../../store/useJobStore";
import { formatCurrency, formatShiftDate } from "../../utils/job";
import ConfirmDeleteModal from "../Activities/ConfirmDeleteModal";
import TrashIcon from "../icons/TrashIcon";

const PaymentHistory: React.FC<{ payments: WorkPayment[] }> = ({ payments }) => {
    const deletePayment = useJobStore((state) => state.deletePayment);
    const [pendingId, setPendingId] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const pendingPayment =
        payments.find((payment) => payment.id === pendingId) ?? null;

    const handleConfirm = async () => {
        if (pendingPayment === null) return;

        const id = pendingPayment.id;
        setPendingId(null);
        setDeletingId(id);
        setError(null);

        const deleted = await deletePayment(id);

        if (!deleted) {
            setError("Não foi possível excluir o pagamento. Tente novamente.");
        }

        setDeletingId(null);
    };

    return (
        <section className="rounded-2xl border border-white/10 bg-black/20 p-3">
            <ConfirmDeleteModal
                open={pendingPayment !== null}
                onClose={() => setPendingId(null)}
                confirm={handleConfirm}
                itemTitle={
                    pendingPayment
                        ? `o pagamento de ${formatCurrency(Number(pendingPayment.amount))} recebido em ${formatShiftDate(pendingPayment.received_date)}`
                        : ""
                }
            />

            <header className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Histórico de pagamentos
                </h4>
                <span className="text-[10px] text-slate-500">{payments.length}</span>
            </header>

            {error && (
                <p className="mt-2 text-[10px] text-red-300">{error}</p>
            )}

            <ul className="flex flex-col mt-3 space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {payments.length === 0 && (
                    <li className="text-center text-xs text-slate-500 py-2">
                        Nenhum pagamento registrado.
                    </li>
                )}

                {payments.map((payment) => (
                    <li
                        key={payment.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-black/20 px-2.5 py-1.5 text-xs"
                    >
                        <span className="text-slate-400">
                            {formatShiftDate(payment.received_date)}
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-emerald-300">
                                {formatCurrency(Number(payment.amount))}
                            </span>
                            <button
                                type="button"
                                onClick={() => setPendingId(payment.id)}
                                disabled={deletingId === payment.id}
                                title="Excluir pagamento"
                                aria-label={`Excluir pagamento de ${formatShiftDate(payment.received_date)}`}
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

export default PaymentHistory;
