import { useState } from "react";
import { useJobStore } from "../../store/useJobStore";
import { roundMoney, toDateInputValue } from "../../utils/job";

const inputClassName =
    "border border-white/20 rounded-md p-1.5 bg-black/30 text-white outline-none transition-colors hover:bg-white/5 focus:border-white/40";

const AddPaymentForm: React.FC = () => {
    const addPayment = useJobStore((state) => state.addPayment);

    const [amount, setAmount] = useState<string>('');
    const [receivedDate, setReceivedDate] = useState<string>(toDateInputValue());
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string>('');

    const parsedAmount = Number(amount);
    const isAbleToSubmit = !!receivedDate && Number.isFinite(parsedAmount) && parsedAmount > 0;

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');

        if (!isAbleToSubmit) return;

        setSubmitting(true);
        const success = await addPayment({
            amount: roundMoney(parsedAmount),
            received_date: receivedDate,
        });
        setSubmitting(false);

        if (!success) {
            setError('Não foi possível salvar o pagamento.');
            return;
        }

        setAmount('');
        setReceivedDate(toDateInputValue());
    };

    return (
        <section className="rounded-2xl border border-white/10 bg-black/20 p-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Adicionar pagamento
            </h4>

            <form onSubmit={handleSubmit} className="flex flex-col mt-3 space-y-2">
                <label htmlFor="payment-amount" className="self-start text-xs">Valor recebido</label>
                <div className="relative flex items-center">
                    <span className="absolute left-3 text-sm text-slate-400 pointer-events-none">$</span>
                    <input
                        id="payment-amount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className={`${inputClassName} w-full pl-7`}
                    />
                </div>

                <label htmlFor="payment-date" className="self-start text-xs">Data do pagamento</label>
                <input
                    id="payment-date"
                    type="date"
                    value={receivedDate}
                    onChange={(e) => setReceivedDate(e.target.value)}
                    className={inputClassName}
                />

                {error && <p className="text-[10px] text-red-400 text-left">{error}</p>}

                <button
                    type="submit"
                    disabled={!isAbleToSubmit || submitting}
                    className="mt-1 py-1.5 bg-black/50 rounded-full border border-white/50 cursor-pointer not-disabled:hover:bg-white/5 transition-colors disabled:pointer-events-none disabled:opacity-40"
                >
                    {submitting ? "Salvando..." : "Registrar pagamento"}
                </button>
            </form>
        </section>
    );
};

export default AddPaymentForm;
