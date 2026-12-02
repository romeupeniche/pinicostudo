import { useState } from "react";
import { DEFAULT_CLOCK_IN, DEFAULT_CLOCK_OUT } from "../../constants/job";
import { useJobStore } from "../../store/useJobStore";
import { toDateInputValue } from "../../utils/job";

const inputClassName =
    "border border-white/20 rounded-md p-1.5 bg-black/30 text-white outline-none transition-colors hover:bg-white/5 focus:border-white/40";

const AddShiftForm: React.FC = () => {
    const addShift = useJobStore((state) => state.addShift);

    const [workDate, setWorkDate] = useState<string>(toDateInputValue());
    const [clockIn, setClockIn] = useState<string>(DEFAULT_CLOCK_IN);
    const [clockOut, setClockOut] = useState<string>(DEFAULT_CLOCK_OUT);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string>('');

    const isSameTime = clockIn === clockOut;
    const isAbleToSubmit = !!workDate && !!clockIn && !!clockOut && !isSameTime;

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');

        if (!isAbleToSubmit) return;

        setSubmitting(true);
        const success = await addShift({
            work_date: workDate,
            clock_in: clockIn,
            clock_out: clockOut,
        });
        setSubmitting(false);

        if (!success) {
            setError('Não foi possível salvar o registro.');
            return;
        }

        setWorkDate(toDateInputValue());
        setClockIn(DEFAULT_CLOCK_IN);
        setClockOut(DEFAULT_CLOCK_OUT);
    };

    return (
        <section className="rounded-2xl border border-white/10 bg-black/20 p-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Adicionar horas
            </h4>

            <form onSubmit={handleSubmit} className="flex flex-col mt-3 space-y-2">
                <label htmlFor="work-date" className="self-start text-xs">Data</label>
                <input
                    id="work-date"
                    type="date"
                    value={workDate}
                    onChange={(e) => setWorkDate(e.target.value)}
                    className={inputClassName}
                />

                <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col space-y-2">
                        <label htmlFor="clock-in" className="self-start text-xs">Entrada</label>
                        <input
                            id="clock-in"
                            type="time"
                            step={60}
                            value={clockIn}
                            onChange={(e) => setClockIn(e.target.value)}
                            className={inputClassName}
                        />
                    </div>

                    <div className="flex flex-col space-y-2">
                        <label htmlFor="clock-out" className="self-start text-xs">Saída</label>
                        <input
                            id="clock-out"
                            type="time"
                            step={60}
                            value={clockOut}
                            onChange={(e) => setClockOut(e.target.value)}
                            className={inputClassName}
                        />
                    </div>
                </div>

                {isSameTime && (
                    <p className="text-[10px] text-red-400 text-left">
                        Os horários de entrada e saída não podem ser iguais.
                    </p>
                )}

                {error && <p className="text-[10px] text-red-400 text-left">{error}</p>}

                <button
                    type="submit"
                    disabled={!isAbleToSubmit || submitting}
                    className="mt-1 py-1.5 bg-black/50 rounded-full border border-white/50 cursor-pointer not-disabled:hover:bg-white/5 transition-colors disabled:pointer-events-none disabled:opacity-40"
                >
                    {submitting ? "Salvando..." : "Adicionar"}
                </button>
            </form>
        </section>
    );
};

export default AddShiftForm;
