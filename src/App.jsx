import { useState, useEffect, useRef, useCallback } from "react";

const DAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const DAILY_GOAL = 15;
const POLL_INTERVAL = 10000;
const SAVE_DEBOUNCE = 1200;
const GIST_FILENAME = "haushaltsplaner.json";
const GIST_DESC = "🏠 Haushaltsplaner – Franzi & Sven";

const PERSONS = [
  { id: "franzi", name: "Franzi", emoji: "👩", accent: "#C2185B" },
  { id: "sven", name: "Sven", emoji: "👨", accent: "#1565C0" },
];

const PRESET_TASKS = [
  { name: "Küche aufräumen", minutes: 10, icon: "🍳", category: "Küche" },
  { name: "Abwasch / Spülmaschine", minutes: 5, icon: "🫧", category: "Küche" },
  { name: "Herdplatten & Arbeitsflächen", minutes: 5, icon: "✨", category: "Küche" },
  { name: "Kühlschrank auswischen", minutes: 10, icon: "❄️", category: "Küche" },
  { name: "Müll runterbringen", minutes: 5, icon: "🗑️", category: "Allgemein" },
  { name: "Altpapier & Recycling", minutes: 5, icon: "♻️", category: "Allgemein" },
  { name: "Staubsaugen – Wohnzimmer", minutes: 10, icon: "🧹", category: "Wohnzimmer" },
  { name: "Staubsaugen – Schlafzimmer", minutes: 8, icon: "🧹", category: "Schlafzimmer" },
  { name: "Staubsaugen – Kinderzimmer", minutes: 8, icon: "🧹", category: "Kinderzimmer" },
  { name: "Staubsaugen – Spielzimmer", minutes: 8, icon: "🧹", category: "Spielzimmer" },
  { name: "Staubsaugen – Büro", minutes: 6, icon: "🧹", category: "Büro" },
  { name: "Staubsaugen – Flur/Gang", minutes: 5, icon: "🧹", category: "Allgemein" },
  { name: "Staubwischen – Wohnzimmer", minutes: 10, icon: "🪶", category: "Wohnzimmer" },
  { name: "Staubwischen – Schlafzimmer", minutes: 8, icon: "🪶", category: "Schlafzimmer" },
  { name: "Staubwischen – Büro", minutes: 8, icon: "🪶", category: "Büro" },
  { name: "Böden wischen (Küche)", minutes: 8, icon: "🪣", category: "Küche" },
  { name: "Böden wischen (Bäder)", minutes: 8, icon: "🪣", category: "Bad" },
  { name: "Bad 1 reinigen", minutes: 12, icon: "🚿", category: "Bad" },
  { name: "Bad 2 / Gäste-WC", minutes: 10, icon: "🚽", category: "Bad" },
  { name: "Spiegel putzen", minutes: 5, icon: "🪞", category: "Bad" },
  { name: "Wäsche waschen", minutes: 5, icon: "👕", category: "Allgemein" },
  { name: "Wäsche aufhängen", minutes: 8, icon: "👔", category: "Allgemein" },
  { name: "Wäsche zusammenlegen", minutes: 10, icon: "🧺", category: "Allgemein" },
  { name: "Betten machen", minutes: 5, icon: "🛏️", category: "Schlafzimmer" },
  { name: "Bettwäsche wechseln", minutes: 12, icon: "🛏️", category: "Schlafzimmer" },
  { name: "Fenster putzen (pro Front)", minutes: 15, icon: "🪟", category: "Allgemein" },
  { name: "Spielzimmer aufräumen", minutes: 10, icon: "🧸", category: "Spielzimmer" },
  { name: "Kinderzimmer aufräumen", minutes: 8, icon: "🎒", category: "Kinderzimmer" },
  { name: "Büro aufräumen", minutes: 8, icon: "💼", category: "Büro" },
  { name: "Pflanzen giessen", minutes: 5, icon: "🪴", category: "Allgemein" },
  { name: "Einkaufsliste schreiben", minutes: 3, icon: "📝", category: "Allgemein" },
];

const CATEGORIES = [...new Set(PRESET_TASKS.map(t => t.category))];
const CAT_COLORS = {
  "Küche": { bg: "#FFF3E0", border: "#FF9800", text: "#E65100" },
  "Allgemein": { bg: "#E8F5E9", border: "#4CAF50", text: "#1B5E20" },
  "Wohnzimmer": { bg: "#E3F2FD", border: "#2196F3", text: "#0D47A1" },
  "Schlafzimmer": { bg: "#F3E5F5", border: "#9C27B0", text: "#4A148C" },
  "Kinderzimmer": { bg: "#FFF8E1", border: "#FFC107", text: "#F57F17" },
  "Spielzimmer": { bg: "#FCE4EC", border: "#E91E63", text: "#880E4F" },
  "Büro": { bg: "#E0F2F1", border: "#009688", text: "#004D40" },
  "Bad": { bg: "#E8EAF6", border: "#3F51B5", text: "#1A237E" },
  "Eigene": { bg: "#F5F5F5", border: "#9E9E9E", text: "#424242" },
};
const ss = { sans: "system-ui, -apple-system, sans-serif", serif: "'Georgia', 'Palatino', serif" };

function emptySchedule() {
  const init = {};
  DAYS.forEach(d => { init[d] = {}; PERSONS.forEach(p => { init[d][p.id] = []; }); });
  return init;
}

function useIsMobile() {
  const [m, setM] = useState(typeof window !== "undefined" && window.innerWidth < 700);
  useEffect(() => { const h = () => setM(window.innerWidth < 700); window.addEventListener("resize", h); return () => window.removeEventListener("resize", h); }, []);
  return m;
}

function simpleHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) { h = ((h << 5) - h) + str.charCodeAt(i); h |= 0; }
  return h.toString(36);
}

/* ─── Gist Sync Hook ─── */
function useGistSync() {
  const [token, setTokenState] = useState(() => localStorage.getItem("hp_gist_token") || "");
  const [gistId, setGistIdState] = useState(() => localStorage.getItem("hp_gist_id") || "");
  const [syncStatus, setSyncStatus] = useState("idle");
  const [lastSync, setLastSync] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [connecting, setConnecting] = useState(false);
  const lastSavedHash = useRef("");
  const saveTimer = useRef(null);
  const isSaving = useRef(false);
  const skipNextPoll = useRef(false);

  const isConfigured = token.trim() !== "" && gistId.trim() !== "";

  function setToken(t) { setTokenState(t); localStorage.setItem("hp_gist_token", t); }
  function setGistId(g) { setGistIdState(g); localStorage.setItem("hp_gist_id", g); }

  // Search existing gists for our file
  const findExistingGist = useCallback(async (t) => {
    try {
      // Search through user's gists (paginated, check first 100)
      for (let page = 1; page <= 4; page++) {
        const res = await fetch(`https://api.github.com/gists?per_page=30&page=${page}`, {
          headers: { Authorization: `Bearer ${t}` },
        });
        if (!res.ok) return null;
        const gists = await res.json();
        if (gists.length === 0) break;
        for (const gist of gists) {
          if (gist.files && gist.files[GIST_FILENAME]) {
            return gist.id;
          }
        }
      }
    } catch {}
    return null;
  }, []);

  // Connect: auto-find existing gist or create new one
  const connectWithToken = useCallback(async (t, schedule) => {
    setConnecting(true);
    setSyncStatus("loading");
    setErrorMsg("");
    try {
      // Step 1: Try to find existing gist
      const existingId = await findExistingGist(t);
      if (existingId) {
        // Found it – load data
        setToken(t);
        setGistId(existingId);
        const res = await fetch(`https://api.github.com/gists/${existingId}`, {
          headers: { Authorization: `Bearer ${t}` },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const file = data.files[GIST_FILENAME];
        if (file) {
          const parsed = JSON.parse(file.content);
          lastSavedHash.current = simpleHash(JSON.stringify(parsed, null, 2));
          setSyncStatus("loaded");
          setLastSync(new Date());
          setConnecting(false);
          return { type: "loaded", data: parsed, gistId: existingId };
        }
      }

      // Step 2: No existing gist found – create new one
      const res = await fetch("https://api.github.com/gists", {
        method: "POST",
        headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          description: GIST_DESC,
          public: false,
          files: { [GIST_FILENAME]: { content: JSON.stringify(schedule, null, 2) } },
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setToken(t);
      setGistId(data.id);
      lastSavedHash.current = simpleHash(JSON.stringify(schedule, null, 2));
      setSyncStatus("saved");
      setLastSync(new Date());
      setConnecting(false);
      return { type: "created", gistId: data.id };
    } catch (e) {
      setSyncStatus("error");
      setErrorMsg(e.message);
      setConnecting(false);
      return { type: "error", error: e.message };
    }
  }, [findExistingGist]);

  const saveToGist = useCallback(async (schedule) => {
    const t = token.trim(), g = gistId.trim();
    if (!t || !g) return;
    const json = JSON.stringify(schedule, null, 2);
    const hash = simpleHash(json);
    if (hash === lastSavedHash.current) return;
    isSaving.current = true;
    setSyncStatus("saving");
    setErrorMsg("");
    try {
      const res = await fetch(`https://api.github.com/gists/${g}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
        body: JSON.stringify({ files: { [GIST_FILENAME]: { content: json } } }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      lastSavedHash.current = hash;
      skipNextPoll.current = true;
      setSyncStatus("saved");
      setLastSync(new Date());
    } catch (e) { setSyncStatus("error"); setErrorMsg(e.message); }
    isSaving.current = false;
  }, [token, gistId]);

  const loadFromGist = useCallback(async () => {
    const g = gistId.trim(), t = token.trim();
    if (!g || !t) return null;
    setSyncStatus("loading");
    try {
      const res = await fetch(`https://api.github.com/gists/${g}`, { headers: { Authorization: `Bearer ${t}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const file = data.files[GIST_FILENAME];
      if (!file) throw new Error("Datei nicht gefunden");
      const parsed = JSON.parse(file.content);
      lastSavedHash.current = simpleHash(JSON.stringify(parsed, null, 2));
      setSyncStatus("loaded");
      setLastSync(new Date());
      return parsed;
    } catch (e) { setSyncStatus("error"); setErrorMsg(e.message); return null; }
  }, [token, gistId]);

  const pollRemote = useCallback(async () => {
    if (isSaving.current) return null;
    if (skipNextPoll.current) { skipNextPoll.current = false; return null; }
    const g = gistId.trim(), t = token.trim();
    if (!g || !t) return null;
    try {
      const res = await fetch(`https://api.github.com/gists/${g}`, { headers: { Authorization: `Bearer ${t}` } });
      if (!res.ok) return null;
      const data = await res.json();
      const file = data.files[GIST_FILENAME];
      if (!file) return null;
      const remoteHash = simpleHash(file.content);
      if (remoteHash !== lastSavedHash.current) {
        const parsed = JSON.parse(file.content);
        lastSavedHash.current = remoteHash;
        setLastSync(new Date());
        setSyncStatus("loaded");
        return parsed;
      }
    } catch {}
    return null;
  }, [token, gistId]);

  const debouncedSave = useCallback((schedule) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveToGist(schedule), SAVE_DEBOUNCE);
  }, [saveToGist]);

  function disconnect() {
    setTokenState("");
    setGistIdState("");
    localStorage.removeItem("hp_gist_token");
    localStorage.removeItem("hp_gist_id");
    setSyncStatus("idle");
    setLastSync(null);
    lastSavedHash.current = "";
  }

  return {
    token, gistId, isConfigured, syncStatus, lastSync, errorMsg, connecting,
    connectWithToken, loadFromGist, pollRemote, debouncedSave, disconnect,
  };
}

/* ─── UI Components ─── */
function ProgressRing({ percent, size = 44, stroke = 4, color }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const o = c - (Math.min(percent, 100) / 100) * c;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#E0E0E0" strokeWidth={stroke} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={percent >= 100 ? "#4CAF50" : color}
        strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={o} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.4s ease" }} />
    </svg>
  );
}

function SyncStatusBadge({ status, lastSync, errorMsg, isConfigured }) {
  if (!isConfigured) return null;
  const configs = {
    idle: { color: "#BCAAA4", icon: "⏸", text: "Bereit" },
    saving: { color: "#FFD54F", icon: "💾", text: "Speichert..." },
    saved: { color: "#A5D6A7", icon: "✅", text: "Gespeichert" },
    loading: { color: "#90CAF9", icon: "📥", text: "Lädt..." },
    loaded: { color: "#90CAF9", icon: "🔄", text: "Synchronisiert" },
    error: { color: "#EF9A9A", icon: "❌", text: errorMsg },
  };
  const c = configs[status] || configs.idle;
  const time = lastSync ? lastSync.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : null;
  const isActive = status === "saving" || status === "loading";
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
      padding: "6px 12px", borderRadius: 8,
      background: `${c.color}18`,
      fontSize: 12, fontFamily: ss.sans, color: c.color,
    }}>
      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <span style={{
          width: 8, height: 8, borderRadius: "50%",
          background: status === "error" ? "#EF5350" : isActive ? "#FFD54F" : "#4CAF50",
          animation: isActive ? "pulse 1s infinite" : "none", display: "inline-block",
        }} />
        {c.icon} {c.text}
      </span>
      {time && status !== "error" && <span style={{ opacity: 0.6, fontSize: 11 }}>· {time}</span>}
    </div>
  );
}

function SyncPanel({ sync, schedule, onLoad }) {
  const [open, setOpen] = useState(false);
  const [inputToken, setInputToken] = useState("");
  const [result, setResult] = useState(null); // { type, msg }

  async function handleConnect() {
    const t = inputToken.trim();
    if (!t) { setResult({ type: "err", msg: "Bitte Token eingeben" }); return; }
    setResult(null);
    const res = await sync.connectWithToken(t, schedule);
    if (res.type === "loaded") {
      onLoad(res.data);
      setResult({ type: "ok", msg: "Bestehender Planer gefunden und geladen!" });
      setOpen(false);
    } else if (res.type === "created") {
      setResult({ type: "ok", msg: "Neuer Sync erstellt! Gleichen Token auf dem anderen Gerät eingeben." });
      setOpen(false);
    } else {
      setResult({ type: "err", msg: `Fehler: ${res.error}` });
    }
  }

  if (sync.isConfigured) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <SyncStatusBadge status={sync.syncStatus} lastSync={sync.lastSync} errorMsg={sync.errorMsg} isConfigured />
        <button onClick={() => setOpen(!open)} style={{
          background: "rgba(255,255,255,0.08)", color: "#BCAAA4",
          border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8,
          padding: "4px 10px", fontSize: 11, cursor: "pointer", fontFamily: ss.sans,
        }}>⚙️</button>
        {open && (
          <div style={{
            width: "100%", marginTop: 8, padding: "10px 12px", borderRadius: 8,
            background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.08)",
            display: "flex", flexDirection: "column", gap: 6,
          }}>
            <div style={{ fontSize: 11, fontFamily: ss.sans, color: "#BCAAA4" }}>
              Verbunden mit Gist <span style={{ color: "#A5D6A7", fontWeight: 600 }}>{sync.gistId.slice(0, 12)}…</span>
              <br />Auto-Sync aktiv · Prüft alle 10s auf Änderungen
            </div>
            <button onClick={() => { sync.disconnect(); setOpen(false); }} style={{
              background: "rgba(244,67,54,0.15)", color: "#EF9A9A",
              border: "1px solid rgba(244,67,54,0.3)", borderRadius: 8,
              padding: "8px 12px", fontSize: 12, cursor: "pointer", fontFamily: ss.sans,
            }}>🔌 Verbindung trennen</button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <button onClick={() => setOpen(!open)} style={{
        background: open ? "rgba(255,255,255,0.15)" : "rgba(255,193,7,0.15)",
        color: open ? "#FFF" : "#FFD54F",
        border: `1px solid ${open ? "rgba(255,255,255,0.2)" : "rgba(255,193,7,0.3)"}`,
        borderRadius: 10, padding: "8px 16px", fontSize: 13,
        cursor: "pointer", fontFamily: ss.sans, fontWeight: 600,
        display: "flex", alignItems: "center", gap: 6,
      }}>
        🔄 {open ? "Abbrechen" : "Geräte-Sync einrichten"}
      </button>

      {open && (
        <div style={{
          marginTop: 10, padding: 16, borderRadius: 12,
          background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.1)",
        }}>
          <p style={{ margin: "0 0 10px", fontSize: 13, fontFamily: ss.sans, color: "#D7CCC8", lineHeight: 1.5 }}>
            Nur den GitHub Token eingeben – den Rest erledigt die App automatisch.
            Auf beiden Geräten den <strong style={{ color: "#FFF" }}>gleichen Token</strong> verwenden.
          </p>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input
              type="password"
              placeholder="GitHub Token einfügen (ghp_...)"
              value={inputToken}
              onChange={e => setInputToken(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleConnect()}
              style={{
                flex: "1 1 200px", padding: "12px 14px", borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.2)", fontSize: 14,
                fontFamily: ss.sans, background: "rgba(255,255,255,0.1)",
                color: "#FFF", outline: "none",
              }}
            />
            <button onClick={handleConnect} disabled={sync.connecting} style={{
              background: sync.connecting ? "#5D4037" : "#4CAF50",
              color: "#FFF", border: "none", borderRadius: 10,
              padding: "12px 20px", fontSize: 14, fontFamily: ss.sans,
              fontWeight: 600, cursor: "pointer", minHeight: 44,
              opacity: sync.connecting ? 0.7 : 1, whiteSpace: "nowrap",
            }}>
              {sync.connecting ? "⏳ Verbinde..." : "🔗 Verbinden"}
            </button>
          </div>

          {result && (
            <div style={{
              marginTop: 10, padding: "8px 12px", borderRadius: 8,
              background: result.type === "ok" ? "rgba(76,175,80,0.2)" : "rgba(244,67,54,0.2)",
              color: result.type === "ok" ? "#A5D6A7" : "#EF9A9A",
              fontSize: 13, fontFamily: ss.sans,
            }}>{result.msg}</div>
          )}

          <div style={{ marginTop: 12, fontSize: 11, color: "#BCAAA4", fontFamily: ss.sans, lineHeight: 1.6 }}>
            <strong>So geht's:</strong><br />
            1. <a href="https://github.com/settings/tokens/new?scopes=gist&description=Haushaltsplaner" target="_blank" rel="noopener" style={{ color: "#90CAF9" }}>GitHub Token erstellen</a> – Haken bei «gist» setzen → Token kopieren<br />
            2. Token hier einfügen → «Verbinden»<br />
            3. Auf dem zweiten Gerät: gleichen Token eingeben → fertig!<br />
            <span style={{ opacity: 0.7 }}>Die App findet den bestehenden Planer automatisch.</span>
          </div>
        </div>
      )}
    </div>
  );
}

function PersonColumn({ person, tasks, onToggle, onRemove, onAdd, isMobile }) {
  const doneMin = tasks.reduce((s, t) => s + (t.done ? t.minutes : 0), 0);
  const totalMin = tasks.reduce((s, t) => s + t.minutes, 0);
  const pct = (doneMin / DAILY_GOAL) * 100;
  const reached = doneMin >= DAILY_GOAL;
  const [showPicker, setShowPicker] = useState(false);
  const [filterCat, setFilterCat] = useState("Alle");
  const [custom, setCustom] = useState({ name: "", minutes: 5 });
  const filtered = filterCat === "Alle" ? PRESET_TASKS : PRESET_TASKS.filter(t => t.category === filterCat);
  function addCustom() {
    if (custom.name.trim()) { onAdd({ name: custom.name.trim(), minutes: custom.minutes, icon: "📌", category: "Eigene" }); setCustom({ name: "", minutes: 5 }); }
  }
  return (
    <div style={{ flex: "1 1 0", minWidth: isMobile ? "100%" : 340, background: "#FFFBF5", borderRadius: 16, border: `2px solid ${person.accent}18`, overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ background: `linear-gradient(135deg, ${person.accent}, ${person.accent}CC)`, padding: isMobile ? "14px 16px" : "16px 20px", color: "#FFF", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ position: "relative" }}>
          <ProgressRing percent={pct} size={isMobile ? 44 : 50} stroke={5} color="#FFFFFF90" />
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: isMobile ? 16 : 18 }}>{person.emoji}</div>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: isMobile ? 16 : 18, fontWeight: 600, fontFamily: ss.serif }}>{person.name}</div>
          <div style={{ fontSize: 12, opacity: 0.85, fontFamily: ss.sans, marginTop: 1 }}>{reached ? `✅ Ziel erreicht! ${doneMin} Min.` : `${doneMin}/${DAILY_GOAL} Min. · noch ${Math.max(0, DAILY_GOAL - doneMin)} Min.`}</div>
        </div>
        <button onClick={() => setShowPicker(!showPicker)} style={{ background: showPicker ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.15)", color: "#FFF", border: "1px solid rgba(255,255,255,0.3)", borderRadius: 10, padding: "10px 14px", fontSize: 13, cursor: "pointer", fontFamily: ss.sans, fontWeight: 600, minHeight: 42, whiteSpace: "nowrap" }}>{showPicker ? "✕" : "+ Aufgabe"}</button>
      </div>
      {showPicker && (
        <div style={{ padding: isMobile ? 12 : 14, borderBottom: "1px solid #EDE7E0", background: "#FAF6F0" }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
            <input type="text" placeholder="Eigene Aufgabe..." value={custom.name} onChange={e => setCustom(p => ({ ...p, name: e.target.value }))} onKeyDown={e => e.key === "Enter" && addCustom()} style={{ flex: "1 1 120px", padding: "10px 12px", borderRadius: 8, border: "1px solid #D7CCC8", fontSize: 14, fontFamily: ss.sans, background: "#FFF", outline: "none" }} />
            <div style={{ display: "flex", alignItems: "center", gap: 4, background: "#FFF", border: "1px solid #D7CCC8", borderRadius: 8, padding: "4px 8px" }}>
              <input type="number" min={1} max={120} value={custom.minutes} onChange={e => setCustom(p => ({ ...p, minutes: parseInt(e.target.value) || 5 }))} style={{ width: 36, border: "none", textAlign: "center", fontSize: 14, fontFamily: ss.sans, outline: "none", background: "transparent" }} />
              <span style={{ fontSize: 12, color: "#8D6E63", fontFamily: ss.sans }}>Min</span>
            </div>
            <button onClick={addCustom} style={{ background: person.accent, color: "#FFF", border: "none", borderRadius: 8, padding: "10px 14px", fontSize: 14, cursor: "pointer", fontFamily: ss.sans, fontWeight: 600, minHeight: 42 }}>+</button>
          </div>
          <div style={{ display: "flex", gap: 5, marginBottom: 10, flexWrap: "wrap" }}>
            {["Alle", ...CATEGORIES].map(cat => (<button key={cat} onClick={() => setFilterCat(cat)} style={{ background: filterCat === cat ? (CAT_COLORS[cat]?.border || person.accent) : "transparent", color: filterCat === cat ? "#FFF" : "#5D4037", border: `1px solid ${CAT_COLORS[cat]?.border || "#8D6E63"}50`, borderRadius: 16, padding: "5px 11px", fontSize: 12, cursor: "pointer", fontFamily: ss.sans, minHeight: 30 }}>{cat}</button>))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 5, maxHeight: 220, overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
            {filtered.map((task, i) => { const c = CAT_COLORS[task.category] || CAT_COLORS["Eigene"]; return (
              <button key={i} onClick={() => onAdd(task)} style={{ background: c.bg, border: `1px solid ${c.border}30`, borderRadius: 10, padding: "10px", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, minHeight: 44 }}>
                <span style={{ fontSize: 17 }}>{task.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: c.text, fontFamily: ss.sans, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.name}</div>
                  <div style={{ fontSize: 11, color: c.text, opacity: 0.6, fontFamily: ss.sans }}>{task.minutes} Min.</div>
                </div>
              </button>
            ); })}
          </div>
        </div>
      )}
      <div style={{ flex: 1, padding: isMobile ? "10px 12px" : "12px 14px", overflowY: "auto", minHeight: 100 }}>
        {tasks.length === 0 ? (
          <div style={{ textAlign: "center", padding: "28px 10px" }}>
            <div style={{ fontSize: 30, marginBottom: 6 }}>📋</div>
            <p style={{ margin: 0, color: "#BCAAA4", fontSize: 13, fontFamily: ss.sans }}>Keine Aufgaben für {person.name}</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {tasks.map(task => { const c = CAT_COLORS[task.category] || CAT_COLORS["Eigene"]; return (
              <div key={task.id} style={{ background: task.done ? "#F1F8E9" : "#FFF", borderRadius: 10, border: `1px solid ${task.done ? "#C5E1A5" : "#EDE7E0"}`, padding: isMobile ? "12px" : "10px 12px", display: "flex", alignItems: "center", gap: 10, opacity: task.done ? 0.75 : 1 }}>
                <button onClick={() => onToggle(task.id)} style={{ width: 30, height: 30, borderRadius: 8, background: task.done ? "linear-gradient(135deg, #66BB6A, #43A047)" : `${person.accent}20`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: task.done ? "#FFF" : "transparent", flexShrink: 0, border: task.done ? "none" : `2px solid ${person.accent}35` }}>{task.done ? "✓" : ""}</button>
                <span style={{ fontSize: 18 }}>{task.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, fontFamily: ss.sans, textDecoration: task.done ? "line-through" : "none", color: task.done ? "#7CB342" : "#3E2C1C", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.name}</div>
                  <span style={{ fontSize: 10, fontFamily: ss.sans, background: c.bg, color: c.text, padding: "1px 6px", borderRadius: 8, border: `1px solid ${c.border}20` }}>{task.category}</span>
                </div>
                <div style={{ background: task.done ? "#C5E1A5" : "#F5EDE4", borderRadius: 6, padding: "5px 9px", fontSize: 13, fontWeight: 700, fontFamily: ss.sans, color: task.done ? "#33691E" : "#8D6E63", flexShrink: 0 }}>{task.minutes}′</div>
                <button onClick={() => onRemove(task.id)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, color: "#BCAAA4", padding: "6px", borderRadius: 6, flexShrink: 0, minWidth: 30, minHeight: 30, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
              </div>
            ); })}
          </div>
        )}
      </div>
      {tasks.length > 0 && (
        <div style={{ padding: "10px 14px", borderTop: "1px solid #EDE7E0", background: reached ? "#E8F5E9" : "#FAF6F0", display: "flex", justifyContent: "space-between", fontSize: 12, fontFamily: ss.sans, color: "#5D4037" }}>
          <span>{tasks.filter(t => t.done).length}/{tasks.length} erledigt</span>
          <span style={{ fontWeight: reached ? 700 : 400, color: reached ? "#2E7D32" : "#8D6E63" }}>⏱ {doneMin}/{totalMin} Min. {reached && "🎉"}</span>
        </div>
      )}
    </div>
  );
}

/* ─── Main ─── */
export default function HouseholdPlanner() {
  const isMobile = useIsMobile();
  const todayIdx = new Date().getDay();
  const [activeDay, setActiveDay] = useState(DAYS[todayIdx === 0 ? 6 : todayIdx - 1]);
  const [activePerson, setActivePerson] = useState("franzi");
  const [schedule, setSchedule] = useState(() => {
    try { const s = localStorage.getItem("hp_schedule"); if (s) return JSON.parse(s); } catch {}
    return emptySchedule();
  });

  const sync = useGistSync();
  const initialLoadDone = useRef(false);

  useEffect(() => { localStorage.setItem("hp_schedule", JSON.stringify(schedule)); }, [schedule]);

  // Auto-save on every change
  useEffect(() => {
    if (sync.isConfigured && initialLoadDone.current) sync.debouncedSave(schedule);
  }, [schedule, sync.isConfigured, sync.debouncedSave]);

  // Auto-load on mount when already configured
  useEffect(() => {
    if (sync.isConfigured && !initialLoadDone.current) {
      sync.loadFromGist().then(r => { if (r) setSchedule(r); initialLoadDone.current = true; });
    } else { initialLoadDone.current = true; }
  }, [sync.isConfigured]);

  // Poll every 10s
  useEffect(() => {
    if (!sync.isConfigured) return;
    const iv = setInterval(async () => { const r = await sync.pollRemote(); if (r) setSchedule(r); }, POLL_INTERVAL);
    return () => clearInterval(iv);
  }, [sync.isConfigured, sync.pollRemote]);

  // Reload on tab focus
  useEffect(() => {
    function onVis() { if (document.visibilityState === "visible" && sync.isConfigured) sync.loadFromGist().then(r => { if (r) setSchedule(r); }); }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [sync.isConfigured, sync.loadFromGist]);

  function addTask(day, pid, task) { setSchedule(prev => ({ ...prev, [day]: { ...prev[day], [pid]: [...(prev[day]?.[pid] || []), { ...task, id: Date.now() + Math.random(), done: false }] } })); }
  function toggleTask(day, pid, tid) { setSchedule(prev => ({ ...prev, [day]: { ...prev[day], [pid]: (prev[day]?.[pid] || []).map(t => t.id === tid ? { ...t, done: !t.done } : t) } })); }
  function removeTask(day, pid, tid) { setSchedule(prev => ({ ...prev, [day]: { ...prev[day], [pid]: (prev[day]?.[pid] || []).filter(t => t.id !== tid) } })); }
  function getPersonDone(d, pid) { return (schedule[d]?.[pid] || []).reduce((s, t) => s + (t.done ? t.minutes : 0), 0); }
  function getWeekReached(pid) { return DAYS.filter(d => getPersonDone(d, pid) >= DAILY_GOAL).length; }

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(145deg, #F5F0EB 0%, #E8E0D8 50%, #F0EBE5 100%)", fontFamily: ss.serif, color: "#2C2416", padding: isMobile ? "12px 8px" : "20px 14px" }}>
      <style>{`@keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:0.3 } }`}</style>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ background: "linear-gradient(135deg, #3E2C1C 0%, #5D4037 100%)", borderRadius: isMobile ? 14 : 16, padding: isMobile ? "18px 14px" : "24px 28px", color: "#FFF8F0", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: isMobile ? 22 : 26, fontWeight: 400, fontFamily: ss.serif }}>🏠 Wochenplaner</h1>
              <p style={{ margin: "4px 0 0", opacity: 0.6, fontSize: 12, fontFamily: ss.sans }}>Franzi & Sven · 150m² · Tagesziel: {DAILY_GOAL} Min./Person</p>
            </div>
          </div>

          {/* Sync panel */}
          <SyncPanel sync={sync} schedule={schedule} onLoad={(data) => { setSchedule(data); initialLoadDone.current = true; }} />

          {/* Day selector */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: isMobile ? 4 : 6, marginTop: 14 }}>
            {DAYS.map(d => {
              const active = activeDay === d, fD = getPersonDone(d, "franzi"), sD = getPersonDone(d, "sven"), both = fD >= DAILY_GOAL && sD >= DAILY_GOAL;
              return (
                <button key={d} onClick={() => setActiveDay(d)} style={{
                  textAlign: "center", background: active ? "rgba(212,165,116,0.25)" : both ? "rgba(76,175,80,0.15)" : "rgba(255,255,255,0.06)",
                  borderRadius: 10, padding: isMobile ? "8px 2px" : "10px 4px", cursor: "pointer",
                  border: active ? "2px solid #D4A574" : "2px solid transparent", color: "#FFF8F0",
                }}>
                  <div style={{ fontSize: isMobile ? 11 : 12, opacity: 0.7, fontFamily: ss.sans }}>{d.slice(0, 2)}</div>
                  <div style={{ display: "flex", justifyContent: "center", gap: isMobile ? 2 : 6, marginTop: 3, flexWrap: "wrap" }}>
                    <span style={{ fontSize: isMobile ? 9 : 10, fontFamily: ss.sans, color: fD >= DAILY_GOAL ? "#F48FB1" : "#FFF8F0", fontWeight: fD >= DAILY_GOAL ? 700 : 400 }}>👩{fD}′</span>
                    <span style={{ fontSize: isMobile ? 9 : 10, fontFamily: ss.sans, color: sD >= DAILY_GOAL ? "#90CAF9" : "#FFF8F0", fontWeight: sD >= DAILY_GOAL ? 700 : 400 }}>👨{sD}′</span>
                  </div>
                  {both && <span style={{ fontSize: 9 }}>✓✓</span>}
                </button>
              );
            })}
          </div>
          <div style={{ marginTop: 10, display: "flex", gap: 16, fontSize: 11, fontFamily: ss.sans, opacity: 0.6, flexWrap: "wrap" }}>
            <span>👩 Franzi: {getWeekReached("franzi")}/7 Tage</span>
            <span>👨 Sven: {getWeekReached("sven")}/7 Tage</span>
          </div>
        </div>

        <h2 style={{ fontSize: isMobile ? 20 : 22, fontWeight: 400, margin: "0 0 12px", fontFamily: ss.serif }}>{activeDay}</h2>

        {isMobile && (
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {PERSONS.map(p => {
              const isA = activePerson === p.id, done = getPersonDone(activeDay, p.id);
              return (
                <button key={p.id} onClick={() => setActivePerson(p.id)} style={{
                  flex: 1, padding: "12px 8px", borderRadius: 12,
                  background: isA ? p.accent : "#FFFBF5", color: isA ? "#FFF" : p.accent,
                  border: `2px solid ${p.accent}`, cursor: "pointer", fontFamily: ss.sans, fontWeight: 600, fontSize: 14,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                }}>
                  {p.emoji} {p.name}
                  <span style={{ fontSize: 11, opacity: 0.8, background: isA ? "rgba(255,255,255,0.2)" : `${p.accent}15`, padding: "2px 6px", borderRadius: 6 }}>{done}′</span>
                </button>
              );
            })}
          </div>
        )}

        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
          {isMobile ? (
            <PersonColumn person={PERSONS.find(p => p.id === activePerson)} tasks={schedule[activeDay]?.[activePerson] || []}
              onAdd={t => addTask(activeDay, activePerson, t)} onToggle={tid => toggleTask(activeDay, activePerson, tid)}
              onRemove={tid => removeTask(activeDay, activePerson, tid)} isMobile={isMobile} />
          ) : (
            PERSONS.map(p => (
              <PersonColumn key={p.id} person={p} tasks={schedule[activeDay]?.[p.id] || []}
                onAdd={t => addTask(activeDay, p.id, t)} onToggle={tid => toggleTask(activeDay, p.id, tid)}
                onRemove={tid => removeTask(activeDay, p.id, tid)} isMobile={isMobile} />
            ))
          )}
        </div>

        <div style={{ marginTop: 20, textAlign: "center", fontSize: 11, color: "#BCAAA4", fontFamily: ss.sans, padding: "0 16px", lineHeight: 1.6 }}>
          Änderungen werden automatisch gespeichert und alle 10 Sekunden mit dem anderen Gerät abgeglichen.
        </div>
      </div>
    </div>
  );
}
