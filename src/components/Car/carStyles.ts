export const carInputClassName =
  "w-full border border-white/20 rounded-md p-1.5 bg-black/30 text-white outline-none transition-colors hover:bg-white/5 focus:border-white/40";

export const carCardClassName =
  "rounded-2xl border border-white/10 bg-black/20 p-3";

export const carLabelClassName = "self-start text-xs";

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
