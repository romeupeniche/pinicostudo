import { useId } from "react";
import { CAR_ATTACHMENT_ACCEPT } from "../../constants/car";
import CloseIcon from "../icons/CloseIcon";
import PaperclipIcon from "../icons/PaperclipIcon";
import { formatFileSize } from "./carStyles";

const AttachmentField: React.FC<{
    file: File | null;
    onChange: (file: File | null) => void;
    disabled?: boolean;
}> = ({ file, onChange, disabled = false }) => {
    const inputId = useId();

    if (file) {
        return (
            <div className="flex items-center justify-between gap-2 rounded-md border border-white/10 bg-black/20 px-2.5 py-2">
                <div className="flex min-w-0 items-center gap-2">
                    <PaperclipIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="min-w-0 truncate text-xs text-slate-300">
                        {file.name}
                    </span>
                    <span className="shrink-0 text-[10px] text-slate-500">
                        {formatFileSize(file.size)}
                    </span>
                </div>
                <button
                    type="button"
                    onClick={() => onChange(null)}
                    disabled={disabled}
                    title="Remover anexo"
                    aria-label="Remover anexo"
                    className="shrink-0 cursor-pointer p-1 text-slate-500 transition-colors hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <CloseIcon className="h-3.5 w-3.5" />
                </button>
            </div>
        );
    }

    return (
        <label
            htmlFor={inputId}
            className={`flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-white/20 bg-black/20 px-2.5 py-2 text-xs text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-300 ${disabled ? "pointer-events-none opacity-40" : ""}`}
        >
            <PaperclipIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Comprovante em PDF (opcional)</span>
            <input
                id={inputId}
                type="file"
                accept={CAR_ATTACHMENT_ACCEPT}
                disabled={disabled}
                onChange={(e) => onChange(e.target.files?.[0] ?? null)}
                className="sr-only"
            />
        </label>
    );
};

export default AttachmentField;
