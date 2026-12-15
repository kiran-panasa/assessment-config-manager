// Visual theme only. Brand colours are unchanged: teal/green #00c896 on a light #f0f4f8 background.
// Spacing that must change per screen size is exposed as CSS variables (see :root below) so the
// shared inline styles in `S` can stay responsive without any component logic.

export const css = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap');

  :root {
    --sidebar-w: 248px;
    --topbar-h: 0px;
    --page-x: 40px;
    --page-y: 32px;
    --card-px: 28px;
    --card-py: 24px;
    --ring: rgba(0, 200, 150, 0.18);
  }
  @media (max-width: 1100px) { :root { --page-x: 28px; } }
  @media (max-width: 860px)  { :root { --sidebar-w: 0px; --topbar-h: 56px; --page-x: 16px; --page-y: 20px; --card-px: 16px; --card-py: 18px; } }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { -webkit-text-size-adjust: 100%; }
  body { background: #f0f4f8; font-family: 'Inter', sans-serif; color: #0f172a;
    -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; text-rendering: optimizeLegibility; }
  button, input, select, textarea { font-family: inherit; }
  ::selection { background: rgba(0, 200, 150, 0.22); }

  @keyframes slideUp { from { transform: translateY(20px); opacity:0;} to { transform:translateY(0);opacity:1;} }
  @keyframes fadeIn { from {opacity:0;} to {opacity:1;} }
  ::-webkit-scrollbar { width: 10px; height: 10px; background: transparent; }
  ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 8px; border: 2px solid transparent; background-clip: content-box; }
  ::-webkit-scrollbar-thumb:hover { background: #94a3b8; border: 2px solid transparent; background-clip: content-box; }

  /* ── Focus, hover and press states (layered on top of inline styles) ── */
  :focus-visible { outline: 2px solid rgba(0, 200, 150, 0.6); outline-offset: 2px; }
  input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):focus,
  select:focus, textarea:focus {
    border-color: #00c896 !important; box-shadow: 0 0 0 3px var(--ring) !important; outline: none;
  }
  input::placeholder, textarea::placeholder { color: #a3aebf; }
  input:disabled, select:disabled, textarea:disabled { background-color: #f8fafc; cursor: not-allowed; }
  button { transition: filter .15s ease, background-color .15s ease, box-shadow .15s ease, border-color .15s ease, transform .06s ease, opacity .15s ease; }
  button:not(:disabled):hover { filter: brightness(0.96); }
  button:not(:disabled):active { transform: translateY(1px); }
  button:disabled { cursor: not-allowed; }

  select {
    appearance: none; -webkit-appearance: none; cursor: pointer;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 12px center; background-size: 14px;
    padding-right: 34px !important;
  }

  tbody tr { transition: background-color .12s ease; }
  tbody tr:hover > td { background: #f8fafc; }

  /* ── App shell: sidebar ── */
  .app-sidebar { transition: transform .26s cubic-bezier(.2,.8,.2,1); }
  .app-brand img { display: block; }
  .nav-item { transition: background-color .15s ease, color .15s ease; }
  .nav-item:not(.nav-active):not(.nav-locked):hover { background: #f1f5f9 !important; color: #0f172a !important; filter: none !important; }
  .nav-item:not(.nav-active):not(.nav-locked):hover svg { stroke: #0f172a; }
  .nav-item.nav-active { background: rgba(0, 200, 150, 0.1) !important; }
  .nav-item svg { flex-shrink: 0; }
  .nav-lock { margin-left: auto; display: inline-flex; }

  .app-user { padding: 14px 12px 16px; border-top: 1px solid #e2e8f0; }
  .app-user-row { display: flex; align-items: center; gap: 10px; padding: 0 4px; margin-bottom: 12px; }
  .app-avatar { width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, #00c896, #059669); color: #fff; font: 700 12px 'Inter', sans-serif; letter-spacing: .02em; }
  .app-user-meta { min-width: 0; }
  .app-user-name { font: 600 12.5px 'Inter', sans-serif; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .app-user-role { font: 600 10px 'Inter', sans-serif; color: #94a3b8; text-transform: uppercase; letter-spacing: .09em; margin-top: 2px; }
  .signout-btn { width: 100%; display: flex; align-items: center; gap: 8px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px;
    color: #64748b; padding: 9px 12px; font: 600 12px 'Inter', sans-serif; cursor: pointer; text-align: left; }
  .signout-btn:hover { background: #fef2f2 !important; border-color: #fecaca; color: #dc2626; filter: none !important; }

  /* ── Mobile top bar + slide-over sidebar ── */
  .app-topbar { display: none; }
  .app-scrim { display: none; }
  @media (max-width: 860px) {
    .app-topbar { display: flex; align-items: center; gap: 12px; position: fixed; top: 0; left: 0; right: 0; height: var(--topbar-h);
      padding: 0 14px; background: rgba(255,255,255,.95); backdrop-filter: blur(10px); border-bottom: 1px solid #e2e8f0; z-index: 150; }
    .app-burger { width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center; border-radius: 10px;
      border: 1px solid #e2e8f0; background: #fff; color: #334155; cursor: pointer; }
    .app-sidebar { transform: translateX(-100%); width: 272px !important; }
    .app-sidebar.open { transform: none; box-shadow: 8px 0 32px rgba(15,23,42,.18) !important; }
    .app-scrim { display: block; position: fixed; inset: 0; background: rgba(15,23,42,.35); z-index: 190; animation: fadeIn .2s ease; }

    /* Wide tables scroll sideways instead of breaking the page */
    table { display: block; overflow-x: auto; -webkit-overflow-scrolling: touch; max-width: 100%; }

    /* Header toolbars that sit far right on desktop wrap under the title instead */
    [style*="margin-left: auto"] { margin-left: 0 !important; flex-wrap: wrap; max-width: 100%; }
    a { min-width: 0; overflow-wrap: anywhere; }
  }

  /* Fixed multi-column grids stack on phones (stat tiles drop to 2 columns) */
  @media (max-width: 640px) {
    [style*="grid-template-columns"] { grid-template-columns: 1fr !important; }
    [style*="repeat(4"], [style*="repeat(3"] { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
    input, select, textarea { font-size: 16px !important; }
  }
`;

export const S = {
  root: { minHeight:"100vh",background:"#f0f4f8",fontFamily:"'Inter',sans-serif",color:"#0f172a",display:"flex" },

  sidebar: { width:248,background:"#ffffff",borderRight:"1px solid #e2e8f0",display:"flex",flexDirection:"column",position:"fixed",top:0,left:0,bottom:0,zIndex:200 },
  sidebarBrand: { padding:"22px 22px 20px",borderBottom:"1px solid #eef2f6",fontFamily:"'Inter',sans-serif",fontWeight:800,fontSize:15,color:"#0f172a",letterSpacing:"-0.3px",display:"flex",alignItems:"center",gap:10 },
  sidebarNav: { padding:"14px 12px",flex:1,overflowY:"auto" },
  sidebarItem: (active) => ({ display:"flex",alignItems:"center",gap:11,width:"100%",padding:"10px 12px",borderRadius:10,fontFamily:"'Inter',sans-serif",fontWeight:active?700:600,fontSize:13,lineHeight:1.3,cursor:"pointer",color:active?"#059669":"#64748b",background:"transparent",border:"none",boxShadow:active?"inset 3px 0 0 #00c896":"none",textAlign:"left",marginBottom:3 }),

  main: { marginLeft:"var(--sidebar-w)",paddingTop:"var(--topbar-h)",flex:1,minWidth:0,display:"flex",flexDirection:"column" },
  header: { borderBottom:"1px solid #e2e8f0",padding:"0 var(--page-x)",display:"flex",alignItems:"flex-end",flexWrap:"wrap",columnGap:28,background:"rgba(255,255,255,0.92)",backdropFilter:"saturate(180%) blur(10px)",WebkitBackdropFilter:"saturate(180%) blur(10px)",position:"sticky",top:"var(--topbar-h)",zIndex:100,boxShadow:"0 1px 3px rgba(15,23,42,0.04)" },
  headerTitle: { fontFamily:"'Inter',sans-serif",fontWeight:700,fontSize:14,color:"#64748b",paddingBottom:20,paddingTop:20,marginRight:8,letterSpacing:"-0.1px" },
  nav: { display:"flex",gap:0,flexWrap:"wrap" },
  navItem: (active) => ({ padding:"18px 16px",fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:13,cursor:"pointer",color:active?"#0f172a":"#64748b",background:"none",border:"none",borderBottom:active?"2px solid #00c896":"2px solid transparent",transition:"color 0.15s, border-color 0.15s" }),

  body: { padding:"var(--page-y) var(--page-x)",maxWidth:1320,width:"100%" },
  card: { background:"#ffffff",border:"1px solid #e2e8f0",borderRadius:14,padding:"var(--card-py) var(--card-px)",marginBottom:20,boxShadow:"0 1px 2px rgba(15,23,42,0.04), 0 2px 8px rgba(15,23,42,0.03)" },

  label: { fontSize:11,fontFamily:"'Inter',sans-serif",fontWeight:600,letterSpacing:"0.06em",color:"#64748b",textTransform:"uppercase",marginBottom:8,display:"block" },
  select: { width:"100%",backgroundColor:"#ffffff",border:"1px solid #d8dfea",borderRadius:10,color:"#0f172a",padding:"10px 14px",fontFamily:"'Inter',sans-serif",fontSize:13,outline:"none",appearance:"none",cursor:"pointer",transition:"border-color .15s, box-shadow .15s" },
  input: { width:"100%",backgroundColor:"#ffffff",border:"1px solid #d8dfea",borderRadius:10,color:"#0f172a",padding:"10px 14px",fontFamily:"'Inter',sans-serif",fontSize:13,outline:"none",transition:"border-color .15s, box-shadow .15s" },
  btn: (variant="primary") => ({ padding:"10px 22px",borderRadius:10,fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:13,cursor:"pointer",background:variant==="primary"?"#00c896":variant==="danger"?"transparent":"#f1f5f9",color:variant==="primary"?"#fff":variant==="danger"?"#ef4444":"#475569",border:variant==="danger"?"1px solid #fecaca":"none",boxShadow:variant==="primary"?"0 1px 2px rgba(0,140,105,0.28)":"none",transition:"opacity 0.15s" }),

  grid2: { display:"grid",gridTemplateColumns:"1fr 1fr",gap:20 },
  sectionTitle: { fontFamily:"'Inter',sans-serif",fontWeight:800,fontSize:24,color:"#0f172a",marginBottom:6,letterSpacing:"-0.5px" },
  sectionSub: { fontSize:13.5,color:"#64748b",marginBottom:28,lineHeight:1.55 },

  table: { width:"100%",borderCollapse:"collapse",fontSize:13 },
  th: { fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:11,letterSpacing:"0.06em",color:"#64748b",textTransform:"uppercase",padding:"11px 14px",textAlign:"left",background:"#f8fafc",borderBottom:"1px solid #e8edf3" },
  td: { padding:"12px 14px",borderBottom:"1px solid #f1f5f9",verticalAlign:"middle",color:"#1e293b" },
  badge: (color="#00c896") => ({ display:"inline-block",background:color+"18",color,borderRadius:999,padding:"3px 11px",fontSize:11,fontFamily:"'Inter',sans-serif",fontWeight:700,letterSpacing:"0.05em" }),
  pill: { display:"inline-flex",alignItems:"center",gap:8,background:"#f8fafc",border:"1px solid #e2e8f0",borderRadius:20,padding:"5px 12px 5px 16px",fontSize:12,color:"#475569",margin:"4px" },
  pillX: { cursor:"pointer",fontSize:15,lineHeight:1,background:"none",border:"none",padding:0,color:"#ef4444" },
};
