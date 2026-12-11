import { useState } from "react";
import {
    MAX_CAR_ATTACHMENT_BYTES,
    type CarServiceType,
} from "../../constants/car";
import { useCarStore } from "../../store/useCarStore";
import { formatOdometer } from "../../utils/car";
import { toDateInputValue } from "../../utils/job";
import CloseIcon from "../icons/CloseIcon";
import AttachmentField from "./AttachmentField";
import { carInputClassName } from "./carStyles";

const CarServiceQuickModal: React.FC<{
    type: CarServiceType;
    currentOdometer: number;
    onClose: () => void;
}> = ({ type, currentOdometer, onClose }) => {
    const addService = useCarStore((state) => state.addService);

    const [serviceDate, setServiceDate] = useState<string>(toDateInputValue());
    const [odometer, setOdometer] = useState<string>("");
    const [file, setFile] = useState<File | null>(null);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const parsedOdometer = Number(odometer);
    const isOdometerValid =
        odometer.length > 0 &&
        Number.isFinite(parsedOdometer) &&
        parsedOdometer >= currentOdometer;
    const isOdometerBelowCurrent =
        odometer.length > 0 &&
        Number.isFinite(parsedOdometer) &&
        parsedOdometer < currentOdometer;
    const isFileTooLarge = !!file && file.size > MAX_CAR_ATTACHMENT_BYTES;

    const isAbleToSubmit =
        isOdometerValid && !!serviceDate && !isFileTooLarge && !submitting;

    const handleFileChange = (nextFile: File | null) => {
        setError("");

        if (nextFile && nextFile.size > MAX_CAR_ATTACHMENT_BYTES) {
            setError("O anexo deve ter no máximo 10 MB.");
            return;
        }

        setFile(nextFile);
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");

        if (!isAbleToSubmit) return;

        setSubmitting(true);
        const success = await addService(
            {
                service_name: type.label,
                service_key: type.key,
                service_date: serviceDate,
                odometer: parsedOdometer,
            },
            file,
        );
        setSubmitting(false);

        if (!success) {
            setError("Não foi possível salvar o serviço. Verifique a conexão e tente novamente.");
            return;
        }

        onClose();
    };

    return (
        <div
            onClick={onClose}
            className="fixed left-1/2 top-1/2 z-50 flex h-full w-full -translate-x-1/2 -translate-y-1/2 items-center justify-center p-4 backdrop-blur-xs"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-y-auto rounded-xl border border-white/20 bg-black/80 p-4 sm:p-5"
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Fechar"
                    className="-m-1 self-end cursor-pointer p-1 transition-colors hover:text-red-800"
                >
                    <CloseIcon className="h-4 w-4" />
                </button>

                <h3 className="text-sm font-semibold text-white">Registrar troca</h3>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-medium text-white">{type.label}</span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                        a cada {formatOdometer(type.interval)}
                    </span>
                </div>
                <p className="mt-0.5 text-[10px] text-slate-500">{type.labelEn}</p>

                <form onSubmit={handleSubmit} className="mt-4 flex flex-col space-y-2">
                    <label htmlFor="quick-service-date" className="self-start text-xs">
                        Data do serviço
                    </label>
                    <input
                        id="quick-service-date"
                        type="date"
                        value={serviceDate}
                        onChange={(e) => setServiceDate(e.target.value)}
                        disabled={submitting}
                        className={carInputClassName}
                    />

                    <label htmlFor="quick-service-odometer" className="self-start text-xs">
                        Quilometragem (km)
                    </label>
                    <div className="relative flex items-center">
                        <input
                            id="quick-service-odometer"
                            type="text"
                            inputMode="numeric"
                            value={odometer}
                            onChange={(e) => setOdometer(e.target.value.replace(/\D/g, ""))}
                            disabled={submitting}
                            placeholder={String(currentOdometer)}
                            maxLength={9}
                            className={`${carInputClassName} pr-9`}
                        />
                        <span className="pointer-events-none absolute right-3 text-[10px] text-slate-500">
                            km
                        </span>
                    </div>

                    {isOdometerBelowCurrent && (
                        <p className="text-left text-[10px] text-red-400">
                            A quilometragem não pode ser menor que a atual ({formatOdometer(currentOdometer)}).
                        </p>
                    )}

                    <span className="self-start pt-1 text-xs">Anexo</span>
                    <AttachmentField
                        file={file}
                        onChange={handleFileChange}
                        disabled={submitting}
                    />

                    {error && <p className="text-left text-[10px] text-red-400">{error}</p>}

                    <div className="mt-2 flex gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="flex-1 cursor-pointer rounded-full border border-white/20 bg-black/50 py-1.5 transition-colors hover:bg-white/5 disabled:pointer-events-none disabled:opacity-40"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={!isAbleToSubmit}
                            className="flex-1 cursor-pointer rounded-full border border-white/50 bg-black/50 py-1.5 transition-colors not-disabled:hover:bg-white/5 disabled:pointer-events-none disabled:opacity-40"
                        >
                            {submitting ? "Salvando..." : "Registrar"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CarServiceQuickModal;
