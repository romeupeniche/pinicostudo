import { useEffect, useMemo, useState } from "react";
import type { CarServiceType } from "../../constants/car";
import { useCarStore } from "../../store/useCarStore";
import {
    getCarDueServices,
    getCurrentMileageInfo,
} from "../../utils/car";
import AddCarServiceForm from "./AddCarServiceForm";
import AllServicesModal from "./AllServicesModal";
import CarMileageCard from "./CarMileageCard";
import CarReportButton from "./CarReportButton";
import CarServiceHistory from "./CarServiceHistory";
import CarServiceQuickModal from "./CarServiceQuickModal";
import NextServices from "./NextServices";

const Car: React.FC = () => {
    const services = useCarStore((state) => state.services);
    const mileages = useCarStore((state) => state.mileages);
    const loading = useCarStore((state) => state.loading);
    const error = useCarStore((state) => state.error);
    const fetchCarData = useCarStore((state) => state.fetchCarData);

    const [selectedType, setSelectedType] = useState<CarServiceType | null>(null);
    const [allServicesOpen, setAllServicesOpen] = useState<boolean>(false);

    useEffect(() => {
        fetchCarData();
    }, [fetchCarData]);

    const mileageInfo = useMemo(
        () => getCurrentMileageInfo(services, mileages),
        [services, mileages],
    );
    const dueServices = useMemo(
        () => getCarDueServices(services, mileageInfo.odometer),
        [services, mileageInfo.odometer],
    );
    const nextServices = dueServices.slice(0, 2);
    const isInitialLoading = loading && services.length === 0 && mileages.length === 0;

    return (
        <section className="flex w-full flex-col space-y-3 px-2">
            {error && (
                <p className="rounded-xl border border-red-500/30 bg-red-950/20 p-2.5 text-left text-[11px] text-red-300">
                    {error}
                </p>
            )}

            {isInitialLoading ? (
                <p className="py-6 text-center text-xs text-slate-500">Carregando...</p>
            ) : (
                <>
                    <header className="flex items-center justify-between gap-2 px-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                            Carro
                        </h3>
                        <CarReportButton currentOdometer={mileageInfo.odometer} />
                    </header>
                    <AddCarServiceForm currentOdometer={mileageInfo.odometer} />
                    <CarMileageCard mileageInfo={mileageInfo} />
                    <NextServices
                        nextServices={nextServices}
                        onSelect={setSelectedType}
                        onOpenAll={() => setAllServicesOpen(true)}
                    />
                    <CarServiceHistory services={services} loading={loading} />
                </>
            )}

            <AllServicesModal
                open={allServicesOpen}
                dueServices={dueServices}
                onClose={() => setAllServicesOpen(false)}
            />

            {selectedType && (
                <CarServiceQuickModal
                    key={selectedType.key}
                    type={selectedType}
                    currentOdometer={mileageInfo.odometer}
                    onClose={() => setSelectedType(null)}
                />
            )}
        </section>
    );
};

export default Car;
