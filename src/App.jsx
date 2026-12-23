import { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "./firebase";
import { AuthProvider, useAuth } from "./AuthContext";
import { DataProvider } from "./DataContext";

import { S, css } from "./styles";
import LoginPage  from "./LoginPage";
import PendingPage from "./PendingPage";

const AssessmentsPage   = lazy(() => import("./AssessmentsPage"));
const StudentBookings   = lazy(() => import("./StudentBookings"));
const CreateAssessments = lazy(() => import("./CreateAssessments"));
const InvitedStudents   = lazy(() => import("./InvitedStudents"));
const AdminPanel        = lazy(() => import("./AdminPanel"));
const AboutPage         = lazy(() => import("./AboutPage"));
const AssessmentCalendar = lazy(() => import("./AssessmentCalendar"));

// ── Sub-components ────────────────────────────────────────────────────────────

function Toast({ id, message, type, onDone }) {
  useEffect(() => { const t=setTimeout(()=>onDone(id),2200); return ()=>clearTimeout(t); },[id,onDone]);
  return <div style={{ background:type==="error"?"#ef4444":"#00c896",color:"#fff",padding:"12px 20px",borderRadius:12,fontFamily:"'Inter',sans-serif",fontSize:13,fontWeight:500,lineHeight:1.4,maxWidth:"min(420px, calc(100vw - 32px))",boxShadow:"0 8px 28px rgba(15,23,42,0.18)",animation:"slideUp 0.25s ease",pointerEvents:"none" }}>{message}</div>;
}

const IconMenu = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>);
const IconLock = () => (<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>);
const IconSignOut = () => (<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>);

const IconAssessment = ({ color }) => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>);
const IconBookings    = ({ color }) => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>);
const IconCreate      = ({ color }) => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>);
const IconInvited     = ({ color }) => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>);
const IconAdmin       = ({ color }) => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>);
const IconAbout       = ({ color }) => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>);
const IconCalendar    = ({ color }) => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="14" x2="8" y2="14"/><line x1="12" y1="14" x2="12" y2="14"/><line x1="16" y1="14" x2="16" y2="14"/></svg>);

// ── Route guard ───────────────────────────────────────────────────────────────

function ProtectedRoute({ allowed, fallback = "/", children }) {
  return allowed ? children : <Navigate to={fallback} replace />;
}

// ── AppShell — Layout + Route rendering ───────────────────────────────────────

function AppShell() {
  const { currentUser, userProfile, allowedPages, authLoading } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [toasts, setToasts] = useState([]);
  const [navOpen, setNavOpen] = useState(false); // mobile slide-over menu (visual only)
  useEffect(() => { setNavOpen(false); }, [location.pathname]);

  // Once signed in and idle, download the other pages' code in the background so
  // clicking a sidebar item switches instantly instead of waiting on a download.
  useEffect(() => {
    if (userProfile?.status !== "active") return;
    const warm = () => [
      () => import("./AssessmentCalendar"), () => import("./AssessmentsPage"), () => import("./StudentBookings"),
      () => import("./CreateAssessments"), () => import("./InvitedStudents"), () => import("./AdminPanel"), () => import("./AboutPage"),
    ].forEach(load => load().catch(() => {}));
    const id = typeof requestIdleCallback === "function" ? requestIdleCallback(warm, { timeout: 4000 }) : setTimeout(warm, 1500);
    return () => { typeof cancelIdleCallback === "function" && typeof id === "number" ? cancelIdleCallback(id) : clearTimeout(id); };
  }, [userProfile?.status]);
  const showToast   = useCallback((message, type="success") => {
    const id = Math.random().toString(36).slice(2);
    setToasts(ts => [...ts, { id, message, type }]);
  }, []);
  const dismissToast = useCallback((id) => setToasts(ts => ts.filter(t => t.id !== id)), []);

  const prevRoleRef = useRef(null);
  useEffect(() => {
    if (!userProfile) { prevRoleRef.current = null; return; }
    const prev = prevRoleRef.current; prevRoleRef.current = userProfile.role;
    if (prev !== null && prev !== userProfile.role && userProfile.status === "active")
      showToast("Your access level has been changed by an admin.", "error");
  }, [userProfile?.role]);

  if (authLoading) return <div style={{ minHeight:"100vh",background:"#f0f4f8",display:"flex",alignItems:"center",justifyContent:"center" }}><style>{css}</style><span style={{ color:"#94a3b8",fontFamily:"'Inter',sans-serif",fontSize:14 }}>Loading…</span></div>;
  if (!currentUser) return <Navigate to="/login" replace />;
  if (!userProfile || userProfile.status !== "active") return <Navigate to="/pending" replace />;

  const isAdminRole = userProfile.role === "admin" || userProfile.role === "super-admin";
  const isSuperAdmin = userProfile.role === "super-admin";

  const NAV_ITEMS = useMemo(() => [
    { key:"assessments", label:"Assessment Configurations", Icon:IconAssessment },
    { key:"bookings",    label:"Student Bookings",          Icon:IconBookings },
    { key:"create",      label:"Create Assessments",        Icon:IconCreate },
    { key:"invited",     label:"Invited Students",          Icon:IconInvited },
    ...(isAdminRole ? [{ key:"admin", label:"Admin Panel", Icon:IconAdmin }] : []),
    ...(isSuperAdmin ? [{ key:"calendar", label:"Assessment Calendar", Icon:IconCalendar }] : []),
    { key:"about", label:"About", Icon:IconAbout, alwaysUnlocked:true },
  ], [isAdminRole, isSuperAdmin]);

  const currentPage = location.pathname.slice(1) || "assessments";

  return (
    <DataProvider>
    <div style={S.root}>
      <style>{css}</style>
      <div className="app-topbar no-print">
        <button className="app-burger" aria-label="Open menu" aria-expanded={navOpen} onClick={() => setNavOpen(o => !o)}><IconMenu /></button>
        <img src="https://skill-assessments-automation.vercel.app/logo.svg" alt="Logo" style={{ height: 24 }} />
      </div>
      {navOpen && <div className="app-scrim no-print" onClick={() => setNavOpen(false)} />}
      <aside style={S.sidebar} className={`app-sidebar${navOpen ? " open" : ""}`}>
        <div style={S.sidebarBrand} className="app-brand"><img src="https://skill-assessments-automation.vercel.app/logo.svg" alt="Logo" style={{ height: 30 }} /></div>
        <nav style={S.sidebarNav}>
          {NAV_ITEMS.map(({ key, label, Icon, alwaysUnlocked }) => {
            const active = currentPage === key;
            const locked = !alwaysUnlocked && key !== "admin" && key !== "calendar" && !allowedPages.includes(key);
            return (
              <button key={key}
                className={`nav-item${active?" nav-active":""}${locked?" nav-locked":""}`}
                style={{ ...S.sidebarItem(active), color:locked?"#cbd5e1":active?"#059669":"#64748b", cursor:locked?"not-allowed":"pointer" }}
                title={locked?"Contact admin for access":undefined}
                onClick={() => { if (locked) { showToast("Contact admin for access.", "error"); return; } navigate(`/${key}`); }}>
                <Icon color={locked?"#cbd5e1":active?"#059669":"#64748b"} />
                {label}
                {locked && <span className="nav-lock"><IconLock /></span>}
              </button>
            );
          })}
        </nav>
        <div className="app-user">
          <div className="app-user-row">
            <div className="app-avatar">{(userProfile.displayName||userProfile.email||"?").trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase()}</div>
            <div className="app-user-meta">
              <div className="app-user-name" title={userProfile.displayName||userProfile.email}>{userProfile.displayName||userProfile.email}</div>
              <div className="app-user-role">{userProfile.role?userProfile.role.replace(/-/g," "):"No Role"}</div>
            </div>
          </div>
          <button className="signout-btn" onClick={()=>signOut(auth)}><IconSignOut />Sign Out</button>
        </div>
      </aside>

      <div style={S.main} className="app-main">
        <Suspense fallback={<div style={{ padding:"80px var(--page-x)",color:"#94a3b8",fontFamily:"'Inter',sans-serif",fontSize:14 }}>Loading…</div>}>
          <Routes>
            <Route path="/" element={<Navigate to={`/${allowedPages[0]||"assessments"}`} replace />} />
            <Route path="/assessments" element={<ProtectedRoute allowed={allowedPages.includes("assessments")||isAdminRole} fallback={`/${allowedPages[0]||"assessments"}`}><AssessmentsPage S={S} showToast={showToast} /></ProtectedRoute>} />
            <Route path="/bookings"    element={<ProtectedRoute allowed={allowedPages.includes("bookings")||isAdminRole}><StudentBookings  S={S} showToast={showToast} /></ProtectedRoute>} />
            <Route path="/create"      element={<ProtectedRoute allowed={allowedPages.includes("create")||isAdminRole}><CreateAssessments S={S} showToast={showToast} /></ProtectedRoute>} />
            <Route path="/invited"     element={<ProtectedRoute allowed={allowedPages.includes("invited")||isAdminRole}><InvitedStudents   S={S} showToast={showToast} /></ProtectedRoute>} />
            <Route path="/admin"       element={<ProtectedRoute allowed={isAdminRole}><AdminPanel S={S} showToast={showToast} /></ProtectedRoute>} />
            <Route path="/calendar"    element={<ProtectedRoute allowed={isSuperAdmin}><AssessmentCalendar S={S} showToast={showToast} /></ProtectedRoute>} />
            <Route path="/about"       element={<AboutPage S={S} />} />
            <Route path="*"            element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>

      {toasts.length > 0 && (
        <div style={{ position:"fixed",bottom:24,right:16,left:"auto",zIndex:9999,display:"flex",flexDirection:"column-reverse",gap:8 }}>
          {toasts.map(t => <Toast key={t.id} id={t.id} message={t.message} type={t.type} onDone={dismissToast} />)}
        </div>
      )}
    </div>
    </DataProvider>
  );
}

// ── Root ──────────────────────────────────────────────────────────────────────

function AppContent() {
  const { authLoading, currentUser } = useAuth();
  if (authLoading) return (
    <div style={{ minHeight:"100vh",background:"#f0f4f8",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:12 }}>
      <style>{css}</style>
      <span style={{ color:"#94a3b8",fontFamily:"'Inter',sans-serif",fontSize:14 }}>Loading…</span>
    </div>
  );
  return (
    <Routes>
      <Route path="/login"   element={!currentUser ? <LoginPage /> : <Navigate to="/" replace />} />
      <Route path="/pending" element={<PendingPage />} />
      <Route path="/*"       element={<AppShell />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}
