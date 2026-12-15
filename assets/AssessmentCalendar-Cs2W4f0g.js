import{D as e,R as t,r as n,w as r,z as i}from"./index-JiFi8Yw5.js";import{t as a}from"./client-BueftcF_.js";var o=i(t()),s=n(),c=6e4,l=3e4,u=4320*60*1e3,d=new Map,f=e=>`acal:v1:${e}`;function p(e){try{let t=JSON.parse(localStorage.getItem(f(e))||`null`);return!t||Date.now()-t.ts>u?null:new Map(t.days.map(([e,t])=>[e,{colleges:new Set(t.c),bookings:t.b,sessions:t.s,published:t.p,toPublish:t.t}]))}catch{return null}}function m(e,t,n){try{let r=[];t.forEach((e,t)=>{t.startsWith(n)&&r.push([t,{c:[...e.colleges],b:e.bookings,s:e.sessions,p:e.published,t:e.toPublish}])}),localStorage.setItem(f(e),JSON.stringify({ts:Date.now(),days:r}))}catch{}}var h=[`January`,`February`,`March`,`April`,`May`,`June`,`July`,`August`,`September`,`October`,`November`,`December`],g=[`MO`,`TU`,`WE`,`TH`,`FR`,`SA`,`SU`];function _(e){return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}`}function v(e){return new Date(e.getFullYear(),e.getMonth(),1)}function y(e){return new Date(e.getFullYear(),e.getMonth()+1,0)}function b(e){let t=v(e),n=y(e),r=(t.getDay()+6)%7,i=[];for(let e=0;e<r;e++){let n=new Date(t);n.setDate(n.getDate()-(r-e)),i.push({date:n,inMonth:!1})}for(let e=1;e<=n.getDate();e++)i.push({date:new Date(t.getFullYear(),t.getMonth(),e),inMonth:!0});for(;i.length%7!=0;){let e=new Date(i[i.length-1].date);e.setDate(e.getDate()+1),i.push({date:e,inMonth:!1})}return i}function x({S:t,showToast:n}){let[i,u]=(0,o.useState)(()=>v(new Date)),[f,x]=(0,o.useState)([]),[D,O]=(0,o.useState)([]),[k,A]=(0,o.useState)([]),[j,M]=(0,o.useState)(!0),[N,P]=(0,o.useState)(!1),[F,I]=(0,o.useState)(null),[L,R]=(0,o.useState)(null),[z,B]=(0,o.useState)(!1),V=_(v(i)),H=(0,o.useRef)(0),U=(0,o.useCallback)(async t=>{let i=_(v(t)),o=_(y(t)),s=++H.current,u=()=>s!==H.current,f=d.get(i);if(f){if(x(f.bookings),O(f.sessions),A(f.db),I(i),M(!1),Date.now()-f.ts<c)return}else{let e=p(i);R(e),I(null),M(!e),B(!!e)}let m={ts:Date.now(),bookings:f?.bookings||[],sessions:f?.sessions||[],db:f?.db||[]},h=Promise.all([r(i,o),e(i,o)]).then(([e,t])=>{m.bookings=e||[],m.sessions=t||[],!u()&&(x(m.bookings),O(m.sessions),I(i),M(!1),B(!1))});P(!0);let g=Promise.race([a.get(`/api/bookings/fetch-db-range?from=${i}&to=${o}`).catch(()=>null),new Promise(e=>setTimeout(()=>e(null),l))]).then(e=>{m.db=e?.rows||[],!u()&&(A(m.db),P(!1))});try{await h,await g,d.set(i,m)}catch(e){u()||(n(e.message||`Failed to load calendar data.`,`error`),M(!1),B(!1))}},[n]);(0,o.useEffect)(()=>{U(i)},[i,U]);let W=(0,o.useMemo)(()=>{if(F!==V)return L||new Map;let e=new Map,t=t=>(e.has(t)||e.set(t,{colleges:new Set,bookings:0,sessions:0,published:0,toPublish:0}),e.get(t)),n=new Set;return f.forEach(e=>{if(!e.contestDate)return;n.add(e.contestDate);let r=t(e.contestDate);r.bookings++,e.campus&&r.colleges.add(e.campus)}),D.forEach(e=>{if(!e.dateOfAssessment)return;let n=t(e.dateOfAssessment);n.sessions++,e.publishStatus===`published`?n.published++:n.toPublish++}),k.forEach(e=>{let r=e.contest_date;if(!r||n.has(r))return;let i=t(r);i.bookings+=Number(e.cnt)||0,e.campus&&i.colleges.add(e.campus)}),e},[f,D,k,F,V,L]);(0,o.useEffect)(()=>{F===V&&!j&&!N&&m(V,W,V.slice(0,7))},[F,V,j,N,W]);let G=(0,o.useMemo)(()=>b(i),[i]),K=_(new Date),[q,J]=(0,o.useState)(null);(0,o.useEffect)(()=>{if(!q)return;let e=e=>{e.key===`Escape`&&J(null)};return window.addEventListener(`keydown`,e),()=>window.removeEventListener(`keydown`,e)},[q]),(0,o.useEffect)(()=>{J(null)},[i]);let Y=(0,o.useMemo)(()=>{let e=_(i).slice(0,7),t={days:0,bookings:0,sessions:0,published:0,toPublish:0};return W.forEach((n,r)=>{r.startsWith(e)&&((n.bookings>0||n.sessions>0)&&t.days++,t.bookings+=n.bookings,t.sessions+=n.sessions,t.published+=n.published,t.toPublish+=n.toPublish)}),t},[W,i]),X=(0,o.useMemo)(()=>{let e=_(i).slice(0,7),t=0;return W.forEach((n,r)=>{r.startsWith(e)&&(t=Math.max(t,n.bookings))}),t},[W,i]),te=_(i).slice(0,7)===K.slice(0,7),Z=e=>u(t=>new Date(t.getFullYear(),t.getMonth()+e,1)),Q=q?W.get(q):null,$=q?new Date(`${q}T00:00:00`):null;return(0,s.jsxs)(`div`,{style:{animation:`fadeIn 0.2s ease`},children:[(0,s.jsx)(`style`,{children:ee}),(0,s.jsxs)(`div`,{style:t.header,children:[(0,s.jsx)(`span`,{style:t.headerTitle,children:`Assessment Calendar`}),(0,s.jsxs)(`div`,{className:`ac-nav`,children:[!te&&(0,s.jsx)(`button`,{className:`ac-today-btn`,onClick:()=>u(v(new Date)),children:`Today`}),(0,s.jsx)(`button`,{className:`ac-icon-btn`,"aria-label":`Previous month`,onClick:()=>Z(-1),children:(0,s.jsx)(C,{dir:`left`})}),(0,s.jsxs)(`span`,{className:`ac-month-label`,children:[h[i.getMonth()],` `,(0,s.jsx)(`span`,{children:i.getFullYear()})]}),(0,s.jsx)(`button`,{className:`ac-icon-btn`,"aria-label":`Next month`,onClick:()=>Z(1),children:(0,s.jsx)(C,{dir:`right`})})]})]}),(0,s.jsxs)(`div`,{style:t.body,children:[(0,s.jsxs)(`div`,{className:`ac-summary`,children:[(0,s.jsx)(T,{label:`Assessment days`,value:Y.days,loading:j}),(0,s.jsx)(T,{label:`Bookings`,value:Y.bookings,accent:`#3b82f6`,loading:j}),(0,s.jsx)(T,{label:`Sessions`,value:Y.sessions,accent:`#7c3aed`,loading:j}),(0,s.jsxs)(`div`,{className:`ac-tile`,children:[(0,s.jsx)(`div`,{className:`ac-tile-label`,children:`Published`}),(0,s.jsxs)(`div`,{className:`ac-tile-value`,children:[j?`—`:Y.sessions?`${Math.round(Y.published/Y.sessions*100)}%`:`—`,!j&&Y.toPublish>0&&(0,s.jsxs)(`span`,{className:`ac-tile-note`,children:[S(Y.toPublish),` pending`]})]}),(0,s.jsx)(w,{done:j?0:Y.published,total:j?0:Y.sessions})]})]}),(0,s.jsxs)(`div`,{className:`ac-card`,children:[(0,s.jsxs)(`div`,{className:`ac-grid`,children:[g.map((e,t)=>(0,s.jsx)(`div`,{className:`ac-weekday${t>=5?` ac-weekend`:``}`,children:e},e)),G.map(({date:e,inMonth:t},n)=>{let r=_(e),i=t?W.get(r):null,a=!!i&&(i.bookings>0||i.sessions>0),o=r===K,c=n%7>=5,l=i?i.colleges.size:0,u=a&&i.sessions>0&&i.toPublish===0,d=a&&!j&&X?.04+.18*(i.bookings/X):0,f=[`ac-cell`];t||f.push(`ac-out`),c&&f.push(`ac-cell-weekend`),a&&f.push(`ac-has-data`),q===r&&f.push(`ac-selected`);let p=()=>a&&J(r===q?null:r);return(0,s.jsxs)(`div`,{className:f.join(` `),style:d?{backgroundColor:`rgba(0, 200, 150, ${d.toFixed(3)})`}:void 0,role:a?`button`:void 0,tabIndex:a?0:void 0,"aria-label":a?`${e.toDateString()}: ${i.bookings} bookings, ${i.sessions} sessions`:void 0,onClick:p,onKeyDown:e=>{a&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),p())},children:[(0,s.jsxs)(`div`,{className:`ac-cell-top`,children:[(0,s.jsx)(`span`,{className:`ac-daynum${o?` ac-today`:``}`,children:e.getDate()}),a&&!j&&i.sessions>0&&(0,s.jsx)(`span`,{className:`ac-dot ${u?`ac-dot-done`:`ac-dot-pending`}`,title:u?`All sessions published`:`${i.toPublish} sessions pending`})]}),a&&!j&&(0,s.jsxs)(`div`,{className:`ac-cell-body`,children:[(0,s.jsx)(`span`,{className:`ac-bookings-num`,children:S(i.bookings)}),(0,s.jsx)(`span`,{className:`ac-bookings-label`,children:`bookings`}),l>0&&(0,s.jsxs)(`span`,{className:`ac-college-count`,children:[l,` `,l===1?`college`:`colleges`]})]})]},r)})]}),j&&(0,s.jsxs)(`div`,{className:`ac-loading`,children:[(0,s.jsx)(`span`,{}),`Loading month…`]}),(0,s.jsxs)(`div`,{className:`ac-legend`,children:[(0,s.jsxs)(`span`,{children:[(0,s.jsx)(`i`,{className:`ac-dot ac-dot-done`}),`All published`]}),(0,s.jsxs)(`span`,{children:[(0,s.jsx)(`i`,{className:`ac-dot ac-dot-pending`}),`Pending publish`]}),(0,s.jsxs)(`span`,{children:[(0,s.jsx)(`i`,{className:`ac-scale`}),`Darker = more bookings`]}),(N||z)&&!j&&(0,s.jsxs)(`span`,{className:`ac-syncing`,children:[(0,s.jsx)(`i`,{}),z?`Updating with latest data…`:`Fetching live bookings…`]}),(0,s.jsx)(`span`,{className:`ac-legend-hint`,children:`Click a day for colleges and session details`})]})]})]}),Q&&$&&(0,s.jsxs)(s.Fragment,{children:[(0,s.jsx)(`div`,{className:`ac-scrim`,onClick:()=>J(null)}),(0,s.jsxs)(`aside`,{className:`ac-panel`,role:`dialog`,"aria-label":`Day details`,children:[(0,s.jsxs)(`div`,{className:`ac-panel-head`,children:[(0,s.jsxs)(`div`,{children:[(0,s.jsx)(`div`,{className:`ac-panel-kicker`,children:$.toLocaleDateString(`en-IN`,{weekday:`long`})}),(0,s.jsx)(`div`,{className:`ac-panel-title`,children:$.toLocaleDateString(`en-IN`,{day:`numeric`,month:`long`,year:`numeric`})})]}),(0,s.jsx)(`button`,{className:`ac-icon-btn`,"aria-label":`Close`,onClick:()=>J(null),children:`✕`})]}),(0,s.jsxs)(`div`,{className:`ac-panel-stats`,children:[(0,s.jsx)(E,{label:`Bookings`,value:Q.bookings,color:`#3b82f6`}),(0,s.jsx)(E,{label:`Sessions`,value:Q.sessions,color:`#7c3aed`}),(0,s.jsx)(E,{label:`Published`,value:Q.published,color:`#00a87e`}),(0,s.jsx)(E,{label:`To publish`,value:Q.toPublish,color:`#d97706`})]}),Q.sessions>0&&(0,s.jsxs)(`div`,{className:`ac-panel-progress`,children:[(0,s.jsx)(w,{done:Q.published,total:Q.sessions}),(0,s.jsxs)(`span`,{children:[Math.round(Q.published/Q.sessions*100),`% of sessions published`]})]}),(0,s.jsxs)(`div`,{className:`ac-panel-section`,children:[`Colleges · `,Q.colleges.size]}),(0,s.jsx)(`ol`,{className:`ac-panel-list`,children:[...Q.colleges].sort().map(e=>(0,s.jsx)(`li`,{children:e},e))})]})]})]})}var S=e=>Number(e||0).toLocaleString(`en-IN`);function C({dir:e}){return(0,s.jsx)(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2.5`,strokeLinecap:`round`,strokeLinejoin:`round`,children:(0,s.jsx)(`path`,{d:e===`left`?`M15 18l-6-6 6-6`:`M9 18l6-6-6-6`})})}function w({done:e,total:t}){let n=t?Math.min(100,e/t*100):0,r=t&&e>=t?`#00c896`:`#f5a623`;return(0,s.jsx)(`div`,{className:`ac-bar`,children:(0,s.jsx)(`div`,{style:{width:`${n}%`,background:r}})})}function T({label:e,value:t,accent:n=`#0f172a`,loading:r}){return(0,s.jsxs)(`div`,{className:`ac-tile`,children:[(0,s.jsx)(`div`,{className:`ac-tile-label`,children:e}),(0,s.jsx)(`div`,{className:`ac-tile-value`,style:{color:n},children:r?`—`:S(t)})]})}function E({label:e,value:t,color:n}){return(0,s.jsxs)(`div`,{className:`ac-pstat`,children:[(0,s.jsx)(`div`,{className:`ac-pstat-value`,style:{color:n},children:S(t)}),(0,s.jsx)(`div`,{className:`ac-pstat-label`,children:e})]})}var ee=`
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

  .ac-cell { position: relative; min-height: 112px; padding: 10px 12px 12px; display: flex; flex-direction: column; background: #fff;
    border-right: 1px solid #f1f4f8; border-bottom: 1px solid #f1f4f8; outline: none;
    transition: background-color .14s ease, box-shadow .14s ease; }
  .ac-grid > .ac-cell:nth-child(7n) { border-right: none; }
  .ac-cell-weekend { background: #fcfdfe; }
  .ac-cell:hover { box-shadow: inset 0 0 0 1px #7fdcc0; }
  .ac-has-data { cursor: pointer; }
  .ac-has-data:focus-visible { box-shadow: inset 0 0 0 2px #00c896; }
  .ac-selected, .ac-selected:hover { box-shadow: inset 0 0 0 2px #00c896; }
  .ac-out { background: #fbfcfd; }
  .ac-out:hover { background: #fbfcfd; box-shadow: none; }
  .ac-out .ac-daynum { color: #cbd5e1; }

  .ac-cell-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .ac-daynum { font: 600 12.5px 'Inter', sans-serif; color: #334155; min-width: 24px; height: 24px;
    display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; }
  .ac-today { background: #00c896; color: #fff; font-weight: 700; box-shadow: 0 2px 6px rgba(0,200,150,.35); }
  .ac-cell-body { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 2px; animation: fadeIn .2s ease; }
  .ac-bookings-num { font: 800 22px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.6px; line-height: 1.1; }
  .ac-bookings-label { font: 500 10.5px 'Inter', sans-serif; color: #64748b; }
  .ac-college-count { margin-top: 6px; font: 500 10.5px 'Inter', sans-serif; color: #64748b; }

  .ac-bar { height: 6px; background: #eef2f7; border-radius: 999px; overflow: hidden; }
  .ac-bar > div { height: 100%; border-radius: 999px; transition: width .4s ease; }

  .ac-loading { position: absolute; inset: 18px; display: flex; align-items: center; justify-content: center; gap: 10px;
    background: rgba(255,255,255,.7); border-radius: 10px; font: 500 13px 'Inter', sans-serif; color: #64748b; }
  .ac-loading span { width: 16px; height: 16px; border-radius: 50%; border: 2px solid #d1f5e9; border-top-color: #00c896;
    animation: acSpin .8s linear infinite; }
  @keyframes acSpin { to { transform: rotate(360deg); } }

  .ac-legend { display: flex; align-items: center; gap: 18px; margin-top: 14px; padding: 0 4px;
    font: 500 11.5px 'Inter', sans-serif; color: #64748b; }
  .ac-legend span { display: inline-flex; align-items: center; gap: 6px; }
  .ac-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
  .ac-dot-done { background: #00c896; }
  .ac-dot-pending { background: #f5a623; }
  .ac-scale { width: 34px; height: 8px; border-radius: 4px; display: inline-block;
    background: linear-gradient(90deg, rgba(0,200,150,.04), rgba(0,200,150,.34)); border: 1px solid #e2e8f0; }
  .ac-syncing { color: #64748b; }
  .ac-syncing i { width: 10px; height: 10px; border-radius: 50%; border: 2px solid #d1f5e9; border-top-color: #00c896; animation: acSpin .8s linear infinite; display: inline-block; }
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
  @media (max-width: 700px) {
    .ac-nav { margin-left: 0; width: 100%; justify-content: space-between; padding: 0 0 14px; }
    .ac-card { padding: 10px; }
    .ac-cell { min-height: 64px; padding: 6px 4px; }
    .ac-weekday { padding: 8px 2px; text-align: center; font-size: 9.5px; }
    .ac-cell-top { justify-content: center; position: relative; }
    .ac-cell-top .ac-dot { position: absolute; top: 0; right: 0; width: 6px; height: 6px; }
    .ac-bookings-num { font-size: 13px; }
    .ac-bookings-label, .ac-college-count { display: none; }
    .ac-legend { flex-wrap: wrap; gap: 8px 14px; }
    .ac-legend-hint { margin-left: 0; width: 100%; }
    .ac-panel { width: 100%; max-width: 100vw; }
  }
`;export{x as default};