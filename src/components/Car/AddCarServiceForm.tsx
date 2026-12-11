import { useState } from "react";
import {
    getCarServiceTypeByKey,
    isPdfFile,
    MAX_CAR_ATTACHMENT_BYTES,
} from "../../constants/car";
import { useCarStore } from "../../store/useCarStore";
import { formatOdometer, searchCarServiceTypes } from "../../utils/car";
import { toDateInputValue } from "../../utils/job";
import AttachmentField from "./AttachmentField";
import CarServiceNameInput from "./CarServiceNameInput";
import { carCardClassName, carInputClassName } from "./carStyles";

const AddCarServiceForm: React.FC<{ currentOdometer: number }> = ({ currentOdometer }) => {
    const addService = useCarStore((state) => state.addService);

    const [serviceName, setServiceName] = useState<string>("");
    const [serviceKey, setServiceKey] = useState<string | null>(null);
    const [serviceDate, setServiceDate] = useState<string>(toDateInputValue());
    const [odometer, setOdometer] = useState<string>("");
    const [file, setFile] = useState<File | null>(null);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const matchedType = getCarServiceTypeByKey(serviceKey);
    const isReminder = matchedType?.reportable === false;
    const suggestions = searchCarServiceTypes(serviceName);
    const requiresSelection = !!serviceName.trim() && !matchedType && suggestions.length > 0;
    const parsedOdometer = Number(odometer);
    const hasValidOdometer =
        odometer.length > 0 &&
        Number.isFinite(parsedOdometer) &&
        parsedOdometer >= 0;
    const isOdometerBelowCurrent =
        odometer.length > 0 && Number.isFinite(parsedOdometer) && parsedOdometer < currentOdometer;
    const isFileTooLarge = !!file && file.size > MAX_CAR_ATTACHMENT_BYTES;

    const isAbleToSubmit =
        !!serviceName.trim() &&
        !!serviceDate &&
        hasValidOdometer &&
        !requiresSelection &&
        !isFileTooLarge &&
        !submitting;

    const handleFileChange = (nextFile: File | null) => {
        setError("");

        if (nextFile && !isPdfFile(nextFile)) {
            setError("O comprovante deve ser um arquivo PDF.");
            return;
        }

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
                service_name: serviceName.trim(),
                service_key: serviceKey,
                service_date: serviceDate,
                odometer: parsedOdometer,
            },
            isReminder ? null : file,
        );
        setSubmitting(false);

        if (!success) {
            setError("Não foi possível salvar o serviço. Verifique a conexão e tente novamente.");
            return;
        }

        setServiceName("");
        setServiceKey(null);
        setServiceDate(toDateInputValue());
        setOdometer("");
        setFile(null);
    };

    return (
        <section className={`${carCardClassName} text-left`}>
            <header className="flex items-start justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Registrar serviço
                </h4>
                <span className="shrink-0 text-[10px] text-slate-500">
                    Atual: {formatOdometer(currentOdometer)}
                </span>
            </header>

            <form onSubmit={handleSubmit} className="mt-3 flex flex-col space-y-2">
                <label htmlFor="car-service-name" className="self-start text-xs">
                    Serviço
                </label>
                <CarServiceNameInput
                    value={serviceName}
                    matchedType={matchedType}
                    onChange={(value, key) => {
                        setServiceName(value);
                        setServiceKey(key);
                        setError("");
                    }}
                    disabled={submitting}
                />

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="flex flex-col space-y-2">
                        <label htmlFor="car-service-date" className="self-start text-xs">
                            Data do serviço
                        </label>
                        <input
                            id="car-service-date"
                            type="date"
                            value={serviceDate}
                            onChange={(e) => setServiceDate(e.target.value)}
                            disabled={submitting}
                            className={carInputClassName}
                        />
                    </div>

                    <div className="flex flex-col space-y-2">
                        <label htmlFor="car-service-odometer" className="self-start text-xs">
                            Quilometragem (km)
                        </label>
                        <div className="relative flex items-center">
                            <input
                                id="car-service-odometer"
                                type="text"
                                inputMode="numeric"
                                value={odometer}
                                onChange={(e) => setOdometer(e.target.value.replace(/\D/g, ""))}
                                disabled={submitting}
                                placeholder={currentOdometer > 0 ? String(currentOdometer) : "125000"}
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
                    <p className="text-left text-[10px] text-amber-300/90">
                        Quilometragem menor que a atual ({formatOdometer(currentOdometer)}). O serviço
                        será salvo no histórico, mas não altera a quilometragem atual.
                    </p>
                )}

                {!isReminder && (
                    <>
                        <span className="self-start pt-1 text-xs">Anexo</span>
                        <AttachmentField
                            file={file}
                            onChange={handleFileChange}
                            disabled={submitting}
                        />
                    </>
                )}

                {error && <p className="text-left text-[10px] text-red-400">{error}</p>}

                <button
                    type="submit"
                    disabled={!isAbleToSubmit}
                    className="mt-1 py-1.5 rounded-full border border-white/50 bg-black/50 cursor-pointer not-disabled:hover:bg-white/5 transition-colors disabled:pointer-events-none disabled:opacity-40"
                >
                    {submitting
                        ? "Salvando..."
                        : isReminder
                            ? "Registrar lembrete"
                            : "Registrar serviço"}
                </button>
            </form>
        </section>
    );
};

export default AddCarServiceForm;
