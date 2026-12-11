import { useState } from "react";
import { useCarStore, type CarService } from "../../store/useCarStore";
import {
    formatCarDate,
    formatOdometer,
    getCarAttachmentUrl,
    isInspectionEntry,
    resolveCarServiceType,
} from "../../utils/car";
import ConfirmDeleteModal from "../Activities/ConfirmDeleteModal";
import PaperclipIcon from "../icons/PaperclipIcon";
import TrashIcon from "../icons/TrashIcon";
import { carCardClassName } from "./carStyles";

const CarServiceHistory: React.FC<{ services: CarService[]; loading: boolean }> = ({ services, loading }) => {
    const deleteService = useCarStore((state) => state.deleteService);
    const [pendingId, setPendingId] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const pendingService = services.find((service) => service.id === pendingId) ?? null;

    const handleConfirm = async () => {
        if (!pendingService) return;

        const service = pendingService;
        setPendingId(null);
        setDeletingId(service.id);
        setError(null);

        const deleted = await deleteService(service);

        if (!deleted) {
            setError("Não foi possível excluir o serviço. Tente novamente.");
        }

        setDeletingId(null);
    };

    return (
        <section className={`${carCardClassName} text-left`}>
            <ConfirmDeleteModal
                open={pendingService !== null}
                onClose={() => setPendingId(null)}
                confirm={handleConfirm}
                itemTitle={
                    pendingService
                        ? `o serviço ${pendingService.service_name}`
                        : ""
                }
            />

            <header className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Serviços realizados
                </h4>
                <span className="text-[10px] text-slate-500">{services.length}</span>
            </header>

            {error && <p className="mt-2 text-[10px] text-red-300">{error}</p>}

            {loading && services.length === 0 && (
                <p className="py-2 text-center text-xs text-slate-500">Carregando...</p>
            )}

            {!loading && services.length === 0 && (
                <p className="py-2 text-center text-xs text-slate-500">
                    Nenhum serviço registrado ainda.
                </p>
            )}

            <ul className="mt-3 flex max-h-80 flex-col space-y-1.5 overflow-y-auto pr-1">
                {services.map((service) => {
                    const type = resolveCarServiceType(service);
                    const isInspection = isInspectionEntry(service);

                    return (
                        <li
                            key={service.id}
                            className={
                                isInspection
                                    ? "rounded-xl border border-amber-500/30 bg-amber-950/15 px-2.5 py-2"
                                    : "rounded-xl border border-white/5 bg-black/20 px-2.5 py-2"
                            }
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="break-words text-xs font-medium text-white">
                                            {service.service_name}
                                        </span>
                                        {isInspection ? (
                                            <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-300">
                                                Inspeção
                                            </span>
                                        ) : type ? (
                                            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] text-slate-400">
                                                a cada {formatOdometer(type.interval)}
                                            </span>
                                        ) : (
                                            <span className="rounded-full bg-white/5 px-1.5 py-0.5 text-[9px] text-slate-500">
                                                Personalizado
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-1 text-[10px] text-slate-400">
                                        {formatCarDate(service.service_date)} • {formatOdometer(service.odometer)}
                                        {isInspection ? " • apenas verificado, sem troca" : ""}
                                    </p>

                                    {service.attachment_path && (
                                        <a
                                            href={getCarAttachmentUrl(service.attachment_path)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-1 inline-flex max-w-full items-center gap-1 text-[10px] text-slate-400 underline-offset-2 transition-colors hover:text-white hover:underline"
                                        >
                                            <PaperclipIcon className="h-3 w-3 shrink-0" />
                                            <span className="truncate">
                                                {service.attachment_name || "Anexo"}
                                            </span>
                                        </a>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setPendingId(service.id)}
                                    disabled={deletingId === service.id}
                                    title="Excluir serviço"
                                    aria-label={`Excluir serviço ${service.service_name}`}
                                    className="-m-2 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center text-slate-500 transition-colors hover:text-red-400 disabled:cursor-wait disabled:opacity-40"
                                >
                                    <TrashIcon className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};

export default CarServiceHistory;
