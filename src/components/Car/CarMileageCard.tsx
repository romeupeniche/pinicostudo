import { useState } from "react";
import { useCarStore, type CarMileage } from "../../store/useCarStore";
import {
    formatCarDate,
    formatOdometer,
    type CurrentMileageInfo,
} from "../../utils/car";
import { toDateInputValue } from "../../utils/job";
import ConfirmDeleteModal from "../Activities/ConfirmDeleteModal";
import GaugeIcon from "../icons/GaugeIcon";
import { carCardClassName, carInputClassName } from "./carStyles";

const CarMileageCard: React.FC<{ mileageInfo: CurrentMileageInfo }> = ({ mileageInfo }) => {
    const addMileage = useCarStore((state) => state.addMileage);
    const deleteMileage = useCarStore((state) => state.deleteMileage);
    const mileages = useCarStore((state) => state.mileages);

    const latestMileage = mileages[0] ?? null;
    const [editing, setEditing] = useState<boolean>(false);
    const [odometer, setOdometer] = useState<string>("");
    const [recordedDate, setRecordedDate] = useState<string>(toDateInputValue());
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [pendingMileage, setPendingMileage] = useState<CarMileage | null>(null);
    const [error, setError] = useState<string>("");

    const parsedOdometer = Number(odometer);
    const isOdometerBelowCurrent =
        odometer.length > 0 &&
        Number.isFinite(parsedOdometer) &&
        parsedOdometer < mileageInfo.odometer;
    const isAbleToSubmit =
        odometer.length > 0 &&
        Number.isFinite(parsedOdometer) &&
        parsedOdometer >= mileageInfo.odometer &&
        !!recordedDate &&
        !submitting;

    const openEditor = () => {
        setOdometer("");
        setRecordedDate(toDateInputValue());
        setError("");
        setEditing(true);
    };

    const closeEditor = () => {
        setEditing(false);
        setError("");
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");

        if (!isAbleToSubmit) return;

        setSubmitting(true);
        const success = await addMileage(parsedOdometer, recordedDate);
        setSubmitting(false);

        if (!success) {
            setError("Não foi possível atualizar a quilometragem.");
            return;
        }

        setOdometer("");
        setRecordedDate(toDateInputValue());
        setEditing(false);
    };

    const handleDeleteMileage = async () => {
        if (!pendingMileage) return;

        const id = pendingMileage.id;
        setPendingMileage(null);
        setError("");

        const success = await deleteMileage(id);

        if (!success) {
            setError("Não foi possível excluir a atualização de quilometragem.");
        }
    };

    return (
        <section className={`${carCardClassName} text-left`}>
            <ConfirmDeleteModal
                open={pendingMileage !== null}
                onClose={() => setPendingMileage(null)}
                confirm={handleDeleteMileage}
                itemTitle={
                    pendingMileage
                        ? `a atualização de quilometragem de ${formatOdometer(pendingMileage.odometer)} em ${formatCarDate(pendingMileage.recorded_date)}`
                        : ""
                }
            />

            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-800/50 bg-emerald-950/30 text-emerald-300">
                        <GaugeIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Quilometragem atual
                        </span>
                        <span className="block text-2xl font-semibold leading-tight text-white">
                            {mileageInfo.hasRecords ? formatOdometer(mileageInfo.odometer) : "Sem registro"}
                        </span>
                        <span className="block text-[10px] text-slate-500">
                            {mileageInfo.date
                                ? `Atualizada em ${formatCarDate(mileageInfo.date)}`
                                : "Registre um serviço ou atualize a quilometragem."}
                        </span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => (editing ? closeEditor() : openEditor())}
                    className="shrink-0 cursor-pointer rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300 transition-colors hover:bg-white/5"
                >
                    {editing ? "Fechar" : "Atualizar"}
                </button>
            </div>

            {latestMileage && (
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                    <span className="min-w-0 truncate text-[10px] text-slate-500">
                        Última atualização de km: {formatOdometer(latestMileage.odometer)} em {formatCarDate(latestMileage.recorded_date)}
                    </span>
                    <button
                        type="button"
                        onClick={() => setPendingMileage(latestMileage)}
                        className="shrink-0 cursor-pointer text-[10px] text-slate-500 transition-colors hover:text-red-400"
                    >
                        Remover
                    </button>
                </div>
            )}

            {error && <p className="mt-2 text-[10px] text-red-400">{error}</p>}

            {editing && (
                <form onSubmit={handleSubmit} className="mt-3 border-t border-white/10 pt-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="flex flex-col space-y-2">
                            <label htmlFor="car-mileage-date" className="self-start text-xs">
                                Data
                            </label>
                            <input
                                id="car-mileage-date"
                                type="date"
                                value={recordedDate}
                                onChange={(e) => setRecordedDate(e.target.value)}
                                disabled={submitting}
                                className={carInputClassName}
                            />
                        </div>

                        <div className="flex flex-col space-y-2">
                            <label htmlFor="car-mileage-value" className="self-start text-xs">
                                Nova quilometragem (km)
                            </label>
                            <div className="relative flex items-center">
                                <input
                                    id="car-mileage-value"
                                    type="text"
                                    inputMode="numeric"
                                    value={odometer}
                                    onChange={(e) => setOdometer(e.target.value.replace(/\D/g, ""))}
                                    disabled={submitting}
                                    placeholder={String(mileageInfo.odometer)}
                                    maxLength={9}
                                    className={`${carInputClassName} pr-9`}
                                />
                                <span className="pointer-events-none absolute right-3 text-[10px] text-slate-500">
                                    km
                                </span>
                            </div>
                        </div>
                    </div>

                    {isOdometerBelowCurrent && (
                        <p className="mt-2 text-[10px] text-red-400">
                            A quilometragem não pode ser menor que a atual ({formatOdometer(mileageInfo.odometer)}).
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={!isAbleToSubmit}
                        className="mt-3 w-full rounded-full border border-white/50 bg-black/50 py-1.5 transition-colors cursor-pointer not-disabled:hover:bg-white/5 disabled:pointer-events-none disabled:opacity-40"
                    >
                        {submitting ? "Salvando..." : "Salvar quilometragem"}
                    </button>
                </form>
            )}
        </section>
    );
};

export default CarMileageCard;
