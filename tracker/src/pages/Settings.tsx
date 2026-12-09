import { useRef, useState } from "react";
import { Download, HardDrive, Moon, RotateCcw, Sun, Upload } from "lucide-react";
import { Card, ConfirmDialog } from "../components/ui";
import { useTheme } from "../lib/theme";
import { AppCard, CsvExport, GoalManager, HabitManager, PlanStartCard, ResetDialog } from "../components/SettingsSections";
import { useNotify } from "../components/Celebrate";
import { type AppData } from "../lib/defaults";
import { validateData } from "../lib/validate";
import { STORAGE_KEY, useStore } from "../lib/store";

export default function SettingsPage() {
  const { data, replace, today } = useStore();
  const { theme, toggle } = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, setPending] = useState<AppData | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const notify = useNotify();

  const download = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `90-day-tracker-backup-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg({ kind: "ok", text: "Backup downloaded." });
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const res = validateData(JSON.parse(await file.text()));
      if (res.ok) setPending(res.data);
      else setMsg({ kind: "error", text: `Restore failed: ${res.error}` });
    } catch {
      setMsg({ kind: "error", text: "Restore failed: the file isn't valid JSON." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const checkins = Object.values(data.checks).reduce((n, ids) => n + ids.length, 0);

  return (
    <div className="stack narrow">
      <Card title={<span className="area-title"><HardDrive size={16} /> Your data</span>}>
        <p className="muted">
          Everything lives only in this browser's local storage (key <code>{STORAGE_KEY}</code>). Nothing is sent to a server.
          Clearing site data, using private browsing, or switching devices means starting fresh, so download a backup regularly.
        </p>
        <div className="kv">
          <span>Habits</span><span className="num">{data.habits.length}</span>
          <span>Check-ins</span><span className="num">{checkins}</span>
          <span>Goals</span><span className="num">{data.goals.length}</span>
          <span>Weekly reviews</span><span className="num">{Object.keys(data.reviews).length}</span>
          <span>Body entries</span><span className="num">{data.bodyLogs.length}</span>
        </div>
      </Card>

      <Card title="Appearance" subtitle="Saved on this device">
        <div className="settings-actions">
          <div>
            <h3>{theme === "dark" ? "Dark mode" : "Light mode"}</h3>
            <p className="muted small">Switch anytime. Your tracked data isn't affected.</p>
          </div>
          <button className="btn" onClick={toggle}>
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />} Use {theme === "dark" ? "light" : "dark"} mode
          </button>
        </div>
      </Card>

      <PlanStartCard />
      <HabitManager />
      <GoalManager />

      <Card title="Backup & restore" subtitle="Download a copy regularly">
        <div className="settings-actions">
          <div>
            <h3>Download backup</h3>
            <p className="muted small">Save all your data as a JSON file.</p>
          </div>
          <button className="btn btn-primary" onClick={download}><Download size={16} /> Download JSON</button>
        </div>
        <div className="settings-actions">
          <div>
            <h3>Restore from backup</h3>
            <p className="muted small">Replaces current data with a validated backup file.</p>
          </div>
          <button className="btn" onClick={() => fileRef.current?.click()}><Upload size={16} /> Choose file</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden aria-label="Backup file" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {msg && <p className={msg.kind === "error" ? "error small" : "success small"} role="status">{msg.text}</p>}
      </Card>

      <CsvExport />
      <AppCard />

      <Card title="Danger zone" className="danger-card">
        <div className="settings-actions">
          <div>
            <h3>Reset to default plan</h3>
            <p className="muted small">Deletes all check-ins, reviews and body logs, restores the default habits, goals and milestones, and returns to Day 1. Your to-do list is kept.</p>
          </div>
          <button className="btn btn-danger" onClick={() => setConfirmReset(true)}><RotateCcw size={16} /> Reset</button>
        </div>
      </Card>

      {pending && (
        <ConfirmDialog
          title="Restore backup?"
          message={`This replaces your current data with the backup (${pending.habits.length} habits, ${Object.keys(pending.checks).length} logged days).`}
          confirmLabel="Restore"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            replace(pending);
            setPending(null);
            setMsg({ kind: "ok", text: "Backup restored." });
          }}
        />
      )}
      {confirmReset && (
        <ResetDialog
          onCancel={() => setConfirmReset(false)}
          onDone={() => {
            setConfirmReset(false);
            setMsg(null);
            notify("Reset complete", "Default plan restored. You're back on Day 1.");
            window.location.hash = "#/dashboard";
          }}
        />
      )}
    </div>
  );
}
