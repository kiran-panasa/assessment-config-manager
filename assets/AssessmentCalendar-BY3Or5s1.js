import{D as e,R as t,r as n,w as r,z as i}from"./index-D70luxCO.js";import{t as a}from"./client-BI9uh57o.js";var o=i(t()),s=n(),c=[`January`,`February`,`March`,`April`,`May`,`June`,`July`,`August`,`September`,`October`,`November`,`December`],l=[`MO`,`TU`,`WE`,`TH`,`FR`,`SA`,`SU`];function u(e){return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}`}function d(e){return new Date(e.getFullYear(),e.getMonth(),1)}function f(e){return new Date(e.getFullYear(),e.getMonth()+1,0)}function p(e){let t=d(e),n=f(e),r=(t.getDay()+6)%7,i=[];for(let e=0;e<r;e++){let n=new Date(t);n.setDate(n.getDate()-(r-e)),i.push({date:n,inMonth:!1})}for(let e=1;e<=n.getDate();e++)i.push({date:new Date(t.getFullYear(),t.getMonth(),e),inMonth:!0});for(;i.length%7!=0;){let e=new Date(i[i.length-1].date);e.setDate(e.getDate()+1),i.push({date:e,inMonth:!1})}return i}function m({S:t,showToast:n}){let[i,m]=(0,o.useState)(()=>d(new Date)),[x,S]=(0,o.useState)([]),[C,w]=(0,o.useState)([]),[T,E]=(0,o.useState)([]),[D,O]=(0,o.useState)(!0),k=(0,o.useCallback)(async t=>{O(!0);try{let n=u(d(t)),i=u(f(t)),[o,s,c]=await Promise.all([r(n,i),e(n,i),a.get(`/api/bookings/fetch-db-range?from=${n}&to=${i}`).catch(()=>null)]);S(o||[]),w(s||[]),E(c?.rows||[])}catch(e){n(e.message||`Failed to load calendar data.`,`error`)}O(!1)},[n]);(0,o.useEffect)(()=>{k(i)},[i,k]);let A=(0,o.useMemo)(()=>{let e=new Map,t=t=>(e.has(t)||e.set(t,{colleges:new Set,bookings:0,sessions:0,published:0,toPublish:0}),e.get(t)),n=new Set;return x.forEach(e=>{if(!e.contestDate)return;n.add(e.contestDate);let r=t(e.contestDate);r.bookings++,e.campus&&r.colleges.add(e.campus)}),C.forEach(e=>{if(!e.dateOfAssessment)return;let n=t(e.dateOfAssessment);n.sessions++,e.publishStatus===`published`?n.published++:n.toPublish++}),T.forEach(e=>{let r=e.contest_date;if(!r||n.has(r))return;let i=t(r);i.bookings+=Number(e.cnt)||0,e.campus&&i.colleges.add(e.campus)}),e},[x,C,T]),j=(0,o.useMemo)(()=>p(i),[i]),M=u(new Date),[N,P]=(0,o.useState)(null);(0,o.useEffect)(()=>{if(!N)return;let e=e=>{e.key===`Escape`&&P(null)};return window.addEventListener(`keydown`,e),()=>window.removeEventListener(`keydown`,e)},[N]),(0,o.useEffect)(()=>{P(null)},[i]);let F=(0,o.useMemo)(()=>{let e=u(i).slice(0,7),t={days:0,bookings:0,sessions:0,published:0,toPublish:0};return A.forEach((n,r)=>{r.startsWith(e)&&((n.bookings>0||n.sessions>0)&&t.days++,t.bookings+=n.bookings,t.sessions+=n.sessions,t.published+=n.published,t.toPublish+=n.toPublish)}),t},[A,i]),I=u(i).slice(0,7)===M.slice(0,7),L=e=>m(t=>new Date(t.getFullYear(),t.getMonth()+e,1)),R=N?A.get(N):null,z=N?new Date(`${N}T00:00:00`):null;return(0,s.jsxs)(`div`,{style:{animation:`fadeIn 0.2s ease`},children:[(0,s.jsx)(`style`,{children:b}),(0,s.jsxs)(`div`,{style:t.header,children:[(0,s.jsx)(`span`,{style:t.headerTitle,children:`Assessment Calendar`}),(0,s.jsxs)(`div`,{className:`ac-nav`,children:[!I&&(0,s.jsx)(`button`,{className:`ac-today-btn`,onClick:()=>m(d(new Date)),children:`Today`}),(0,s.jsx)(`button`,{className:`ac-icon-btn`,"aria-label":`Previous month`,onClick:()=>L(-1),children:(0,s.jsx)(g,{dir:`left`})}),(0,s.jsxs)(`span`,{className:`ac-month-label`,children:[c[i.getMonth()],` `,(0,s.jsx)(`span`,{children:i.getFullYear()})]}),(0,s.jsx)(`button`,{className:`ac-icon-btn`,"aria-label":`Next month`,onClick:()=>L(1),children:(0,s.jsx)(g,{dir:`right`})})]})]}),(0,s.jsxs)(`div`,{style:t.body,children:[(0,s.jsxs)(`div`,{className:`ac-summary`,children:[(0,s.jsx)(v,{label:`Assessment days`,value:F.days,loading:D}),(0,s.jsx)(v,{label:`Bookings`,value:F.bookings,accent:`#3b82f6`,loading:D}),(0,s.jsx)(v,{label:`Sessions`,value:F.sessions,accent:`#7c3aed`,loading:D}),(0,s.jsxs)(`div`,{className:`ac-tile`,children:[(0,s.jsx)(`div`,{className:`ac-tile-label`,children:`Published`}),(0,s.jsxs)(`div`,{className:`ac-tile-value`,children:[D?`—`:F.sessions?`${Math.round(F.published/F.sessions*100)}%`:`—`,!D&&F.toPublish>0&&(0,s.jsxs)(`span`,{className:`ac-tile-note`,children:[h(F.toPublish),` pending`]})]}),(0,s.jsx)(_,{done:D?0:F.published,total:D?0:F.sessions})]})]}),(0,s.jsxs)(`div`,{className:`ac-card`,children:[(0,s.jsxs)(`div`,{className:`ac-grid`,children:[l.map((e,t)=>(0,s.jsx)(`div`,{className:`ac-weekday${t>=5?` ac-weekend`:``}`,children:e},e)),j.map(({date:e,inMonth:t},n)=>{let r=u(e),i=t?A.get(r):null,a=!!i&&(i.bookings>0||i.sessions>0),o=r===M,c=n%7>=5,l=i?[...i.colleges].sort():[],d=a&&i.sessions>0&&i.toPublish===0,f=[`ac-cell`];t||f.push(`ac-out`),c&&f.push(`ac-cell-weekend`),a&&f.push(`ac-has-data`),N===r&&f.push(`ac-selected`);let p=()=>a&&P(r===N?null:r);return(0,s.jsxs)(`div`,{className:f.join(` `),role:a?`button`:void 0,tabIndex:a?0:void 0,"aria-label":a?`${e.toDateString()}: ${i.bookings} bookings, ${i.sessions} sessions`:void 0,onClick:p,onKeyDown:e=>{a&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),p())},children:[(0,s.jsxs)(`div`,{className:`ac-cell-top`,children:[(0,s.jsx)(`span`,{className:`ac-daynum${o?` ac-today`:``}`,children:e.getDate()}),a&&i.sessions>0&&(d?(0,s.jsx)(`span`,{className:`ac-status ac-status-done`,title:`All sessions published`,children:`✓`}):(0,s.jsxs)(`span`,{className:`ac-status ac-status-pending`,title:`Sessions waiting to publish`,children:[i.toPublish,` pending`]}))]}),a&&!D&&(0,s.jsxs)(`div`,{className:`ac-cell-body`,children:[(0,s.jsxs)(`div`,{className:`ac-bookings`,children:[(0,s.jsx)(`span`,{className:`ac-bookings-num`,children:h(i.bookings)}),(0,s.jsx)(`span`,{className:`ac-bookings-label`,children:`bookings`})]}),i.sessions>0&&(0,s.jsxs)(`div`,{className:`ac-sessions`,children:[(0,s.jsx)(_,{done:i.published,total:i.sessions,thin:!0}),(0,s.jsxs)(`span`,{children:[i.published,`/`,i.sessions,` published`]})]}),l.length>0&&(0,s.jsxs)(`div`,{className:`ac-colleges`,children:[l.slice(0,3).map(e=>(0,s.jsx)(`div`,{className:`ac-college`,title:e,children:e},e)),l.length>3&&(0,s.jsxs)(`div`,{className:`ac-more`,children:[`+`,l.length-3,` more`]})]})]})]},r)})]}),D&&(0,s.jsxs)(`div`,{className:`ac-loading`,children:[(0,s.jsx)(`span`,{}),`Loading month…`]}),(0,s.jsxs)(`div`,{className:`ac-legend`,children:[(0,s.jsxs)(`span`,{children:[(0,s.jsx)(`i`,{className:`ac-dot`,style:{background:`#00c896`}}),`All published`]}),(0,s.jsxs)(`span`,{children:[(0,s.jsx)(`i`,{className:`ac-dot`,style:{background:`#f5a623`}}),`Pending publish`]}),(0,s.jsx)(`span`,{className:`ac-legend-hint`,children:`Click a day for full details`})]})]})]}),R&&z&&(0,s.jsxs)(s.Fragment,{children:[(0,s.jsx)(`div`,{className:`ac-scrim`,onClick:()=>P(null)}),(0,s.jsxs)(`aside`,{className:`ac-panel`,role:`dialog`,"aria-label":`Day details`,children:[(0,s.jsxs)(`div`,{className:`ac-panel-head`,children:[(0,s.jsxs)(`div`,{children:[(0,s.jsx)(`div`,{className:`ac-panel-kicker`,children:z.toLocaleDateString(`en-IN`,{weekday:`long`})}),(0,s.jsx)(`div`,{className:`ac-panel-title`,children:z.toLocaleDateString(`en-IN`,{day:`numeric`,month:`long`,year:`numeric`})})]}),(0,s.jsx)(`button`,{className:`ac-icon-btn`,"aria-label":`Close`,onClick:()=>P(null),children:`✕`})]}),(0,s.jsxs)(`div`,{className:`ac-panel-stats`,children:[(0,s.jsx)(y,{label:`Bookings`,value:R.bookings,color:`#3b82f6`}),(0,s.jsx)(y,{label:`Sessions`,value:R.sessions,color:`#7c3aed`}),(0,s.jsx)(y,{label:`Published`,value:R.published,color:`#00a87e`}),(0,s.jsx)(y,{label:`To publish`,value:R.toPublish,color:`#d97706`})]}),R.sessions>0&&(0,s.jsxs)(`div`,{className:`ac-panel-progress`,children:[(0,s.jsx)(_,{done:R.published,total:R.sessions}),(0,s.jsxs)(`span`,{children:[Math.round(R.published/R.sessions*100),`% of sessions published`]})]}),(0,s.jsxs)(`div`,{className:`ac-panel-section`,children:[`Colleges · `,R.colleges.size]}),(0,s.jsx)(`ol`,{className:`ac-panel-list`,children:[...R.colleges].sort().map(e=>(0,s.jsx)(`li`,{children:e},e))})]})]})]})}var h=e=>Number(e||0).toLocaleString(`en-IN`);function g({dir:e}){return(0,s.jsx)(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2.5`,strokeLinecap:`round`,strokeLinejoin:`round`,children:(0,s.jsx)(`path`,{d:e===`left`?`M15 18l-6-6 6-6`:`M9 18l6-6-6-6`})})}function _({done:e,total:t,thin:n}){let r=t?Math.min(100,e/t*100):0,i=t&&e>=t?`#00c896`:`#f5a623`;return(0,s.jsx)(`div`,{className:`ac-bar${n?` ac-bar-thin`:``}`,children:(0,s.jsx)(`div`,{style:{width:`${r}%`,background:i}})})}function v({label:e,value:t,accent:n=`#0f172a`,loading:r}){return(0,s.jsxs)(`div`,{className:`ac-tile`,children:[(0,s.jsx)(`div`,{className:`ac-tile-label`,children:e}),(0,s.jsx)(`div`,{className:`ac-tile-value`,style:{color:n},children:r?`—`:h(t)})]})}function y({label:e,value:t,color:n}){return(0,s.jsxs)(`div`,{className:`ac-pstat`,children:[(0,s.jsx)(`div`,{className:`ac-pstat-value`,style:{color:n},children:h(t)}),(0,s.jsx)(`div`,{className:`ac-pstat-label`,children:e})]})}var b=`
  .ac-nav { margin-left: auto; display: flex; align-items: center; gap: 8px; padding: 14px 0; }
  .ac-month-label { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 15px; color: #0f172a;
    min-width: 150px; text-align: center; letter-spacing: -0.2px; }
  .ac-month-label span { color: #94a3b8; font-weight: 600; }
  .ac-icon-btn { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;
    border-radius: 8px; border: 1px solid #e2e8f0; background: #fff; color: #475569; cursor: pointer;
    font-size: 12px; transition: background .15s, border-color .15s, color .15s; }
  .ac-icon-btn:hover { background: #f8fafc; border-color: #cbd5e1; color: #0f172a; }
  .ac-today-btn { height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid #c7f0e3; background: #f0fdf9;
    color: #059669; font: 600 12px 'Inter', sans-serif; cursor: pointer; margin-right: 4px; }
  .ac-today-btn:hover { background: #dcfce7; }

  .ac-summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 18px; }
  .ac-tile { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 18px;
    box-shadow: 0 1px 3px rgba(15,23,42,0.04); }
  .ac-tile-label { font: 600 10.5px 'Inter', sans-serif; letter-spacing: .07em; text-transform: uppercase; color: #94a3b8; }
  .ac-tile-value { font: 800 24px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.5px; margin-top: 6px;
    display: flex; align-items: baseline; gap: 8px; }
  .ac-tile-note { font: 600 11px 'Inter', sans-serif; color: #d97706; letter-spacing: 0; }
  .ac-tile .ac-bar { margin-top: 10px; }

  .ac-card { position: relative; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px;
    box-shadow: 0 1px 4px rgba(15,23,42,0.04); }
  .ac-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border: 1px solid #edf1f6;
    border-radius: 10px; overflow: hidden; }
  .ac-weekday { padding: 10px 12px; font: 700 10.5px 'Inter', sans-serif; letter-spacing: .1em; color: #94a3b8;
    background: #fafbfd; border-bottom: 1px solid #edf1f6; }
  .ac-weekday.ac-weekend { color: #b8c2d1; }

  .ac-cell { position: relative; min-height: 132px; padding: 10px 12px 12px; background: #fff;
    border-right: 1px solid #f1f4f8; border-bottom: 1px solid #f1f4f8; outline: none;
    transition: background-color .14s ease, box-shadow .14s ease; }
  .ac-grid > .ac-cell:nth-child(7n) { border-right: none; }
  .ac-cell-weekend { background: #fcfdfe; }
  .ac-cell:hover { background: #f7fdfb; box-shadow: inset 0 0 0 1px #bfeedd; }
  .ac-has-data { cursor: pointer; }
  .ac-has-data:focus-visible { box-shadow: inset 0 0 0 2px #00c896; }
  .ac-selected, .ac-selected:hover { background: #f0fdf9; box-shadow: inset 0 0 0 2px #00c896; }
  .ac-out { background: #fbfcfd; }
  .ac-out:hover { background: #fbfcfd; box-shadow: none; }
  .ac-out .ac-daynum { color: #cbd5e1; }

  .ac-cell-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 8px; }
  .ac-daynum { font: 600 12.5px 'Inter', sans-serif; color: #334155; min-width: 24px; height: 24px;
    display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; }
  .ac-today { background: #00c896; color: #fff; font-weight: 700; box-shadow: 0 2px 6px rgba(0,200,150,.35); }
  .ac-status { font: 600 9.5px 'Inter', sans-serif; border-radius: 999px; padding: 2px 7px; white-space: nowrap; }
  .ac-status-done { background: #e6faf3; color: #00a87e; padding: 2px 6px; }
  .ac-status-pending { background: #fff6e5; color: #c2770a; }

  .ac-cell-body { display: flex; flex-direction: column; gap: 8px; animation: fadeIn .2s ease; }
  .ac-bookings { display: flex; align-items: baseline; gap: 5px; }
  .ac-bookings-num { font: 800 17px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.4px; }
  .ac-bookings-label { font: 500 10.5px 'Inter', sans-serif; color: #94a3b8; }
  .ac-sessions { display: flex; flex-direction: column; gap: 4px; }
  .ac-sessions span { font: 500 10px 'DM Mono', monospace; color: #64748b; }
  .ac-colleges { display: flex; flex-direction: column; gap: 2px; padding-top: 6px; border-top: 1px dashed #edf1f6; }
  .ac-college { font: 500 10.5px 'Inter', sans-serif; color: #5b21b6; white-space: nowrap; overflow: hidden;
    text-overflow: ellipsis; }
  .ac-more { font: 600 10px 'Inter', sans-serif; color: #94a3b8; }

  .ac-bar { height: 6px; background: #eef2f7; border-radius: 999px; overflow: hidden; }
  .ac-bar-thin { height: 4px; }
  .ac-bar > div { height: 100%; border-radius: 999px; transition: width .4s ease; }

  .ac-loading { position: absolute; inset: 18px; display: flex; align-items: center; justify-content: center; gap: 10px;
    background: rgba(255,255,255,.7); border-radius: 10px; font: 500 13px 'Inter', sans-serif; color: #64748b; }
  .ac-loading span { width: 16px; height: 16px; border-radius: 50%; border: 2px solid #d1f5e9; border-top-color: #00c896;
    animation: acSpin .8s linear infinite; }
  @keyframes acSpin { to { transform: rotate(360deg); } }

  .ac-legend { display: flex; align-items: center; gap: 18px; margin-top: 14px; padding: 0 4px;
    font: 500 11.5px 'Inter', sans-serif; color: #64748b; }
  .ac-legend span { display: inline-flex; align-items: center; gap: 6px; }
  .ac-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
  .ac-legend-hint { margin-left: auto; color: #a0aec0; }

  .ac-scrim { position: fixed; inset: 0; background: rgba(15,23,42,.18); z-index: 300; animation: fadeIn .15s ease; }
  .ac-panel { position: fixed; top: 0; right: 0; bottom: 0; width: 380px; max-width: 92vw; background: #fff; z-index: 301;
    box-shadow: -12px 0 32px rgba(15,23,42,.12); padding: 24px 26px; overflow-y: auto;
    animation: acSlideIn .22s cubic-bezier(.2,.8,.2,1); }
  @keyframes acSlideIn { from { transform: translateX(24px); opacity: 0; } to { transform: none; opacity: 1; } }
  .ac-panel-head { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; }
  .ac-panel-kicker { font: 600 11px 'Inter', sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #00a87e; }
  .ac-panel-title { font: 800 20px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.4px; margin-top: 4px; }
  .ac-panel-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .ac-pstat { border: 1px solid #edf1f6; border-radius: 10px; padding: 12px 14px; background: #fcfdfe; }
  .ac-pstat-value { font: 800 20px 'Inter', sans-serif; letter-spacing: -0.4px; }
  .ac-pstat-label { font: 600 10.5px 'Inter', sans-serif; letter-spacing: .06em; text-transform: uppercase; color: #94a3b8; margin-top: 2px; }
  .ac-panel-progress { margin-top: 16px; display: flex; flex-direction: column; gap: 6px;
    font: 500 11.5px 'Inter', sans-serif; color: #64748b; }
  .ac-panel-section { margin: 24px 0 10px; font: 700 11px 'Inter', sans-serif; letter-spacing: .08em;
    text-transform: uppercase; color: #64748b; }
  .ac-panel-list { list-style: none; counter-reset: ac; display: flex; flex-direction: column; gap: 2px; }
  .ac-panel-list li { counter-increment: ac; display: flex; gap: 10px; padding: 8px 10px; border-radius: 8px;
    font: 500 13px 'Inter', sans-serif; color: #1e293b; }
  .ac-panel-list li:hover { background: #f8fafc; }
  .ac-panel-list li::before { content: counter(ac, decimal-leading-zero); font: 500 11px 'DM Mono', monospace;
    color: #a78bfa; padding-top: 2px; }

  @media (max-width: 1100px) { .ac-summary { grid-template-columns: repeat(2, 1fr); } }
`;export{m as default};