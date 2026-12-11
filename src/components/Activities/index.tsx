import { useEffect, useState } from "react";
import { useActivityStore } from "../../store/useActivityStore";
import AddIcon from "../icons/AddIcon";
import ActivityItem from "./ActivityItem";
import AddActivityModal from "./AddActivityModal";
import JobHours from "../JobHours";
import Car from "../Car";
import SegmentedControl from "../ui/SegmentedControl";

type Tab = "activities" | "job" | "car";

const tabs: { id: Tab; label: string }[] = [
    { id: "activities", label: "Atividades" },
    { id: "job", label: "Trabalho" },
    { id: "car", label: "Carro" },
];

const Activities: React.FC = () => {
    const fetchActivities = useActivityStore((state) => state.fetchActivities);
    const loading = useActivityStore((state) => state.loading);
    const activities = useActivityStore((state) => state.activities);
    const [modalOpen, setModalOpen] = useState<boolean>(false);
    const [activeTab, setActiveTab] = useState<Tab>("activities");

    useEffect(() => {
        fetchActivities();
    }, [fetchActivities]);

    const sortedActivities = [...activities].sort((a, b) => a.closing_date.localeCompare(b.closing_date));
    const pendingActivities = sortedActivities.filter((activity) => !activity.completed);
    const completedActivities = sortedActivities.filter((activity) => activity.completed);

    return (
        <section className="flex flex-col items-center justify-between space-y-2">
            <header className="w-full flex px-4 items-center justify-between">
                <SegmentedControl
                    options={tabs.map((tab) => ({ value: tab.id, label: tab.label }))}
                    value={activeTab}
                    onChange={setActiveTab}
                    ariaLabel="Seções"
                />

                {activeTab === "activities" && (
                    <button onClick={() => setModalOpen(true)} className="cursor-pointer hover:text-white/80 transition-colors p-1.5 -m-1.5">
                        <AddIcon className="w-5 h-5" />
                    </button>
                )}
            </header>

            {activeTab === "activities" ? (
                <section className="flex flex-col justify-center w-full space-y-4">
                    {loading && activities.length === 0 && <p className="text-center">Carregando...</p>}
                    {!loading && activities.length === 0 && <p className="text-center">ta limpo chefe</p>}

                    {pendingActivities.length > 0 && (
                        <div className="flex flex-col space-y-3">
                            <span className="px-2 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                Pendentes ({pendingActivities.length})
                            </span>
                            {pendingActivities.map((activity) => <ActivityItem key={activity.id} activity={activity} />)}
                        </div>
                    )}

                    {completedActivities.length > 0 && (
                        <div className={`flex flex-col space-y-3 ${pendingActivities.length > 0 ? 'pt-3 border-t border-white/10' : ''}`}>
                            <span className="px-2 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                Concluídas ({completedActivities.length})
                            </span>
                            {completedActivities.map((activity) => <ActivityItem key={activity.id} activity={activity} />)}
                        </div>
                    )}
                </section>
            ) : activeTab === "job" ? (
                <JobHours />
            ) : (
                <Car />
            )}

            <AddActivityModal open={modalOpen} onClose={() => setModalOpen(false)} />
        </section>
    );
}

export default Activities;
