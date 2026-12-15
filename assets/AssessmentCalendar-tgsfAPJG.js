import{D as e,R as t,r as n,w as r,z as i}from"./index-Ch_N_Om-.js";import{t as a}from"./client-BgRUyJlE.js";var o=i(t()),s=n(),c=6e4,l=3e4,u=4320*60*1e3,d=new Map,f=e=>`acal:v1:${e}`;function p(e){try{let t=JSON.parse(localStorage.getItem(f(e))||`null`);return!t||Date.now()-t.ts>u?null:new Map(t.days.map(([e,t])=>[e,{colleges:new Set(t.c),bookings:t.b,sessions:t.s,published:t.p,toPublish:t.t}]))}catch{return null}}function m(e,t,n){try{let r=[];t.forEach((e,t)=>{t.startsWith(n)&&r.push([t,{c:[...e.colleges],b:e.bookings,s:e.sessions,p:e.published,t:e.toPublish}])}),localStorage.setItem(f(e),JSON.stringify({ts:Date.now(),days:r}))}catch{}}var h=[`January`,`February`,`March`,`April`,`May`,`June`,`July`,`August`,`September`,`October`,`November`,`December`],g=[`MO`,`TU`,`WE`,`TH`,`FR`,`SA`,`SU`];function _(e){return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}`}function v(e){return new Date(e.getFullYear(),e.getMonth(),1)}function y(e){return new Date(e.getFullYear(),e.getMonth()+1,0)}function b(e){let t=v(e),n=y(e),r=(t.getDay()+6)%7,i=[];for(let e=0;e<r;e++){let n=new Date(t);n.setDate(n.getDate()-(r-e)),i.push({date:n,inMonth:!1})}for(let e=1;e<=n.getDate();e++)i.push({date:new Date(t.getFullYear(),t.getMonth(),e),inMonth:!0});for(;i.length%7!=0;){let e=new Date(i[i.length-1].date);e.setDate(e.getDate()+1),i.push({date:e,inMonth:!1})}return i}function x({S:t,showToast:n}){let[i,u]=(0,o.useState)(()=>v(new Date)),[f,x]=(0,o.useState)([]),[O,k]=(0,o.useState)([]),[A,j]=(0,o.useState)([]),[M,N]=(0,o.useState)(!0),[P,F]=(0,o.useState)(!1),[I,L]=(0,o.useState)(null),[R,z]=(0,o.useState)(null),[B,V]=(0,o.useState)(!1),H=_(v(i)),U=(0,o.useRef)(0),W=(0,o.useCallback)(async t=>{let i=_(v(t)),o=_(y(t)),s=++U.current,u=()=>s!==U.current,f=d.get(i);if(f){if(x(f.bookings),k(f.sessions),j(f.db),L(i),N(!1),Date.now()-f.ts<c)return}else{let e=p(i);z(e),L(null),N(!e),V(!!e)}let m={ts:Date.now(),bookings:f?.bookings||[],sessions:f?.sessions||[],db:f?.db||[]},h=Promise.all([r(i,o),e(i,o)]).then(([e,t])=>{m.bookings=e||[],m.sessions=t||[],!u()&&(x(m.bookings),k(m.sessions),L(i),N(!1),V(!1))});F(!0);let g=Promise.race([a.get(`/api/bookings/fetch-db-range?from=${i}&to=${o}`).catch(()=>null),new Promise(e=>setTimeout(()=>e(null),l))]).then(e=>{m.db=e?.rows||[],!u()&&(j(m.db),F(!1))});try{await h,await g,d.set(i,m)}catch(e){u()||(n(e.message||`Failed to load calendar data.`,`error`),N(!1),V(!1))}},[n]);(0,o.useEffect)(()=>{W(i)},[i,W]);let G=(0,o.useMemo)(()=>{if(I!==H)return R||new Map;let e=new Map,t=t=>(e.has(t)||e.set(t,{colleges:new Set,bookings:0,sessions:0,published:0,toPublish:0}),e.get(t)),n=new Set;return f.forEach(e=>{if(!e.contestDate)return;n.add(e.contestDate);let r=t(e.contestDate);r.bookings++,e.campus&&r.colleges.add(e.campus)}),O.forEach(e=>{if(!e.dateOfAssessment)return;let n=t(e.dateOfAssessment);n.sessions++,e.publishStatus===`published`?n.published++:n.toPublish++}),A.forEach(e=>{let r=e.contest_date;if(!r||n.has(r))return;let i=t(r);i.bookings+=Number(e.cnt)||0,e.campus&&i.colleges.add(e.campus)}),e},[f,O,A,I,H,R]);(0,o.useEffect)(()=>{I===H&&!M&&!P&&m(H,G,H.slice(0,7))},[I,H,M,P,G]);let te=(0,o.useMemo)(()=>b(i),[i]),K=_(new Date),[q,J]=(0,o.useState)(null);(0,o.useEffect)(()=>{if(!q)return;let e=e=>{e.key===`Escape`&&J(null)};return window.addEventListener(`keydown`,e),()=>window.removeEventListener(`keydown`,e)},[q]),(0,o.useEffect)(()=>{J(null)},[i]);let Y=(0,o.useMemo)(()=>{let e=_(i).slice(0,7),t={days:0,bookings:0,sessions:0,published:0,toPublish:0};return G.forEach((n,r)=>{r.startsWith(e)&&((n.bookings>0||n.sessions>0)&&t.days++,t.bookings+=n.bookings,t.sessions+=n.sessions,t.published+=n.published,t.toPublish+=n.toPublish)}),t},[G,i]),X=(0,o.useMemo)(()=>{let e=_(i).slice(0,7),t=0;return G.forEach((n,r)=>{r.startsWith(e)&&(t=Math.max(t,n.bookings))}),t},[G,i]),ne=_(i).slice(0,7)===K.slice(0,7),Z=e=>u(t=>new Date(t.getFullYear(),t.getMonth()+e,1)),Q=q?G.get(q):null,$=q?new Date(`${q}T00:00:00`):null;return(0,s.jsxs)(`div`,{style:{animation:`fadeIn 0.2s ease`},children:[(0,s.jsx)(`style`,{children:ee}),(0,s.jsxs)(`div`,{style:t.header,children:[(0,s.jsx)(`span`,{style:t.headerTitle,children:`Assessment Calendar`}),(0,s.jsxs)(`div`,{className:`ac-nav`,children:[(0,s.jsx)(`button`,{className:`ac-today-btn`,disabled:ne,onClick:()=>u(v(new Date)),children:`Today`}),(0,s.jsxs)(`div`,{className:`ac-seg`,children:[(0,s.jsx)(`button`,{className:`ac-seg-btn`,"aria-label":`Previous month`,onClick:()=>Z(-1),children:(0,s.jsx)(C,{dir:`left`})}),(0,s.jsxs)(`span`,{className:`ac-month-label`,children:[h[i.getMonth()],` `,(0,s.jsx)(`span`,{children:i.getFullYear()})]}),(0,s.jsx)(`button`,{className:`ac-seg-btn`,"aria-label":`Next month`,onClick:()=>Z(1),children:(0,s.jsx)(C,{dir:`right`})})]})]})]}),(0,s.jsxs)(`div`,{style:t.body,children:[(0,s.jsxs)(`div`,{className:`ac-summary`,children:[(0,s.jsx)(E,{icon:`calendar`,tone:`teal`,label:`Assessment days`,value:Y.days,loading:M}),(0,s.jsx)(E,{icon:`users`,tone:`blue`,label:`Bookings`,value:Y.bookings,loading:M}),(0,s.jsx)(E,{icon:`layers`,tone:`violet`,label:`Sessions`,value:Y.sessions,loading:M}),(0,s.jsxs)(`div`,{className:`ac-tile ac-tone-green`,children:[(0,s.jsx)(`span`,{className:`ac-tile-icon`,children:(0,s.jsx)(w,{name:`check`})}),(0,s.jsxs)(`div`,{className:`ac-tile-main`,children:[(0,s.jsx)(`div`,{className:`ac-tile-label`,children:`Published`}),(0,s.jsxs)(`div`,{className:`ac-tile-value`,children:[M?`—`:Y.sessions?`${Math.round(Y.published/Y.sessions*100)}%`:`—`,!M&&Y.toPublish>0&&(0,s.jsxs)(`span`,{className:`ac-tile-note`,children:[S(Y.toPublish),` pending`]})]}),(0,s.jsx)(T,{done:M?0:Y.published,total:M?0:Y.sessions})]})]})]}),(0,s.jsxs)(`div`,{className:`ac-card`,children:[(0,s.jsxs)(`div`,{className:`ac-card-head`,children:[(0,s.jsxs)(`div`,{className:`ac-card-title`,children:[h[i.getMonth()],` `,i.getFullYear(),(0,s.jsx)(`span`,{children:M?`Loading…`:`${Y.days} assessment ${Y.days===1?`day`:`days`}`})]}),(0,s.jsxs)(`div`,{className:`ac-legend`,children:[(0,s.jsxs)(`span`,{children:[(0,s.jsx)(`i`,{className:`ac-dot ac-dot-done`}),`All published`]}),(0,s.jsxs)(`span`,{children:[(0,s.jsx)(`i`,{className:`ac-dot ac-dot-pending`}),`Pending publish`]}),(0,s.jsxs)(`span`,{children:[(0,s.jsx)(`i`,{className:`ac-vol-key`}),`Bookings vs busiest day`]})]})]}),(0,s.jsxs)(`div`,{className:`ac-grid`,children:[g.map((e,t)=>(0,s.jsx)(`div`,{className:`ac-weekday${t>=5?` ac-weekend`:``}`,children:e},e)),te.map(({date:e,inMonth:t},n)=>{let r=_(e),i=t?G.get(r):null,a=!!i&&(i.bookings>0||i.sessions>0),o=r===K,c=n%7>=5,l=i?i.colleges.size:0,u=a&&i.sessions>0&&i.toPublish===0,d=a&&!M&&X?Math.max(6,i.bookings/X*100):0,f=[`ac-cell`];t||f.push(`ac-out`),c&&f.push(`ac-cell-weekend`),a&&f.push(`ac-has-data`),o&&f.push(`ac-is-today`),q===r&&f.push(`ac-selected`);let p=()=>a&&J(r===q?null:r);return(0,s.jsxs)(`div`,{className:f.join(` `),role:a?`button`:void 0,tabIndex:a?0:void 0,"aria-label":a?`${e.toDateString()}: ${i.bookings} bookings, ${i.sessions} sessions`:void 0,onClick:p,onKeyDown:e=>{a&&(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),p())},children:[(0,s.jsxs)(`div`,{className:`ac-cell-top`,children:[(0,s.jsx)(`span`,{className:`ac-daynum${o?` ac-today`:``}`,children:e.getDate()}),a&&!M&&i.sessions>0&&(0,s.jsxs)(`span`,{className:`ac-chip ${u?`ac-chip-done`:`ac-chip-pending`}`,title:u?`All sessions published`:`${i.toPublish} sessions pending`,children:[(0,s.jsx)(`i`,{className:`ac-dot ${u?`ac-dot-done`:`ac-dot-pending`}`}),(0,s.jsx)(`b`,{children:u?`Published`:`${i.toPublish} pending`})]})]}),a&&!M&&(0,s.jsxs)(`div`,{className:`ac-cell-body`,children:[(0,s.jsxs)(`div`,{className:`ac-bookings`,children:[(0,s.jsx)(`span`,{className:`ac-bookings-num`,children:S(i.bookings)}),(0,s.jsx)(`span`,{className:`ac-bookings-label`,children:`bookings`})]}),(0,s.jsxs)(`div`,{className:`ac-meta`,children:[l>0&&(0,s.jsxs)(`span`,{children:[l,` `,l===1?`college`:`colleges`]}),l>0&&i.sessions>0&&(0,s.jsx)(`em`,{}),i.sessions>0&&(0,s.jsxs)(`span`,{children:[S(i.sessions),` `,i.sessions===1?`session`:`sessions`]})]})]}),d>0&&(0,s.jsx)(`div`,{className:`ac-vol`,children:(0,s.jsx)(`i`,{style:{width:`${d}%`}})})]},r)})]}),M&&(0,s.jsxs)(`div`,{className:`ac-loading`,children:[(0,s.jsx)(`span`,{}),`Loading month…`]}),(0,s.jsxs)(`div`,{className:`ac-foot`,children:[(P||B)&&!M&&(0,s.jsxs)(`span`,{className:`ac-syncing`,children:[(0,s.jsx)(`i`,{}),B?`Updating with latest data…`:`Fetching live bookings…`]}),(0,s.jsx)(`span`,{className:`ac-legend-hint`,children:`Click a day for colleges and session details`})]})]})]}),Q&&$&&(0,s.jsxs)(s.Fragment,{children:[(0,s.jsx)(`div`,{className:`ac-scrim`,onClick:()=>J(null)}),(0,s.jsxs)(`aside`,{className:`ac-panel`,role:`dialog`,"aria-label":`Day details`,children:[(0,s.jsxs)(`div`,{className:`ac-panel-head`,children:[(0,s.jsxs)(`div`,{children:[(0,s.jsx)(`div`,{className:`ac-panel-kicker`,children:$.toLocaleDateString(`en-IN`,{weekday:`long`})}),(0,s.jsx)(`div`,{className:`ac-panel-title`,children:$.toLocaleDateString(`en-IN`,{day:`numeric`,month:`long`,year:`numeric`})})]}),(0,s.jsx)(`button`,{className:`ac-icon-btn`,"aria-label":`Close`,onClick:()=>J(null),children:`✕`})]}),(0,s.jsxs)(`div`,{className:`ac-panel-body`,children:[(0,s.jsxs)(`div`,{className:`ac-panel-stats`,children:[(0,s.jsx)(D,{label:`Bookings`,value:Q.bookings,color:`#3b82f6`}),(0,s.jsx)(D,{label:`Sessions`,value:Q.sessions,color:`#7c3aed`}),(0,s.jsx)(D,{label:`Published`,value:Q.published,color:`#00a87e`}),(0,s.jsx)(D,{label:`To publish`,value:Q.toPublish,color:`#d97706`})]}),Q.sessions>0&&(0,s.jsxs)(`div`,{className:`ac-panel-progress`,children:[(0,s.jsxs)(`div`,{className:`ac-panel-progress-row`,children:[(0,s.jsx)(`span`,{children:`Publish progress`}),(0,s.jsxs)(`b`,{children:[Math.round(Q.published/Q.sessions*100),`%`]})]}),(0,s.jsx)(T,{done:Q.published,total:Q.sessions})]}),(0,s.jsxs)(`div`,{className:`ac-panel-section`,children:[`Colleges `,(0,s.jsx)(`span`,{children:Q.colleges.size})]}),(0,s.jsx)(`ol`,{className:`ac-panel-list`,children:[...Q.colleges].sort().map(e=>(0,s.jsx)(`li`,{children:e},e))})]})]})]})]})}var S=e=>Number(e||0).toLocaleString(`en-IN`);function C({dir:e}){return(0,s.jsx)(`svg`,{width:`14`,height:`14`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2.5`,strokeLinecap:`round`,strokeLinejoin:`round`,children:(0,s.jsx)(`path`,{d:e===`left`?`M15 18l-6-6 6-6`:`M9 18l6-6-6-6`})})}function w({name:e}){let t={width:18,height:18,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:2,strokeLinecap:`round`,strokeLinejoin:`round`};return e===`calendar`?(0,s.jsxs)(`svg`,{...t,children:[(0,s.jsx)(`rect`,{x:`3`,y:`4`,width:`18`,height:`18`,rx:`2`}),(0,s.jsx)(`line`,{x1:`16`,y1:`2`,x2:`16`,y2:`6`}),(0,s.jsx)(`line`,{x1:`8`,y1:`2`,x2:`8`,y2:`6`}),(0,s.jsx)(`line`,{x1:`3`,y1:`10`,x2:`21`,y2:`10`})]}):e===`users`?(0,s.jsxs)(`svg`,{...t,children:[(0,s.jsx)(`path`,{d:`M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2`}),(0,s.jsx)(`circle`,{cx:`9`,cy:`7`,r:`4`}),(0,s.jsx)(`path`,{d:`M23 21v-2a4 4 0 0 0-3-3.87`}),(0,s.jsx)(`path`,{d:`M16 3.13a4 4 0 0 1 0 7.75`})]}):e===`layers`?(0,s.jsxs)(`svg`,{...t,children:[(0,s.jsx)(`polygon`,{points:`12 2 2 7 12 12 22 7 12 2`}),(0,s.jsx)(`polyline`,{points:`2 17 12 22 22 17`}),(0,s.jsx)(`polyline`,{points:`2 12 12 17 22 12`})]}):(0,s.jsxs)(`svg`,{...t,children:[(0,s.jsx)(`path`,{d:`M22 11.08V12a10 10 0 1 1-5.93-9.14`}),(0,s.jsx)(`polyline`,{points:`22 4 12 14.01 9 11.01`})]})}function T({done:e,total:t}){let n=t?Math.min(100,e/t*100):0,r=t&&e>=t?`#00c896`:`#f5a623`;return(0,s.jsx)(`div`,{className:`ac-bar`,children:(0,s.jsx)(`div`,{style:{width:`${n}%`,background:r}})})}function E({icon:e,tone:t,label:n,value:r,loading:i}){return(0,s.jsxs)(`div`,{className:`ac-tile ac-tone-${t}`,children:[(0,s.jsx)(`span`,{className:`ac-tile-icon`,children:(0,s.jsx)(w,{name:e})}),(0,s.jsxs)(`div`,{className:`ac-tile-main`,children:[(0,s.jsx)(`div`,{className:`ac-tile-label`,children:n}),(0,s.jsx)(`div`,{className:`ac-tile-value`,children:i?`—`:S(r)})]})]})}function D({label:e,value:t,color:n}){return(0,s.jsxs)(`div`,{className:`ac-pstat`,style:{"--tone":n},children:[(0,s.jsx)(`div`,{className:`ac-pstat-value`,style:{color:n},children:S(t)}),(0,s.jsx)(`div`,{className:`ac-pstat-label`,children:e})]})}var ee=`
  .ac-nav { margin-left: auto; display: flex; align-items: center; gap: 10px; padding: 14px 0; }
  .ac-seg { display: inline-flex; align-items: center; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;
    padding: 3px; box-shadow: 0 1px 2px rgba(15,23,42,.04); }
  .ac-seg-btn { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px;
    border: none; background: transparent; color: #475569; cursor: pointer; }
  .ac-seg-btn:hover { background: #f1f5f9; color: #0f172a; }
  .ac-month-label { font-family: 'Inter', sans-serif; font-weight: 800; font-size: 14.5px; color: #0f172a;
    min-width: 138px; text-align: center; letter-spacing: -0.2px; }
  .ac-month-label span { color: #94a3b8; font-weight: 600; }
  .ac-icon-btn { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;
    border-radius: 9px; border: 1px solid #e2e8f0; background: #fff; color: #475569; cursor: pointer; font-size: 12px; }
  .ac-icon-btn:hover { background: #f8fafc; border-color: #cbd5e1; color: #0f172a; }
  .ac-today-btn { height: 38px; padding: 0 16px; border-radius: 12px; border: 1px solid #bfeedd; background: #f0fdf9;
    color: #047857; font: 700 12.5px 'Inter', sans-serif; cursor: pointer; }
  .ac-today-btn:disabled { background: #f8fafc; border-color: #e2e8f0; color: #a0aec0; }

  /* Summary tiles */
  .ac-summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
  .ac-tile { display: flex; align-items: center; gap: 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px;
    padding: 18px 20px; box-shadow: 0 1px 2px rgba(15,23,42,.04), 0 4px 14px rgba(15,23,42,.03); }
  .ac-tile-icon { width: 42px; height: 42px; border-radius: 12px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
    background: var(--tint); color: var(--ink); }
  .ac-tone-teal { --tint: #e6faf4; --ink: #00a87e; }
  .ac-tone-blue { --tint: #e8f1ff; --ink: #2563eb; }
  .ac-tone-violet { --tint: #f1eaff; --ink: #7c3aed; }
  .ac-tone-green { --tint: #e6faf4; --ink: #059669; }
  .ac-tile-main { min-width: 0; flex: 1; }
  .ac-tile-label { font: 600 10.5px 'Inter', sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #94a3b8; }
  .ac-tile-value { font: 800 26px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.8px; margin-top: 3px; line-height: 1.1;
    display: flex; align-items: baseline; gap: 8px; font-variant-numeric: tabular-nums; }
  .ac-tile-note { font: 600 11px 'Inter', sans-serif; color: #d97706; letter-spacing: 0; }
  .ac-tile .ac-bar { margin-top: 10px; }

  /* Calendar card */
  .ac-card { position: relative; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px;
    box-shadow: 0 1px 2px rgba(15,23,42,.04), 0 6px 20px rgba(15,23,42,.04); }
  .ac-card-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 16px; padding: 0 2px; }
  .ac-card-title { font: 800 17px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.4px; display: flex; align-items: baseline; gap: 10px; }
  .ac-card-title span { font: 500 12.5px 'Inter', sans-serif; color: #94a3b8; letter-spacing: 0; }
  .ac-legend { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font: 600 11px 'Inter', sans-serif; color: #64748b; }
  .ac-legend span { display: inline-flex; align-items: center; gap: 7px; padding: 5px 11px; border-radius: 999px; background: #f8fafc; border: 1px solid #edf1f6; }
  .ac-vol-key { width: 22px; height: 4px; border-radius: 4px; background: linear-gradient(90deg, #00c896, #5eead4); display: inline-block; }

  .ac-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border: 1px solid #e8edf3; border-radius: 12px; overflow: hidden; }
  .ac-weekday { padding: 11px 14px; font: 700 10.5px 'Inter', sans-serif; letter-spacing: .12em; color: #64748b;
    background: #f8fafc; border-bottom: 1px solid #e8edf3; }
  .ac-weekday.ac-weekend { color: #a0aec0; }

  .ac-cell { position: relative; min-height: 124px; padding: 10px 12px 14px; display: flex; flex-direction: column; background: #fff;
    border-right: 1px solid #eef2f6; border-bottom: 1px solid #eef2f6; outline: none; overflow: hidden;
    transition: background-color .15s ease, box-shadow .15s ease; }
  .ac-grid > .ac-cell:nth-child(7n) { border-right: none; }
  .ac-cell-weekend { background: #fbfcfe; }
  .ac-has-data { cursor: pointer; }
  .ac-has-data:hover { background: #f4fcf9; box-shadow: inset 0 0 0 1.5px #86e0c5; z-index: 1; }
  .ac-has-data:focus-visible { box-shadow: inset 0 0 0 2px #00c896; }
  .ac-selected, .ac-selected:hover { background: #effcf7; box-shadow: inset 0 0 0 2px #00c896; z-index: 1; }
  .ac-out { background: #fafbfc; }
  .ac-out .ac-daynum { color: #cbd5e1; }
  .ac-is-today::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: linear-gradient(90deg, #00c896, #34d9b0); }

  .ac-cell-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 24px; }
  .ac-daynum { font: 600 12.5px 'Inter', sans-serif; color: #475569; min-width: 24px; height: 24px; padding: 0 2px;
    display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; }
  .ac-today { background: #00c896; color: #fff; font-weight: 700; box-shadow: 0 2px 8px rgba(0,200,150,.4); }

  .ac-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px 3px 7px; border-radius: 999px; white-space: nowrap; }
  .ac-chip b { font: 700 10px 'Inter', sans-serif; letter-spacing: .01em; }
  .ac-chip-done { background: #e6faf3; color: #047857; }
  .ac-chip-pending { background: #fff4e0; color: #b45309; }

  .ac-cell-body { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 5px; padding-top: 4px; animation: fadeIn .2s ease; }
  .ac-bookings { display: flex; align-items: baseline; gap: 6px; }
  .ac-bookings-num { font: 800 24px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.9px; line-height: 1; font-variant-numeric: tabular-nums; }
  .ac-bookings-label { font: 500 11px 'Inter', sans-serif; color: #94a3b8; }
  .ac-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; font: 500 11px 'Inter', sans-serif; color: #64748b; }
  .ac-meta em { width: 3px; height: 3px; border-radius: 50%; background: #cbd5e1; }

  .ac-vol { position: absolute; left: 12px; right: 12px; bottom: 7px; height: 4px; border-radius: 4px; background: #eef2f6; overflow: hidden; }
  .ac-vol i { display: block; height: 100%; border-radius: 4px; background: linear-gradient(90deg, #00c896, #5eead4); transition: width .5s ease; }

  .ac-bar { height: 7px; background: #eef2f7; border-radius: 999px; overflow: hidden; }
  .ac-bar > div { height: 100%; border-radius: 999px; transition: width .4s ease; }

  .ac-loading { position: absolute; inset: 74px 20px 56px; display: flex; align-items: center; justify-content: center; gap: 10px;
    background: rgba(255,255,255,.72); border-radius: 12px; font: 500 13px 'Inter', sans-serif; color: #64748b; }
  .ac-loading span { width: 16px; height: 16px; border-radius: 50%; border: 2px solid #d1f5e9; border-top-color: #00c896;
    animation: acSpin .8s linear infinite; }
  @keyframes acSpin { to { transform: rotate(360deg); } }

  .ac-foot { display: flex; align-items: center; gap: 18px; margin-top: 14px; padding: 0 4px; font: 500 11.5px 'Inter', sans-serif; color: #64748b; }
  .ac-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
  .ac-dot-done { background: #00c896; }
  .ac-dot-pending { background: #f5a623; }
  .ac-syncing { display: inline-flex; align-items: center; gap: 7px; color: #64748b; }
  .ac-syncing i { width: 10px; height: 10px; border-radius: 50%; border: 2px solid #d1f5e9; border-top-color: #00c896; animation: acSpin .8s linear infinite; display: inline-block; }
  .ac-legend-hint { margin-left: auto; color: #a0aec0; }

  /* Day detail panel */
  .ac-scrim { position: fixed; inset: 0; background: rgba(15,23,42,.22); z-index: 300; animation: fadeIn .15s ease; }
  .ac-panel { position: fixed; top: 0; right: 0; bottom: 0; width: 400px; max-width: 92vw; background: #fff; z-index: 301;
    box-shadow: -16px 0 40px rgba(15,23,42,.14); overflow-y: auto; animation: acSlideIn .22s cubic-bezier(.2,.8,.2,1); }
  @keyframes acSlideIn { from { transform: translateX(24px); opacity: 0; } to { transform: none; opacity: 1; } }
  .ac-panel-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 24px 26px 20px;
    background: linear-gradient(135deg, #ecfdf7 0%, #f8fffc 60%, #fff 100%); border-bottom: 1px solid #e3f6ee; }
  .ac-panel-kicker { font: 700 11px 'Inter', sans-serif; letter-spacing: .1em; text-transform: uppercase; color: #00a87e; }
  .ac-panel-title { font: 800 21px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.5px; margin-top: 5px; }
  .ac-panel-body { padding: 22px 26px 28px; }
  .ac-panel-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .ac-pstat { position: relative; border: 1px solid #edf1f6; border-radius: 12px; padding: 14px 14px 12px; background: #fff; overflow: hidden; }
  .ac-pstat::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--tone); }
  .ac-pstat-value { font: 800 24px 'Inter', sans-serif; letter-spacing: -0.7px; font-variant-numeric: tabular-nums; }
  .ac-pstat-label { font: 600 10.5px 'Inter', sans-serif; letter-spacing: .07em; text-transform: uppercase; color: #94a3b8; margin-top: 3px; }
  .ac-panel-progress { margin-top: 16px; padding: 14px 16px; border-radius: 12px; background: #f8fafc; border: 1px solid #edf1f6; }
  .ac-panel-progress-row { display: flex; justify-content: space-between; margin-bottom: 9px; font: 600 12px 'Inter', sans-serif; color: #475569; }
  .ac-panel-progress-row b { color: #0f172a; font-weight: 800; }
  .ac-panel-section { display: flex; align-items: center; gap: 8px; margin: 26px 0 10px; font: 700 11px 'Inter', sans-serif;
    letter-spacing: .09em; text-transform: uppercase; color: #64748b; }
  .ac-panel-section span { background: #f1f5f9; color: #475569; border-radius: 999px; padding: 2px 9px; letter-spacing: 0; }
  .ac-panel-list { list-style: none; counter-reset: ac; display: flex; flex-direction: column; gap: 4px; }
  .ac-panel-list li { counter-increment: ac; display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 10px;
    border: 1px solid #f1f5f9; font: 500 13px 'Inter', sans-serif; color: #1e293b; }
  .ac-panel-list li:hover { background: #f8fafc; border-color: #e8edf3; }
  .ac-panel-list li::before { content: counter(ac); flex-shrink: 0; width: 22px; height: 22px; border-radius: 7px; background: #f1eaff; color: #7c3aed;
    display: inline-flex; align-items: center; justify-content: center; font: 700 10.5px 'Inter', sans-serif; }

  @media (max-width: 1300px) { .ac-chip b { display: none; } .ac-chip { padding: 0; background: none; } }
  @media (max-width: 1100px) { .ac-summary { grid-template-columns: repeat(2, 1fr); } .ac-legend-hint { display: none; } }
  @media (max-width: 700px) {
    .ac-nav { margin-left: 0; width: 100%; justify-content: space-between; padding: 0 0 14px; }
    .ac-seg { flex: 1; justify-content: space-between; }
    .ac-card { padding: 12px; border-radius: 14px; }
    .ac-card-head { margin-bottom: 12px; }
    .ac-card-title span { display: none; }
    .ac-tile { padding: 14px; gap: 10px; }
    .ac-tile-icon { width: 34px; height: 34px; }
    .ac-tile-value { font-size: 20px; }
    .ac-cell { min-height: 66px; padding: 6px 4px 10px; align-items: center; }
    .ac-weekday { padding: 8px 2px; text-align: center; font-size: 9.5px; letter-spacing: .05em; }
    .ac-cell-top { justify-content: center; position: relative; width: 100%; }
    .ac-chip { position: absolute; top: 0; right: 0; }
    .ac-bookings-num { font-size: 13px; letter-spacing: -0.3px; }
    .ac-bookings-label, .ac-meta { display: none; }
    .ac-cell-body { align-items: center; padding-top: 2px; }
    .ac-vol { left: 6px; right: 6px; bottom: 4px; height: 3px; }
    .ac-legend span { padding: 4px 9px; }
    .ac-panel { width: 100%; max-width: 100vw; }
  }
`;export{x as default};