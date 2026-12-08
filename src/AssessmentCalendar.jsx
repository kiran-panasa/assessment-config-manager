import { useState, useEffect, useMemo, useCallback } from "react";
import { getBookingsForDateRange, getSessionsForDateRange } from "./api/firestore";
import { api } from "./api/client";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAY_LABELS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

// NOT d.toISOString().slice(0,10) — that converts to UTC first, and in any
// timezone ahead of UTC (e.g. IST, +5:30) a local-midnight Date always rolls
// back to the previous day once converted, silently shifting every lookup
// key, the fetch range, and the "today" highlight by one full day.
function isoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function endOfMonth(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }

// Mon-first 7-column grid, including leading/trailing days from adjacent
// months so every row is full — those cells render dimmed and read-only.
function buildMonthGrid(monthCursor) {
  const first = startOfMonth(monthCursor);
  const last = endOfMonth(monthCursor);
  const leadingBlanks = (first.getDay() + 6) % 7; // Mon=0 ... Sun=6
  const cells = [];
  for (let i = 0; i < leadingBlanks; i++) {
    const d = new Date(first); d.setDate(d.getDate() - (leadingBlanks - i));
    cells.push({ date: d, inMonth: false });
  }
  for (let day = 1; day <= last.getDate(); day++) {
    cells.push({ date: new Date(first.getFullYear(), first.getMonth(), day), inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const d = new Date(cells[cells.length - 1].date); d.setDate(d.getDate() + 1);
    cells.push({ date: d, inMonth: false });
  }
  return cells;
}

export default function AssessmentCalendar({ S, showToast }) {
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));
  const [bookingRows, setBookingRows] = useState([]);
  const [examSessions, setExamSessions] = useState([]);
  const [dbRangeRows, setDbRangeRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (month) => {
    setLoading(true);
    try {
      const from = isoDate(startOfMonth(month));
      const to = isoDate(endOfMonth(month));
      const [bookings, sessions, dbRange] = await Promise.all([
        getBookingsForDateRange(from, to),
        getSessionsForDateRange(from, to),
        // Live Postgres query — bookings for a date only land in Firestore
        // once someone fetches/saves that date, so without this, future
        // (and any not-yet-synced) dates would show no bookings at all.
        api.get(`/api/bookings/fetch-db-range?from=${from}&to=${to}`).catch(() => null),
      ]);
      setBookingRows(bookings || []);
      setExamSessions(sessions || []);
      setDbRangeRows(dbRange?.rows || []);
    } catch (err) {
      showToast(err.message || "Failed to load calendar data.", "error");
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => { load(monthCursor); }, [monthCursor, load]);

  const statsByDate = useMemo(() => {
    const map = new Map();
    const get = (date) => {
      if (!map.has(date)) map.set(date, { colleges: new Set(), bookings: 0, sessions: 0, published: 0, toPublish: 0 });
      return map.get(date);
    };
    const syncedDates = new Set();
    bookingRows.forEach(r => {
      if (!r.contestDate) return;
      syncedDates.add(r.contestDate);
      const s = get(r.contestDate);
      s.bookings++;
      if (r.campus) s.colleges.add(r.campus);
    });
    examSessions.forEach(s => {
      if (!s.dateOfAssessment) return;
      const stat = get(s.dateOfAssessment);
      stat.sessions++;
      if (s.publishStatus === "published") stat.published++;
      else stat.toPublish++;
    });
    // Fill in dates nobody has synced into Firestore yet (typically future
    // ones) straight from the live DB counts, so they aren't blank.
    dbRangeRows.forEach(r => {
      const date = r.contest_date;
      if (!date || syncedDates.has(date)) return;
      const stat = get(date);
      stat.bookings += Number(r.cnt) || 0;
      if (r.campus) stat.colleges.add(r.campus);
    });
    return map;
  }, [bookingRows, examSessions, dbRangeRows]);

  const grid = useMemo(() => buildMonthGrid(monthCursor), [monthCursor]);
  const todayIso = isoDate(new Date());

  const statLine = (label, value, color) => (
    <div style={{ fontSize: 10.5, color, fontFamily: "'DM Mono', monospace", lineHeight: 1.5 }}>
      {label}: <strong>{value}</strong>
    </div>
  );

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      <div style={S.header}>
        <span style={S.headerTitle}>Assessment Calendar</span>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, paddingBottom: 18, paddingTop: 18 }}>
          <button onClick={() => setMonthCursor(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
            style={{ ...S.btn("secondary"), padding: "6px 12px", fontSize: 12 }}>‹ Prev</button>
          <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: 14, color: "#0f172a", minWidth: 140, textAlign: "center" }}>
            {MONTH_NAMES[monthCursor.getMonth()]} {monthCursor.getFullYear()}
          </span>
          <button onClick={() => setMonthCursor(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
            style={{ ...S.btn("secondary"), padding: "6px 12px", fontSize: 12 }}>Next ›</button>
        </div>
      </div>

      <div style={S.body}>
        {loading ? (
          <div style={{ padding: "80px 0", textAlign: "center", color: "#94a3b8", fontFamily: "'Inter', sans-serif", fontSize: 14 }}>Loading…</div>
        ) : (
          <div style={S.card}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 1, background: "#e2e8f0", border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden" }}>
              {WEEKDAY_LABELS.map(w => (
                <div key={w} style={{ background: "#f8fafc", padding: "8px 0", textAlign: "center", fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: 11, color: "#94a3b8", letterSpacing: "0.06em" }}>
                  {w}
                </div>
              ))}
              {grid.map(({ date, inMonth }) => {
                const iso = isoDate(date);
                const stat = statsByDate.get(iso);
                const isToday = iso === todayIso;
                const collegeNames = stat ? [...stat.colleges].sort() : [];
                return (
                  <div key={iso} style={{
                    background: "#fff", minHeight: 108, padding: "8px 10px",
                    opacity: inMonth ? 1 : 0.4,
                    outline: isToday ? "2px solid #00c896" : "none", outlineOffset: -2,
                  }}>
                    <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: 12, color: inMonth ? "#0f172a" : "#94a3b8", marginBottom: 6 }}>
                      {date.getDate()}
                    </div>
                    {stat && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                        {collegeNames.length > 0 && (
                          <div style={{ marginBottom: 4 }}>
                            <div style={{ fontSize: 10.5, color: "#7c3aed", fontFamily: "'DM Mono', monospace", lineHeight: 1.5 }}>Colleges:</div>
                            {collegeNames.map((name, i) => (
                              <div key={name} style={{ fontSize: 10.5, color: "#7c3aed", fontFamily: "'DM Mono', monospace", lineHeight: 1.6, wordBreak: "break-word" }}>
                                {i + 1}. {name}
                              </div>
                            ))}
                          </div>
                        )}
                        {stat.bookings > 0 && statLine("Bookings", stat.bookings, "#3b82f6")}
                        {stat.sessions > 0 && statLine("Sessions", stat.sessions, "#64748b")}
                        {stat.published > 0 && statLine("Published", stat.published, "#00c896")}
                        {stat.toPublish > 0 && statLine("To Publish", stat.toPublish, "#f5a623")}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
