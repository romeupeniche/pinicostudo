import { useState } from "react";
import { useCarStore } from "../../store/useCarStore";

const CarReportButton: React.FC<{ currentOdometer: number }> = ({ currentOdometer }) => {
    const services = useCarStore((state) => state.services);
    const [generating, setGenerating] = useState<boolean>(false);
    const [status, setStatus] = useState<string>("");
    const [error, setError] = useState<string>("");

    const handleGenerate = async () => {
        setError("");
        setStatus("");
        setGenerating(true);

        try {
            const { generateCarReportPdf } = await import("../../utils/carReport");
            await generateCarReportPdf({
                services,
                currentOdometer,
                onProgress: setStatus,
            });
        } catch (err) {
            console.error("Erro ao gerar o relatório do carro:", err);
            setError("Não foi possível gerar o PDF.");
        } finally {
            setGenerating(false);
            setStatus("");
        }
    };

    return (
        <div className="flex shrink-0 items-center gap-2">
            {generating && status && (
                <span className="hidden text-[10px] text-slate-500 sm:inline">{status}</span>
            )}
            {error && <span className="text-[10px] text-red-400">{error}</span>}
            <button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                title="Gerar relatório completo em PDF"
                className="cursor-pointer rounded-full border border-white/20 bg-black/30 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300 transition-colors hover:bg-white/5 disabled:cursor-wait disabled:opacity-40"
            >
                {generating ? "Gerando..." : "Relatório PDF"}
            </button>
        </div>
    );
};

export default CarReportButton;
