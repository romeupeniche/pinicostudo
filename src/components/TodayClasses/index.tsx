import { useState } from "react";
import { getClassesForDay } from "../../utils/getTodayClasses";
import SegmentedControl from "../ui/SegmentedControl";

const dayOptions = [
    { offset: 0, label: "Hoje", fullLabel: "Para hoje" },
    { offset: 1, label: "Amanhã", fullLabel: "Para amanhã" },
] as const;

const TodayClasses: React.FC<{ currentTime: Date }> = ({ currentTime }) => {
    const [dayOffset, setDayOffset] = useState<0 | 1>(0);
    const classes = getClassesForDay(dayOffset);
    const isToday = dayOffset === 0;
    const heading = dayOptions[dayOffset].fullLabel;

    return (
        <section className="space-y-3 px-2">
            <header className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider">
                    {heading} ({classes.length})
                </h3>

                <SegmentedControl
                    options={dayOptions.map((option) => ({ value: option.offset, label: option.label }))}
                    value={dayOffset}
                    onChange={setDayOffset}
                    ariaLabel="Dia das aulas"
                    size="sm"
                />
            </header>

            {classes.length === 0 && (
                <p className="rounded-2xl border border-white/5 bg-black/20 p-4 text-sm text-slate-500">
                    {isToday ? "Nenhuma aula hoje." : "Nenhuma aula amanhã."}
                </p>
            )}

            <div className="space-y-3">
                {classes.map((cls, index) => {
                    const colorMatch = cls.subjectColor?.match(/\[(.*?)\]/);
                    const exactColor = colorMatch ? colorMatch[1] : "#fff";

                    const currentHours = currentTime.getHours();
                    const currentMinutes = currentTime.getMinutes();
                    const currentTimeInMinutes = currentHours * 60 + currentMinutes;

                    const [startHour, startMin] = cls.startTime.split(':').map(Number);
                    const [endHour, endMin] = cls.endTime.split(':').map(Number);

                    const startTimeInMinutes = startHour * 60 + startMin;
                    const endTimeInMinutes = endHour * 60 + endMin;

                    const isOngoing = isToday && currentTimeInMinutes >= startTimeInMinutes && currentTimeInMinutes < endTimeInMinutes;
                    const isFinished = isToday && currentTimeInMinutes >= endTimeInMinutes;

                    return (
                        <div
                            key={`${cls.subjectCode}-${cls.startTime}-${index}`}
                            className={`group relative border p-3 sm:p-4 rounded-2xl transition-all duration-200 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between overflow-hidden ${isFinished
                                ? 'bg-black/15 opacity-40 border-white/5'
                                : 'bg-black/30 hover:bg-black/60 border-white/10 hover:border-white/20'
                                }`}
                        >
                            <div
                                style={{ backgroundColor: isFinished ? '#52525b' : exactColor }}
                                className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full transition-all"
                            />

                            <div className="min-w-0 pl-3">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-1">
                                    <span
                                        style={{ color: isFinished ? '#71717a' : exactColor }}
                                        className={`text-xs font-bold tracking-wide`}
                                    >
                                        {cls.subjectCode}
                                    </span>
                                    <span>-</span>
                                    <span className="text-xs font-medium">
                                        Prédio {cls.building} • Sala {cls.room}
                                    </span>

                                    {isOngoing && (
                                        <span className="ml-1 p-1 text-[10px] font-bold bg-emerald-500 rounded-full animate-pulse" />
                                    )}
                                </div>
                                <h4 className={`font-semibold text-sm sm:text-base break-words ${isFinished ? 'text-zinc-400 line-through' : 'text-white'}`}>
                                    {cls.subjectName}
                                </h4>
                                <p className="text-xs mt-0.5">Prof. {cls.professor.name}</p>
                            </div>

                            <div className="shrink-0 self-start pl-3 sm:self-auto sm:pl-0">
                                <span className={`inline-block whitespace-nowrap text-xs sm:text-sm font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border ${isFinished
                                    ? 'bg-black/20 text-zinc-500 border-white/5'
                                    : isOngoing
                                        ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800/50'
                                        : 'text-white bg-black/30 border-slate-700/50'
                                    }`}>
                                    {cls.startTime} - {cls.endTime}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

export default TodayClasses;
