import { useEffect, useState } from "react";
import SvgDefs from "./components/SvgDefs";
import { MobileTopBar, NAV, PlanHeader, Sidebar, TabBar, type Page } from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Habits from "./pages/Habits";
import Goals from "./pages/Goals";
import Review from "./pages/Review";
import Body from "./pages/Body";
import SettingsPage from "./pages/Settings";
import Stats from "./pages/Stats";
import History from "./pages/History";
import TodoPage from "./pages/Todo";

/** Hash routes look like `#/habits` or `#/habits/new` (opens the create modal). */
function readRoute(): { page: Page; sub: string } {
  const [id = "", sub = ""] = window.location.hash.replace(/^#\/?/, "").split("/");
  return { page: NAV.some((n) => n.id === id) ? (id as Page) : "dashboard", sub };
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const { page, sub } = route;

  useEffect(() => {
    const onHash = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const title = NAV.find((n) => n.id === page)!.label;
  useEffect(() => {
    document.title = `${title} · 90-Day Tracker`;
  }, [title]);

  const openNew = sub === "new";

  return (
    <div className="app">
      <SvgDefs />
      <Sidebar page={page} />
      <main className="main">
        <MobileTopBar />
        <PlanHeader title={title} />
        <div className="page" key={page + sub}>
          {page === "dashboard" && <Dashboard />}
          {page === "habits" && <Habits openNew={openNew} />}
          {page === "goals" && <Goals openNew={openNew} />}
          {page === "review" && <Review />}
          {page === "body" && <Body />}
          {page === "stats" && <Stats />}
          {page === "history" && <History />}
          {page === "todo" && <TodoPage />}
          {page === "settings" && <SettingsPage />}
        </div>
      </main>
      <TabBar page={page} />
    </div>
  );
}
