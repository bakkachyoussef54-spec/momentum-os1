import { useEffect, useState } from "react";
import { NAV, PlanHeader, Sidebar, TabBar, type Page } from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Habits from "./pages/Habits";
import Goals from "./pages/Goals";
import Review from "./pages/Review";
import Body from "./pages/Body";
import SettingsPage from "./pages/Settings";

function readPage(): Page {
  const id = window.location.hash.replace(/^#\/?/, "");
  return NAV.some((n) => n.id === id) ? (id as Page) : "dashboard";
}

export default function App() {
  const [page, setPage] = useState<Page>(readPage);

  useEffect(() => {
    const onHash = () => {
      setPage(readPage());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const title = NAV.find((n) => n.id === page)!.label;
  useEffect(() => {
    document.title = `${title} · 90-Day Tracker`;
  }, [title]);

  return (
    <div className="app">
      <Sidebar page={page} />
      <main className="main">
        <PlanHeader title={title} />
        <div className="page" key={page}>
          {page === "dashboard" && <Dashboard />}
          {page === "habits" && <Habits />}
          {page === "goals" && <Goals />}
          {page === "review" && <Review />}
          {page === "body" && <Body />}
          {page === "settings" && <SettingsPage />}
        </div>
      </main>
      <TabBar page={page} />
    </div>
  );
}
