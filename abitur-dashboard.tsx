import { useState, useEffect, useCallback } from "react";

// ─── PERSISTENT STORAGE HELPERS ───────────────────────────────────────────────
const STORAGE_KEY = "abitur-dashboard-v1";

const defaultData = {
  grades: {
    "Biologie (LK)":    [],
    "Englisch (LK)":    [],
    "Deutsch":          [],
    "Mathematik":       [],
    "Politik-Wirtschaft": [],
    "Erdkunde":         [],
    "Geschichte":       [],
    "Sport":            [],
    "Darstellendes Spiel": [],
    "Seminarkurs":      [],
  },
  tasks: [],          // { id, type, subject, title, date, done }
  trackerEntries: [], // { id, date, subject, minutes, note }
  goals: [
    { id: 1, text: "Abitur besser als 1,0 bestehen", done: false },
    { id: 2, text: "Jeden Tag 2h lernen (auch in den Ferien)", done: false },
    { id: 3, text: "Biologie LK: 14–15 Punkte halten", done: false },
    { id: 4, text: "Englisch LK: Aufsätze auf C1-Niveau", done: false },
    { id: 5, text: "Mathe: Analysis vor Schulstart vorbereiten", done: false },
  ],
};

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...defaultData, ...JSON.parse(raw) };
  } catch {}
  return defaultData;
}
function saveData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const SUBJECTS = [
  "Biologie (LK)", "Englisch (LK)", "Deutsch", "Mathematik",
  "Politik-Wirtschaft", "Erdkunde", "Geschichte", "Sport",
  "Darstellendes Spiel", "Seminarkurs",
];

const SUBJECT_COLORS = {
  "Biologie (LK)":       "#22c55e",
  "Englisch (LK)":       "#3b82f6",
  "Deutsch":             "#f59e0b",
  "Mathematik":          "#ef4444",
  "Politik-Wirtschaft":  "#8b5cf6",
  "Erdkunde":            "#14b8a6",
  "Geschichte":          "#f97316",
  "Sport":               "#06b6d4",
  "Darstellendes Spiel": "#ec4899",
  "Seminarkurs":         "#a3e635",
};

const TASK_TYPES = ["Hausaufgabe", "Klausur", "Vortrag", "Projekt", "Test"];

const ptsToGrade = (pts) => {
  if (pts === null || pts === undefined || isNaN(pts)) return "–";
  if (pts >= 14) return "1";
  if (pts >= 11) return "2";
  if (pts >= 8)  return "3";
  if (pts >= 5)  return "4";
  if (pts >= 3)  return "5";
  return "6";
};

const avg = (arr) => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length) : null;

const GUIDE_SECTIONS = [
  { id: "oberstufe", emoji: "🎓", title: "Die Oberstufe verstehen", color: "#3b82f6",
    items: [
      { sub: "Was ist anders?", body: "Die Oberstufe ist ein Marathon. Eigenverantwortung steht im Mittelpunkt – niemand zwingt dich. Es gilt: Tiefe statt Breite, Punkte (0–15) statt Noten, und jedes Kurshalbjahr zählt für das Abitur." },
      { sub: "Das Punktesystem", body: "15 = Note 1+ · 14 = Note 1 · 13 = Note 1– · 11–12 = Note 2 · 8–10 = Note 3 · 5–7 = Note 4 · 3–4 = Note 5 · 0–2 = Note 6\n\nFür besser als 1,0 brauchst du im Schnitt 14–15 Punkte." },
      { sub: "Abiturberechnung BB", body: "Block I (Klasse 11+12): ~2/3 der Gesamtpunktzahl aus allen Kursen.\nBlock II (Prüfungen): ~1/3 aus 5 Prüfungen (3 schriftlich, 2 mündlich).\nFür 1,0 benötigst du ca. 823–900 Gesamtpunkte von 900." },
    ]
  },
  { id: "vorbereitung", emoji: "📋", title: "Unterricht vorbereiten", color: "#8b5cf6",
    items: [
      { sub: "Vor-Bereitungs-Formel (VBF)", body: "1. Letzte Stunde 5 Min wiederholen\n2. Hefteinträge überfliegen\n3. Offene Fragen notieren\n4. Kurz recherchieren, was heute kommt\n\nDas macht dich zum aktivsten Schüler im Raum." },
      { sub: "Heft richtig führen", body: "Datum + Thema jeder Stunde · Eigene 3–5-Satz-Zusammenfassung · Farbcode: Rot = wichtig, Blau = Definition, Grün = Beispiel · Digitales Master-Dokument pro Fach pflegen." },
    ]
  },
  { id: "mitarbeit", emoji: "✋", title: "15 Punkte in der Mitarbeit", color: "#22c55e",
    items: [
      { sub: "Was bewertet wird", body: "Qualität der Beiträge (50%) · Quantität / Regelmäßigkeit (20%) · Soziales Verhalten (20%) · Vorbereitung / HA (10%)" },
      { sub: "Die 5-Minuten-Regel", body: "In den ersten 5 Minuten jeder Stunde aktiv sein = du wirst als engagiert wahrgenommen. Beantworte die erste Lehrerfrage immer. Auch als Vermutung: 'Ich glaube, das liegt daran, dass...'" },
    ]
  },
  { id: "klausuren", emoji: "✍️", title: "Klausuren schreiben", color: "#ef4444",
    items: [
      { sub: "Woche vor der Klausur", body: "7 Tage: Themenübersicht erstellen · 5 Tage: Stoff strukturiert wiederholen · 3 Tage: Übungsaufgaben unter Zeitdruck · 1 Tag: Nur leicht wiederholen, früh schlafen (8h!)." },
      { sub: "In der Klausur", body: "1. Alles lesen (5–8 Min)\n2. Punkte pro Aufgabe → Zeitplan\n3. Mit der einfachsten Aufgabe beginnen\n4. Nie stecken bleiben – weitermachen\n5. Lösungsweg IMMER aufschreiben\n6. Letzte 10 Min: Alles nochmal lesen" },
    ]
  },
  { id: "essays", emoji: "📝", title: "Essays & Aufsätze", color: "#f59e0b",
    items: [
      { sub: "Englischer Essay (5-Paragraph)", body: "1. Introduction: Hook → Background → Thesis\n2–3. Body: Topic Sentence → Evidence → Explanation → Link\n4. Counter-Argument + Rebuttal\n5. Conclusion: Summary → Thesis neu → Ausblick" },
      { sub: "Linking Words", body: "Adding: furthermore · moreover · in addition\nContrasting: however · nevertheless · on the other hand\nCause/Effect: therefore · consequently · as a result\nConclusion: in conclusion · to sum up · overall" },
      { sub: "Deutscher Aufsatz", body: "Analyse: Einleitung (Autor/Titel/Thema) → Struktur → Sprache → Inhalt → Wirkung → Schluss\nErörterung: These → Pro/Contra → eigenes Urteil\nImmer: Behauptung → Beleg (Zeile!) → Deutung" },
    ]
  },
  { id: "regeln", emoji: "📌", title: "Die goldenen Regeln", color: "#ec4899",
    items: [
      { sub: "10 Regeln für Bestnoten", body: "1. Nie eine HA weglassen\n2. Jeden Tag wiederholen (10 Min reichen)\n3. Fragen sofort stellen\n4. Lehrer mögen dich – höflich & engagiert sein\n5. Schlaf ist kein Luxus (8h!)\n6. Handy = größter Feind → weg damit\n7. Lerngruppen nutzen (2–3 Personen)\n8. Fehler als Lernmaterial sehen\n9. Vorausplanen, nicht nacharbeiten\n10. Ziel > kurzfristiger Spaß" },
      { sub: "Was du NICHT tun solltest", body: "✗ Nacht vor Klausur durchlernen\n✗ Nur lesen ohne aktiv üben\n✗ Handy stumm auf dem Tisch\n✗ Auf Motivation warten statt Disziplin\n✗ Alle Fächer gleichzeitig lernen" },
    ]
  },
];

const RESOURCES = {
  "Biologie (LK)":       [{ n:"Biologie-Schule.de",     u:"https://www.biologie-schule.de" }, { n:"musstewissen Bio (YT)", u:"https://www.youtube.com/@musstewissenBiologie" }, { n:"Studyflix Bio",         u:"https://studyflix.de/biologie" }],
  "Englisch (LK)":       [{ n:"BBC Learning English",   u:"https://www.bbc.co.uk/learningenglish" }, { n:"British Council",       u:"https://learnenglish.britishcouncil.org" }, { n:"The Guardian",          u:"https://www.theguardian.com" }],
  "Deutsch":             [{ n:"Lektürehilfe.de",        u:"https://www.lektuere.com" }, { n:"Inhaltsangabe.de",       u:"https://www.inhaltsangabe.de" }, { n:"Schreibschule.de",      u:"https://www.schreibschule.de" }],
  "Mathematik":          [{ n:"Studyflix Mathe",        u:"https://studyflix.de/mathematik" }, { n:"Mathebibel.de",         u:"https://www.mathebibel.de" }, { n:"MatheMatik (YT)",       u:"https://www.youtube.com/@TheSimpleMaths" }],
  "Politik-Wirtschaft":  [{ n:"Bundeszentrale f. pol. Bildung", u:"https://www.bpb.de" }, { n:"Spiegel Politik",       u:"https://www.spiegel.de/politik" }],
  "Erdkunde":            [{ n:"Erdkunde-online.de",     u:"https://www.erdkunde-online.de" }, { n:"National Geographic",   u:"https://www.nationalgeographic.de" }],
  "Geschichte":          [{ n:"Zeitklicks.de",          u:"https://www.zeitklicks.de" }, { n:"Geschichte kompakt",    u:"https://www.geschichte-kompakt.de" }, { n:"LeMO (DHM)",            u:"https://www.dhm.de/lemo" }],
  "Sport":               [{ n:"Schulsport-Info.de",     u:"https://www.schulsport-info.de" }, { n:"Sportpädagogik",        u:"https://www.sportunterricht.de" }],
  "Darstellendes Spiel": [{ n:"Theater & Schule",       u:"https://www.theaterundschule.de" }, { n:"Bundesverband Theater", u:"https://www.bvts.de" }],
  "Seminarkurs":         [{ n:"Wissenschaftliches Schreiben", u:"https://www.schreibzentrum.de" }, { n:"Zitieren & Quellen",    u:"https://www.zitieren.de" }],
};

// ─── TABS ─────────────────────────────────────────────────────────────────────
const TABS = [
  { id: "dashboard", label: "Dashboard",   icon: "⌂" },
  { id: "noten",     label: "Noten",       icon: "★" },
  { id: "aufgaben",  label: "Aufgaben",    icon: "✓" },
  { id: "kalender",  label: "Kalender",    icon: "◈" },
  { id: "tracker",   label: "Lerntracker", icon: "◉" },
  { id: "ziele",     label: "Ziele",       icon: "◎" },
  { id: "guide",     label: "Guide",       icon: "◆" },
  { id: "ressourcen",label: "Ressourcen",  icon: "⊞" },
];

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function AbiturDashboard() {
  const [data, setData] = useState(loadData);
  const [tab, setTab] = useState("dashboard");
  const [mobileNav, setMobileNav] = useState(false);

  const update = useCallback((fn) => {
    setData(prev => {
      const next = fn(prev);
      saveData(next);
      return next;
    });
  }, []);

  // Derived stats
  const subjectAvgs = Object.fromEntries(
    SUBJECTS.map(s => [s, avg(data.grades[s] || [])])
  );
  const allGrades = Object.values(data.grades).flat();
  const overallAvg = avg(allGrades);

  const todayStr = new Date().toISOString().slice(0, 10);
  const upcomingTasks = (data.tasks || [])
    .filter(t => !t.done && t.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const totalLearnMins = (data.trackerEntries || []).reduce((s, e) => s + (e.minutes || 0), 0);
  const todayMins = (data.trackerEntries || [])
    .filter(e => e.date === todayStr)
    .reduce((s, e) => s + (e.minutes || 0), 0);

  const doneGoals = (data.goals || []).filter(g => g.done).length;

  const cs = {
    bg:       "#0a0f1e",
    surface:  "#111827",
    card:     "#1a2236",
    border:   "rgba(255,255,255,0.07)",
    text:     "#e2e8f0",
    muted:    "#64748b",
    accent:   "#6366f1",
    gold:     "#f59e0b",
  };

  const cardStyle = {
    background: cs.card,
    border: `1px solid ${cs.border}`,
    borderRadius: "14px",
    padding: "20px",
  };

  return (
    <div style={{ fontFamily: "'Palatino Linotype', 'Book Antiqua', Georgia, serif", background: cs.bg, minHeight: "100vh", color: cs.text, display: "flex", flexDirection: "column" }}>

      {/* TOP BAR */}
      <div style={{ background: cs.surface, borderBottom: `1px solid ${cs.border}`, padding: "0 20px", display: "flex", alignItems: "center", justifyContent: "space-between", height: "52px", position: "sticky", top: 0, zIndex: 200 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "20px" }}>🎓</span>
          <span style={{ fontWeight: "700", fontSize: "15px", letterSpacing: "0.5px" }}>Abitur <span style={{ color: cs.accent }}>2028</span></span>
        </div>
        {/* Desktop Tabs */}
        <div style={{ display: "flex", gap: "2px", overflowX: "auto" }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: "6px 12px", borderRadius: "8px", border: "none", cursor: "pointer", fontSize: "12px", fontFamily: "inherit", fontWeight: tab === t.id ? "700" : "400",
              background: tab === t.id ? cs.accent : "transparent",
              color: tab === t.id ? "#fff" : cs.muted,
              transition: "all .15s", whiteSpace: "nowrap"
            }}>{t.icon} {t.label}</button>
          ))}
        </div>
      </div>

      {/* CONTENT */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 16px", maxWidth: "900px", margin: "0 auto", width: "100%" }}>

        {/* ── DASHBOARD ── */}
        {tab === "dashboard" && (
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: "22px" }}>Guten Morgen 👋</h2>
            <p style={{ margin: "0 0 24px", color: cs.muted, fontSize: "13px" }}>{new Date().toLocaleDateString("de-DE", { weekday:"long", year:"numeric", month:"long", day:"numeric" })}</p>

            {/* Stats row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: "12px", marginBottom: "20px" }}>
              {[
                { label: "Gesamt∅", value: overallAvg !== null ? overallAvg.toFixed(1) + " P" : "–", sub: overallAvg !== null ? `Note ${ptsToGrade(overallAvg)}` : "Noch keine Noten", color: "#6366f1" },
                { label: "Heute gelernt", value: todayMins >= 60 ? `${Math.floor(todayMins/60)}h ${todayMins%60}m` : `${todayMins} Min`, sub: "Tagesziel: 120 Min", color: todayMins >= 120 ? "#22c55e" : "#f59e0b" },
                { label: "Gesamt gelernt", value: totalLearnMins >= 60 ? `${Math.floor(totalLearnMins/60)}h` : `${totalLearnMins}m`, sub: "Seit Beginn", color: "#14b8a6" },
                { label: "Ziele", value: `${doneGoals}/${(data.goals||[]).length}`, sub: "erreicht", color: "#ec4899" },
              ].map((s, i) => (
                <div key={i} style={{ ...cardStyle, borderLeft: `3px solid ${s.color}` }}>
                  <div style={{ fontSize: "11px", color: cs.muted, marginBottom: "6px", letterSpacing: "1px", textTransform: "uppercase" }}>{s.label}</div>
                  <div style={{ fontSize: "24px", fontWeight: "700", color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: "11px", color: cs.muted, marginTop: "4px" }}>{s.sub}</div>
                </div>
              ))}
            </div>

            {/* Two columns */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              {/* Upcoming */}
              <div style={cardStyle}>
                <div style={{ fontSize: "12px", color: cs.muted, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "14px" }}>📅 Anstehend</div>
                {upcomingTasks.length === 0
                  ? <div style={{ color: cs.muted, fontSize: "13px" }}>Nichts eingetragen – gut!</div>
                  : upcomingTasks.map(t => {
                    const daysUntil = Math.ceil((new Date(t.date) - new Date(todayStr)) / 86400000);
                    const urgent = daysUntil <= 2;
                    return (
                      <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${cs.border}` }}>
                        <div>
                          <div style={{ fontSize: "13px", fontWeight: "600" }}>{t.title}</div>
                          <div style={{ fontSize: "11px", color: SUBJECT_COLORS[t.subject] || cs.muted }}>{t.subject} · {t.type}</div>
                        </div>
                        <div style={{ fontSize: "11px", fontWeight: "700", color: urgent ? "#ef4444" : cs.muted, background: urgent ? "#ef444422" : cs.surface, padding: "3px 8px", borderRadius: "20px" }}>
                          {daysUntil === 0 ? "Heute!" : daysUntil === 1 ? "Morgen" : `${daysUntil}d`}
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* Subject overview */}
              <div style={cardStyle}>
                <div style={{ fontSize: "12px", color: cs.muted, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "14px" }}>★ Fächerübersicht</div>
                {SUBJECTS.slice(0, 6).map(s => {
                  const a = subjectAvgs[s];
                  const pct = a !== null ? (a / 15) * 100 : 0;
                  return (
                    <div key={s} style={{ marginBottom: "10px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
                        <span style={{ fontSize: "12px" }}>{s}</span>
                        <span style={{ fontSize: "12px", fontWeight: "700", color: SUBJECT_COLORS[s] }}>{a !== null ? `${a.toFixed(1)} P` : "–"}</span>
                      </div>
                      <div style={{ height: "4px", background: cs.border, borderRadius: "4px" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: SUBJECT_COLORS[s] || cs.accent, borderRadius: "4px", transition: "width .4s" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Today's tracker quick-add */}
            <QuickTracker data={data} update={update} todayStr={todayStr} cs={cs} cardStyle={cardStyle} />
          </div>
        )}

        {/* ── NOTEN ── */}
        {tab === "noten" && <NotenTab data={data} update={update} subjectAvgs={subjectAvgs} overallAvg={overallAvg} cs={cs} cardStyle={cardStyle} />}

        {/* ── AUFGABEN ── */}
        {tab === "aufgaben" && <AufgabenTab data={data} update={update} todayStr={todayStr} cs={cs} cardStyle={cardStyle} />}

        {/* ── KALENDER ── */}
        {tab === "kalender" && <KalenderTab data={data} cs={cs} cardStyle={cardStyle} />}

        {/* ── TRACKER ── */}
        {tab === "tracker" && <TrackerTab data={data} update={update} todayStr={todayStr} cs={cs} cardStyle={cardStyle} />}

        {/* ── ZIELE ── */}
        {tab === "ziele" && <ZieleTab data={data} update={update} cs={cs} cardStyle={cardStyle} />}

        {/* ── GUIDE ── */}
        {tab === "guide" && <GuideTab cs={cs} cardStyle={cardStyle} />}

        {/* ── RESSOURCEN ── */}
        {tab === "ressourcen" && <RessourcenTab cs={cs} cardStyle={cardStyle} />}

      </div>
    </div>
  );
}

// ─── QUICK TRACKER (dashboard) ────────────────────────────────────────────────
function QuickTracker({ data, update, todayStr, cs, cardStyle }) {
  const [subj, setSubj] = useState(SUBJECTS[0]);
  const [mins, setMins] = useState(30);
  const [note, setNote] = useState("");

  const add = () => {
    if (!mins) return;
    update(d => ({
      ...d,
      trackerEntries: [...(d.trackerEntries || []), { id: Date.now(), date: todayStr, subject: subj, minutes: Number(mins), note }]
    }));
    setNote("");
  };

  const sel = { background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: "8px", color: cs.text, padding: "8px 10px", fontSize: "13px", fontFamily: "inherit", width: "100%" };

  return (
    <div style={{ ...cardStyle, marginTop: "14px" }}>
      <div style={{ fontSize: "12px", color: cs.muted, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "14px" }}>◉ Heute gelernt eintragen</div>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 2fr auto", gap: "10px", alignItems: "end" }}>
        <div>
          <div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Fach</div>
          <select value={subj} onChange={e => setSubj(e.target.value)} style={sel}>
            {SUBJECTS.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Minuten</div>
          <input type="number" value={mins} onChange={e => setMins(e.target.value)} min="1" max="480" style={{ ...sel }} />
        </div>
        <div>
          <div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Notiz</div>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="Was hast du gemacht?" style={{ ...sel }} />
        </div>
        <button onClick={add} style={{ background: cs.accent, border: "none", borderRadius: "8px", color: "#fff", padding: "9px 18px", cursor: "pointer", fontFamily: "inherit", fontWeight: "700", fontSize: "14px" }}>+</button>
      </div>
    </div>
  );
}

// ─── NOTEN TAB ────────────────────────────────────────────────────────────────
function NotenTab({ data, update, subjectAvgs, overallAvg, cs, cardStyle }) {
  const [selected, setSelected] = useState(SUBJECTS[0]);
  const [input, setInput] = useState("");

  const addGrade = () => {
    const v = parseInt(input, 10);
    if (isNaN(v) || v < 0 || v > 15) return;
    update(d => ({ ...d, grades: { ...d.grades, [selected]: [...(d.grades[selected] || []), v] } }));
    setInput("");
  };

  const removeGrade = (subj, idx) => {
    update(d => ({ ...d, grades: { ...d.grades, [subj]: d.grades[subj].filter((_, i) => i !== idx) } }));
  };

  const inp = { background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: "8px", color: cs.text, padding: "8px 12px", fontSize: "14px", fontFamily: "inherit", width: "80px" };

  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontSize: "20px" }}>★ Noten & Punkte</h2>

      {/* Overall */}
      <div style={{ ...cardStyle, marginBottom: "20px", background: overallAvg && overallAvg >= 13 ? "rgba(99,102,241,0.15)" : cs.card, borderColor: overallAvg && overallAvg >= 13 ? "#6366f1" : cs.border }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: "12px", color: cs.muted, letterSpacing: "1px", textTransform: "uppercase" }}>Gesamtdurchschnitt</div>
            <div style={{ fontSize: "36px", fontWeight: "700", color: "#6366f1", marginTop: "4px" }}>
              {overallAvg !== null ? overallAvg.toFixed(1) : "–"} <span style={{ fontSize: "16px", color: cs.muted }}>Punkte</span>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "12px", color: cs.muted }}>entspricht Note</div>
            <div style={{ fontSize: "48px", fontWeight: "900", color: overallAvg && overallAvg >= 13 ? "#22c55e" : cs.muted }}>{overallAvg !== null ? ptsToGrade(overallAvg) : "–"}</div>
          </div>
        </div>
        <div style={{ marginTop: "12px", height: "6px", background: cs.border, borderRadius: "6px" }}>
          <div style={{ height: "100%", width: overallAvg ? `${(overallAvg / 15) * 100}%` : "0%", background: "linear-gradient(90deg, #6366f1, #a78bfa)", borderRadius: "6px", transition: "width .5s" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: cs.muted, marginTop: "4px" }}>
          <span>0 (Note 6)</span><span>7 (Note 4)</span><span>11 (Note 2)</span><span>15 (Note 1+)</span>
        </div>
      </div>

      {/* Add grade */}
      <div style={{ ...cardStyle, marginBottom: "20px" }}>
        <div style={{ fontSize: "12px", color: cs.muted, marginBottom: "12px", textTransform: "uppercase", letterSpacing: "1px" }}>Note hinzufügen</div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <select value={selected} onChange={e => setSelected(e.target.value)} style={{ ...inp, width: "auto", flex: 1 }}>
            {SUBJECTS.map(s => <option key={s}>{s}</option>)}
          </select>
          <input type="number" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addGrade()} placeholder="0–15" min="0" max="15" style={inp} />
          <button onClick={addGrade} style={{ background: "#6366f1", border: "none", borderRadius: "8px", color: "#fff", padding: "9px 20px", cursor: "pointer", fontFamily: "inherit", fontWeight: "700" }}>Eintragen</button>
        </div>
      </div>

      {/* Subject cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: "12px" }}>
        {SUBJECTS.map(s => {
          const grades = data.grades[s] || [];
          const a = subjectAvgs[s];
          const color = SUBJECT_COLORS[s];
          return (
            <div key={s} style={{ ...cardStyle, borderLeft: `3px solid ${color}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <div style={{ fontSize: "13px", fontWeight: "700" }}>{s}</div>
                <div style={{ fontSize: "18px", fontWeight: "900", color }}>{a !== null ? a.toFixed(1) : "–"}</div>
              </div>
              {grades.length > 0 ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {grades.map((g, i) => (
                    <span key={i} onClick={() => removeGrade(s, i)} title="Klicken zum Entfernen" style={{ cursor: "pointer", background: `${color}22`, color, border: `1px solid ${color}55`, borderRadius: "6px", padding: "3px 10px", fontSize: "13px", fontWeight: "700" }}>{g}</span>
                  ))}
                </div>
              ) : <div style={{ fontSize: "12px", color: cs.muted }}>Noch keine Punkte eingetragen</div>}
              {a !== null && (
                <div style={{ marginTop: "10px", height: "3px", background: cs.border, borderRadius: "3px" }}>
                  <div style={{ height: "100%", width: `${(a / 15) * 100}%`, background: color, borderRadius: "3px" }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── AUFGABEN TAB ─────────────────────────────────────────────────────────────
function AufgabenTab({ data, update, todayStr, cs, cardStyle }) {
  const [form, setForm] = useState({ type: "Hausaufgabe", subject: SUBJECTS[0], title: "", date: todayStr });
  const [filter, setFilter] = useState("alle");

  const tasks = data.tasks || [];

  const add = () => {
    if (!form.title || !form.date) return;
    update(d => ({ ...d, tasks: [...(d.tasks || []), { id: Date.now(), ...form, done: false }] }));
    setForm(f => ({ ...f, title: "", date: todayStr }));
  };

  const toggle = (id) => update(d => ({ ...d, tasks: d.tasks.map(t => t.id === id ? { ...t, done: !t.done } : t) }));
  const remove = (id) => update(d => ({ ...d, tasks: d.tasks.filter(t => t.id !== id) }));

  const filtered = tasks
    .filter(t => filter === "alle" || (filter === "offen" && !t.done) || (filter === "erledigt" && t.done) || t.type === filter)
    .sort((a, b) => a.date.localeCompare(b.date));

  const inp = { background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: "8px", color: cs.text, padding: "8px 10px", fontSize: "13px", fontFamily: "inherit" };

  const TYPE_COLORS = { "Hausaufgabe": "#22c55e", "Klausur": "#ef4444", "Vortrag": "#f59e0b", "Projekt": "#8b5cf6", "Test": "#3b82f6" };

  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontSize: "20px" }}>✓ Aufgaben & Termine</h2>

      {/* Add form */}
      <div style={{ ...cardStyle, marginBottom: "20px" }}>
        <div style={{ fontSize: "12px", color: cs.muted, marginBottom: "12px", textTransform: "uppercase", letterSpacing: "1px" }}>Neue Aufgabe</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 2fr 1fr", gap: "10px", alignItems: "end" }}>
          <div>
            <div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Typ</div>
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} style={{ ...inp, width: "100%" }}>
              {TASK_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Fach</div>
            <select value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} style={{ ...inp, width: "100%" }}>
              {SUBJECTS.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Beschreibung</div>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} onKeyDown={e => e.key === "Enter" && add()} placeholder="z.B. Analysis S.45 Aufg. 3" style={{ ...inp, width: "100%" }} />
          </div>
          <div>
            <div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Datum</div>
            <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} style={{ ...inp, width: "100%" }} />
          </div>
        </div>
        <button onClick={add} style={{ marginTop: "12px", background: cs.accent, border: "none", borderRadius: "8px", color: "#fff", padding: "9px 24px", cursor: "pointer", fontFamily: "inherit", fontWeight: "700" }}>+ Hinzufügen</button>
      </div>

      {/* Filter */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap" }}>
        {["alle", "offen", "erledigt", ...TASK_TYPES].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding: "5px 12px", borderRadius: "20px", border: `1px solid ${filter === f ? cs.accent : cs.border}`, background: filter === f ? `${cs.accent}22` : "transparent", color: filter === f ? cs.text : cs.muted, cursor: "pointer", fontSize: "12px", fontFamily: "inherit" }}>{f}</button>
        ))}
      </div>

      {/* List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {filtered.length === 0 && <div style={{ color: cs.muted, fontSize: "14px", padding: "20px 0" }}>Keine Aufgaben gefunden 🎉</div>}
        {filtered.map(t => {
          const daysUntil = Math.ceil((new Date(t.date) - new Date(todayStr)) / 86400000);
          const urgent = !t.done && daysUntil <= 2;
          const typeColor = TYPE_COLORS[t.type] || cs.accent;
          return (
            <div key={t.id} style={{ ...cardStyle, display: "flex", alignItems: "center", gap: "12px", opacity: t.done ? 0.5 : 1, borderLeft: `3px solid ${t.done ? cs.border : typeColor}`, padding: "14px 16px" }}>
              <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} style={{ width: "18px", height: "18px", cursor: "pointer", accentColor: cs.accent, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "14px", fontWeight: "600", textDecoration: t.done ? "line-through" : "none" }}>{t.title}</div>
                <div style={{ fontSize: "11px", color: SUBJECT_COLORS[t.subject] || cs.muted, marginTop: "2px" }}>{t.subject}</div>
              </div>
              <span style={{ fontSize: "11px", background: `${typeColor}22`, color: typeColor, padding: "3px 8px", borderRadius: "20px", fontWeight: "700", flexShrink: 0 }}>{t.type}</span>
              <span style={{ fontSize: "11px", color: urgent ? "#ef4444" : cs.muted, fontWeight: urgent ? "700" : "400", flexShrink: 0 }}>
                {t.date === todayStr ? "Heute" : daysUntil < 0 ? "Überfällig" : `${t.date.slice(8)}.${t.date.slice(5, 7)}.`}
              </span>
              <button onClick={() => remove(t.id)} style={{ background: "none", border: "none", color: cs.muted, cursor: "pointer", fontSize: "16px", padding: "0 4px", flexShrink: 0 }}>×</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── KALENDER TAB ─────────────────────────────────────────────────────────────
function KalenderTab({ data, cs, cardStyle }) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const tasks = data.tasks || [];
  const TYPE_COLORS = { "Hausaufgabe": "#22c55e", "Klausur": "#ef4444", "Vortrag": "#f59e0b", "Projekt": "#8b5cf6", "Test": "#3b82f6" };

  const getTasksForDay = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return tasks.filter(t => t.date === dateStr);
  };

  const [selectedDay, setSelectedDay] = useState(null);
  const selectedDateStr = selectedDay ? `${year}-${String(month + 1).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}` : null;
  const selectedTasks = selectedDateStr ? tasks.filter(t => t.date === selectedDateStr) : [];

  const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const MONTH_NAMES = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontSize: "20px" }}>◈ Kalender</h2>

      <div style={{ ...cardStyle }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <button onClick={prevMonth} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: "8px", color: cs.text, padding: "6px 14px", cursor: "pointer", fontSize: "16px" }}>‹</button>
          <div style={{ fontWeight: "700", fontSize: "18px" }}>{MONTH_NAMES[month]} {year}</div>
          <button onClick={nextMonth} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: "8px", color: cs.text, padding: "6px 14px", cursor: "pointer", fontSize: "16px" }}>›</button>
        </div>

        {/* Weekday headers */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "4px", marginBottom: "8px" }}>
          {WEEKDAYS.map(w => <div key={w} style={{ textAlign: "center", fontSize: "11px", color: cs.muted, fontWeight: "700", letterSpacing: "1px" }}>{w}</div>)}
        </div>

        {/* Days */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "4px" }}>
          {cells.map((day, i) => {
            if (!day) return <div key={i} />;
            const dayTasks = getTasksForDay(day);
            const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
            const isSelected = day === selectedDay;
            return (
              <div key={i} onClick={() => setSelectedDay(day === selectedDay ? null : day)} style={{
                minHeight: "52px", padding: "6px", borderRadius: "8px", cursor: "pointer",
                background: isSelected ? `${cs.accent}33` : isToday ? `${cs.accent}15` : cs.surface,
                border: `1px solid ${isSelected ? cs.accent : isToday ? `${cs.accent}66` : cs.border}`,
                transition: "all .15s"
              }}>
                <div style={{ fontSize: "13px", fontWeight: isToday ? "700" : "400", color: isToday ? cs.accent : cs.text, marginBottom: "3px" }}>{day}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "2px" }}>
                  {dayTasks.slice(0, 3).map(t => (
                    <div key={t.id} style={{ width: "8px", height: "8px", borderRadius: "50%", background: TYPE_COLORS[t.type] || cs.accent, flexShrink: 0 }} title={t.title} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected day detail */}
      {selectedDay && (
        <div style={{ ...cardStyle, marginTop: "14px" }}>
          <div style={{ fontWeight: "700", marginBottom: "12px" }}>
            {selectedDay}. {MONTH_NAMES[month]}
            {selectedTasks.length === 0 && <span style={{ color: cs.muted, fontWeight: "400", fontSize: "13px" }}> – Kein Eintrag</span>}
          </div>
          {selectedTasks.map(t => (
            <div key={t.id} style={{ display: "flex", gap: "12px", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${cs.border}` }}>
              <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: TYPE_COLORS[t.type] || cs.accent, flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: "14px", fontWeight: "600" }}>{t.title}</div>
                <div style={{ fontSize: "11px", color: cs.muted }}>{t.subject} · {t.type}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Legend */}
      <div style={{ ...cardStyle, marginTop: "14px", display: "flex", gap: "16px", flexWrap: "wrap" }}>
        {Object.entries(TYPE_COLORS).map(([type, color]) => (
          <div key={type} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: color }} />
            <span style={{ fontSize: "12px", color: cs.muted }}>{type}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── TRACKER TAB ──────────────────────────────────────────────────────────────
function TrackerTab({ data, update, todayStr, cs, cardStyle }) {
  const [subj, setSubj] = useState(SUBJECTS[0]);
  const [mins, setMins] = useState(60);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(todayStr);

  const entries = data.trackerEntries || [];

  const add = () => {
    if (!mins) return;
    update(d => ({ ...d, trackerEntries: [...(d.trackerEntries || []), { id: Date.now(), date, subject: subj, minutes: Number(mins), note }] }));
    setNote(""); setMins(60);
  };

  const remove = (id) => update(d => ({ ...d, trackerEntries: d.trackerEntries.filter(e => e.id !== id) }));

  // Stats per subject
  const subjectMins = Object.fromEntries(SUBJECTS.map(s => [s, entries.filter(e => e.subject === s).reduce((a, e) => a + e.minutes, 0)]));
  const totalMins = entries.reduce((a, e) => a + e.minutes, 0);

  // Last 7 days
  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0, 10);
    const m = entries.filter(e => e.date === ds).reduce((a, e) => a + e.minutes, 0);
    last7.push({ date: ds, label: d.toLocaleDateString("de-DE", { weekday: "short" }), minutes: m });
  }
  const maxMins = Math.max(...last7.map(d => d.minutes), 120);

  const inp = { background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: "8px", color: cs.text, padding: "8px 10px", fontSize: "13px", fontFamily: "inherit", width: "100%" };

  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontSize: "20px" }}>◉ Lerntracker</h2>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", marginBottom: "20px" }}>
        {[
          { label: "Gesamt", value: `${Math.floor(totalMins / 60)}h ${totalMins % 60}m`, color: "#6366f1" },
          { label: "Heute", value: (() => { const m = entries.filter(e => e.date === todayStr).reduce((a, e) => a + e.minutes, 0); return m >= 60 ? `${Math.floor(m/60)}h ${m%60}m` : `${m}m`; })(), color: "#22c55e" },
          { label: "Einträge", value: entries.length, color: "#f59e0b" },
        ].map((s, i) => (
          <div key={i} style={{ ...cardStyle, textAlign: "center" }}>
            <div style={{ fontSize: "11px", color: cs.muted, textTransform: "uppercase", letterSpacing: "1px" }}>{s.label}</div>
            <div style={{ fontSize: "28px", fontWeight: "700", color: s.color, marginTop: "6px" }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* 7-day chart */}
      <div style={{ ...cardStyle, marginBottom: "20px" }}>
        <div style={{ fontSize: "12px", color: cs.muted, textTransform: "uppercase", letterSpacing: "1px", marginBottom: "16px" }}>Letzte 7 Tage</div>
        <div style={{ display: "flex", gap: "8px", alignItems: "flex-end", height: "80px" }}>
          {last7.map((d, i) => {
            const pct = maxMins > 0 ? (d.minutes / maxMins) * 100 : 0;
            const isToday = d.date === todayStr;
            const reached = d.minutes >= 120;
            return (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                <div style={{ fontSize: "10px", color: cs.muted }}>{d.minutes > 0 ? `${Math.round(d.minutes/60*10)/10}h` : ""}</div>
                <div style={{ width: "100%", height: "60px", display: "flex", alignItems: "flex-end" }}>
                  <div style={{ width: "100%", height: `${Math.max(pct, d.minutes > 0 ? 5 : 0)}%`, background: reached ? "#22c55e" : isToday ? cs.accent : "#334155", borderRadius: "4px 4px 0 0", transition: "height .4s" }} />
                </div>
                <div style={{ fontSize: "10px", color: isToday ? cs.accent : cs.muted, fontWeight: isToday ? "700" : "400" }}>{d.label}</div>
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: "11px", color: cs.muted, marginTop: "8px" }}>🟢 Tagesziel (2h) erreicht · <span style={{ color: cs.accent }}>■</span> heute</div>
      </div>

      {/* Add entry */}
      <div style={{ ...cardStyle, marginBottom: "20px" }}>
        <div style={{ fontSize: "12px", color: cs.muted, marginBottom: "12px", textTransform: "uppercase", letterSpacing: "1px" }}>Lernsession eintragen</div>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 2fr auto", gap: "10px", alignItems: "end" }}>
          <div><div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Fach</div><select value={subj} onChange={e => setSubj(e.target.value)} style={inp}>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select></div>
          <div><div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Minuten</div><input type="number" value={mins} onChange={e => setMins(e.target.value)} style={inp} /></div>
          <div><div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Datum</div><input type="date" value={date} onChange={e => setDate(e.target.value)} style={inp} /></div>
          <div><div style={{ fontSize: "11px", color: cs.muted, marginBottom: "4px" }}>Was gemacht?</div><input value={note} onChange={e => setNote(e.target.value)} placeholder="z.B. Analysis Kapitel 1" style={inp} /></div>
          <button onClick={add} style={{ background: cs.accent, border: "none", borderRadius: "8px", color: "#fff", padding: "9px 16px", cursor: "pointer", fontFamily: "inherit", fontWeight: "700", fontSize: "14px" }}>+</button>
        </div>
      </div>

      {/* Subject breakdown */}
      <div style={{ ...cardStyle, marginBottom: "20px" }}>
        <div style={{ fontSize: "12px", color: cs.muted, textTransform: "uppercase", letterSpacing: "1px", marginBottom: "14px" }}>Zeit pro Fach</div>
        {SUBJECTS.filter(s => subjectMins[s] > 0).sort((a, b) => subjectMins[b] - subjectMins[a]).map(s => {
          const m = subjectMins[s];
          const pct = totalMins > 0 ? (m / totalMins) * 100 : 0;
          return (
            <div key={s} style={{ marginBottom: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
                <span style={{ fontSize: "12px" }}>{s}</span>
                <span style={{ fontSize: "12px", color: SUBJECT_COLORS[s] }}>{Math.floor(m / 60)}h {m % 60}m</span>
              </div>
              <div style={{ height: "5px", background: cs.border, borderRadius: "5px" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: SUBJECT_COLORS[s], borderRadius: "5px" }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent entries */}
      <div style={cardStyle}>
        <div style={{ fontSize: "12px", color: cs.muted, textTransform: "uppercase", letterSpacing: "1px", marginBottom: "14px" }}>Letzte Einträge</div>
        {[...entries].reverse().slice(0, 15).map(e => (
          <div key={e.id} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "8px 0", borderBottom: `1px solid ${cs.border}` }}>
            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: SUBJECT_COLORS[e.subject] || cs.accent, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "13px" }}>{e.subject} {e.note && <span style={{ color: cs.muted }}>– {e.note}</span>}</div>
              <div style={{ fontSize: "11px", color: cs.muted }}>{e.date}</div>
            </div>
            <div style={{ fontSize: "13px", fontWeight: "700", color: cs.accent }}>{e.minutes} Min</div>
            <button onClick={() => remove(e.id)} style={{ background: "none", border: "none", color: cs.muted, cursor: "pointer", fontSize: "16px" }}>×</button>
          </div>
        ))}
        {entries.length === 0 && <div style={{ color: cs.muted, fontSize: "13px" }}>Noch keine Einträge</div>}
      </div>
    </div>
  );
}

// ─── ZIELE TAB ────────────────────────────────────────────────────────────────
function ZieleTab({ data, update, cs, cardStyle }) {
  const [input, setInput] = useState("");
  const goals = data.goals || [];

  const add = () => {
    if (!input.trim()) return;
    update(d => ({ ...d, goals: [...(d.goals || []), { id: Date.now(), text: input.trim(), done: false }] }));
    setInput("");
  };
  const toggle = (id) => update(d => ({ ...d, goals: d.goals.map(g => g.id === id ? { ...g, done: !g.done } : g) }));
  const remove = (id) => update(d => ({ ...d, goals: d.goals.filter(g => g.id !== id) }));

  const done = goals.filter(g => g.done).length;
  const pct = goals.length ? (done / goals.length) * 100 : 0;

  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontSize: "20px" }}>◎ Ziele</h2>

      <div style={{ ...cardStyle, marginBottom: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
          <span style={{ fontSize: "14px" }}>Fortschritt: <strong style={{ color: "#6366f1" }}>{done} / {goals.length}</strong></span>
          <span style={{ fontSize: "14px", color: pct === 100 ? "#22c55e" : cs.muted }}>{Math.round(pct)}%</span>
        </div>
        <div style={{ height: "8px", background: cs.border, borderRadius: "8px" }}>
          <div style={{ height: "100%", width: `${pct}%`, background: "linear-gradient(90deg, #6366f1, #22c55e)", borderRadius: "8px", transition: "width .4s" }} />
        </div>
      </div>

      {/* Add */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && add()} placeholder="Neues Ziel hinzufügen..." style={{ flex: 1, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: "8px", color: cs.text, padding: "10px 14px", fontSize: "14px", fontFamily: "inherit" }} />
        <button onClick={add} style={{ background: cs.accent, border: "none", borderRadius: "8px", color: "#fff", padding: "10px 20px", cursor: "pointer", fontFamily: "inherit", fontWeight: "700" }}>+ Ziel</button>
      </div>

      {/* Goals */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {goals.map(g => (
          <div key={g.id} style={{ ...cardStyle, display: "flex", alignItems: "center", gap: "14px", padding: "14px 16px", borderLeft: `3px solid ${g.done ? "#22c55e" : cs.accent}`, opacity: g.done ? 0.6 : 1 }}>
            <input type="checkbox" checked={g.done} onChange={() => toggle(g.id)} style={{ width: "18px", height: "18px", cursor: "pointer", accentColor: "#22c55e", flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: "14px", textDecoration: g.done ? "line-through" : "none" }}>{g.text}</span>
            {g.done && <span style={{ fontSize: "18px" }}>✨</span>}
            <button onClick={() => remove(g.id)} style={{ background: "none", border: "none", color: cs.muted, cursor: "pointer", fontSize: "16px" }}>×</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── GUIDE TAB ────────────────────────────────────────────────────────────────
function GuideTab({ cs, cardStyle }) {
  const [activeSection, setActiveSection] = useState(GUIDE_SECTIONS[0].id);
  const [expanded, setExpanded] = useState({});
  const sec = GUIDE_SECTIONS.find(s => s.id === activeSection);

  return (
    <div>
      <h2 style={{ margin: "0 0 16px", fontSize: "20px" }}>◆ Abitur-Guide</h2>

      {/* Section nav */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "20px" }}>
        {GUIDE_SECTIONS.map(s => (
          <button key={s.id} onClick={() => setActiveSection(s.id)} style={{ padding: "7px 14px", borderRadius: "20px", border: `1px solid ${activeSection === s.id ? s.color : cs.border}`, background: activeSection === s.id ? `${s.color}22` : "transparent", color: activeSection === s.id ? "#fff" : cs.muted, cursor: "pointer", fontSize: "12px", fontFamily: "inherit", fontWeight: activeSection === s.id ? "700" : "400" }}>
            {s.emoji} {s.title}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {sec.items.map((item, i) => {
          const key = `${activeSection}-${i}`;
          const open = expanded[key] !== false;
          return (
            <div key={key} style={{ ...cardStyle, borderLeft: `3px solid ${sec.color}`, padding: 0, overflow: "hidden" }}>
              <button onClick={() => setExpanded(e => ({ ...e, [key]: !open }))} style={{ width: "100%", padding: "14px 16px", background: open ? `${sec.color}10` : "transparent", border: "none", color: cs.text, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: "inherit", fontSize: "14px", fontWeight: "700", textAlign: "left" }}>
                <span style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  <span style={{ width: "22px", height: "22px", borderRadius: "50%", background: sec.color, color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: "700", flexShrink: 0 }}>{i + 1}</span>
                  {item.sub}
                </span>
                <span style={{ color: sec.color }}>{open ? "▲" : "▼"}</span>
              </button>
              {open && (
                <div style={{ padding: "0 16px 16px", borderTop: `1px solid ${sec.color}22` }}>
                  {item.body.split("\n").map((line, li) => {
                    if (!line.trim()) return <br key={li} />;
                    const isArrow = line.startsWith("→") || line.startsWith("•");
                    const isCross = line.startsWith("✗");
                    const isNum = /^\d+\./.test(line);
                    return (
                      <div key={li} style={{ display: "flex", gap: "8px", marginBottom: "4px" }}>
                        {(isArrow || isCross) && <span style={{ color: isCross ? "#ef4444" : sec.color, flexShrink: 0, marginTop: "2px" }}>{isCross ? "✗" : "→"}</span>}
                        <p style={{ margin: "4px 0", fontSize: "13px", color: isNum ? sec.color : "#cbd5e1", lineHeight: "1.7", fontWeight: isNum ? "600" : "400" }}>
                          {isArrow ? line.slice(1).trim() : isCross ? line.slice(1).trim() : line}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── RESSOURCEN TAB ───────────────────────────────────────────────────────────
function RessourcenTab({ cs, cardStyle }) {
  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontSize: "20px" }}>⊞ Ressourcen</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: "12px" }}>
        {SUBJECTS.map(s => (
          <div key={s} style={{ ...cardStyle, borderTop: `3px solid ${SUBJECT_COLORS[s]}` }}>
            <div style={{ fontWeight: "700", fontSize: "14px", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: SUBJECT_COLORS[s], display: "inline-block" }} />
              {s}
            </div>
            {(RESOURCES[s] || []).map((r, i) => (
              <a key={i} href={r.u} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 0", borderBottom: i < RESOURCES[s].length - 1 ? `1px solid ${cs.border}` : "none", color: SUBJECT_COLORS[s], fontSize: "13px", textDecoration: "none" }}>
                <span style={{ fontSize: "16px" }}>↗</span>
                {r.n}
              </a>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
