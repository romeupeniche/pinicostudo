import { useEffect, useState } from "react";
import TodayClasses from "./components/TodayClasses"
import Activities from "./components/Activities";
import { dateFormatter } from "./utils/dateFormatter";
import Notes from "./components/Notes";

function App() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const today = dateFormatter();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  const hours = currentTime.getHours().toString().padStart(2, '0');
  const minutes = currentTime.getMinutes().toString().padStart(2, '0');
  const formattedTime = `${hours}:${minutes}`;

  const getGreeting = () => {
    const hour = currentTime.getHours();

    if (hour >= 5 && hour < 12) {
      return 'Bom dia';
    } else if (hour >= 12 && hour < 18) {
      return 'Boa tarde';
    } else {
      return 'Boa noite';
    }
  };

  return (
    <section>
      <header className="flex items-center justify-between p-3 m-3 rounded-full text-lg bg-black/30 border-white/10 border sm:m-4 sm:p-4 sm:text-xl">
        <span>PinicoStudo</span>
        <span>{formattedTime}</span>
      </header>
      <div className="flex flex-col gap-0.5 px-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <h2 className="text-base sm:text-lg">{getGreeting()}, Romeu.</h2>
        <h2 className="text-sm sm:text-lg">{today}</h2>
      </div>
      <main className="flex flex-col space-y-4 px-2 pb-8 sm:px-4">
        <TodayClasses currentTime={currentTime} />
        <Activities />
        <Notes />
      </main>
    </section>
  )
}

export default App
