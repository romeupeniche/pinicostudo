import { useEffect, useState } from "react";
import { HOURLY_RATE } from "../../constants/job";
import { useJobStore } from "../../store/useJobStore";
import { formatCurrency, formatHours, roundHours } from "../../utils/job";
import { getPaymentBreakdown } from "../../utils/unpaidHours";
import AddPaymentForm from "./AddPaymentForm";
import AddShiftForm from "./AddShiftForm";
import CopyUnpaidButton from "./CopyUnpaidButton";
import PaymentHistory from "./PaymentHistory";
import ShiftHistory from "./ShiftHistory";

const Metric: React.FC<{
    label: string;
    value: string;
    hint?: string;
    highlight?: boolean;
    wide?: boolean;
}> = ({ label, value, hint, highlight = false, wide = false }) => (
    <div className={`rounded-xl border p-2.5 text-left ${wide ? "col-span-2 md:col-span-1" : ""} ${highlight ? 'border-emerald-800/50 bg-emerald-950/20' : 'border-white/5 bg-black/20'}`}>
        <span className="block text-[10px] uppercase tracking-wider text-slate-500">
            {label}
        </span>
        <span className={`block text-sm font-semibold ${highlight ? 'text-emerald-300' : 'text-white'}`}>
            {value}
        </span>
        {hint && <span className="block text-[10px] text-slate-500">{hint}</span>}
    </div>
);

const PriceSwitch: React.FC<{
    checked: boolean;
    onChange: (checked: boolean) => void;
}> = ({ checked, onChange }) => (
    <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Mostrar preço por dia no texto copiado"
        title="Mostrar preço por dia no texto copiado"
        onClick={() => onChange(!checked)}
        className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-2 text-[10px] font-semibold uppercase tracking-wider transition-colors ${checked
            ? 'border-emerald-700/50 bg-emerald-950/30 text-emerald-300'
            : 'border-white/20 bg-black/30 text-slate-300 hover:bg-white/5'
            }`}
    >
        Preços
        <span className={`relative h-3.5 w-6 rounded-full transition-colors ${checked ? 'bg-emerald-500/80' : 'bg-slate-600/70'}`}>
            <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white shadow transition-all duration-200 ${checked ? 'left-3' : 'left-0.5'}`} />
        </span>
    </button>
);

const JobHours: React.FC = () => {
    const fetchJobData = useJobStore((state) => state.fetchJobData);
    const loading = useJobStore((state) => state.loading);
    const shifts = useJobStore((state) => state.shifts);
    const payments = useJobStore((state) => state.payments);
    const [includePrices, setIncludePrices] = useState<boolean>(false);

    useEffect(() => {
        fetchJobData();
    }, [fetchJobData]);

    const {
        totalHours,
        totalValue,
        totalPaid,
        remainingValue,
    } = getPaymentBreakdown(shifts, payments);
    const remainingHours = roundHours(remainingValue / HOURLY_RATE);

    return (
        <section className="flex flex-col w-full space-y-3">
            <div className="px-2">
                <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                    <header className="flex items-center justify-between gap-2 mb-3">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                            Resumo
                        </h4>
                        <div className="flex items-center gap-1.5">
                            {loading && <span className="text-[10px] text-slate-500">Carregando...</span>}
                            <PriceSwitch checked={includePrices} onChange={setIncludePrices} />
                            <CopyUnpaidButton
                                key={includePrices ? "with-prices" : "without-prices"}
                                shifts={shifts}
                                payments={payments}
                                disabled={remainingValue <= 0}
                                includePrices={includePrices}
                            />
                        </div>
                    </header>

                    <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
                        <Metric label="Horas trabalhadas" value={formatHours(totalHours)} />
                        <Metric label="Valor/hora" value={formatCurrency(HOURLY_RATE)} />
                        <Metric label="Valor total" value={formatCurrency(totalValue)} />
                        <Metric label="Pago" value={formatCurrency(totalPaid)} />
                        <Metric
                            label="Restante"
                            value={formatCurrency(remainingValue)}
                            hint={`${formatHours(remainingHours)} restantes`}
                            highlight
                            wide
                        />
                    </div>
                </div>
            </div>

            <div className="grid gap-3 px-2 md:grid-cols-2">
                <AddShiftForm />
                <AddPaymentForm />
            </div>

            <div className="grid gap-3 px-2 md:grid-cols-2">
                <ShiftHistory shifts={shifts} />
                <PaymentHistory payments={payments} />
            </div>
        </section>
    );
};

export default JobHours;
