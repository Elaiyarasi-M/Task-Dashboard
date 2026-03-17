import { useState, useEffect, useRef } from "react";
import { apiLogin, apiRegister, apiGetColumns, apiGetUsers,
         apiCreateCard, apiUpdateCard, apiUpdateProfile, apiDeleteUser } from './api.js';

// ── Google Fonts ──
const fontLink = document.createElement("link");
fontLink.href = "https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700&family=DM+Sans:wght@300;400;500&display=swap";
fontLink.rel = "stylesheet";
document.head.appendChild(fontLink);

const AVC = ['#6366f1','#f5576c','#4facfe','#f97316','#10b981','#8b5cf6','#ec4899','#06b6d4'];
const SC  = { 'Not Started':'bns','In Progress':'bot','On Track':'bir','In Research':'bir2','Complete':'bcp' };
const PRI_ORDER = {High:0,Medium:1,Low:2};

const INIT_COLUMNS = [
  {id:'todo',title:'To do',color:'#f59e0b',cards:[
    {id:1,title:'Project Set Up',desc:'VS code MERN Stack',status:'Not Started',priority:'Low',date:'2026-02-28',tags:['HTML','CSS','JS'],assignees:[],activity:[],comments_list:[]},
    {id:2,title:'Hosting',desc:'vercel and render',status:'Not Started',priority:'High',date:'2026-02-27',tags:['Vercel','Render'],assignees:[],activity:[],comments_list:[]},
  ]},
  {id:'inprogress',title:'In Progress',color:'#6366f1',cards:[
    {id:3,title:'Backend Project',desc:'node.js Express MongoDB',status:'In Progress',priority:'Medium',date:'2026-02-28',tags:['Node','Express','MongoDB'],assignees:[],activity:[],comments_list:[]},
  ]},
  {id:'done',title:'Done',color:'#10b981',cards:[
    {id:4,title:'UI Design',desc:'Figma wireframes and prototypes',status:'Complete',priority:'Low',date:'2026-01-15',tags:['Figma','Design'],assignees:[],activity:[],comments_list:[]},
    {id:5,title:'Database Schema',desc:'MongoDB schema design',status:'Complete',priority:'Medium',date:'2026-01-20',tags:['MongoDB'],assignees:[],activity:[],comments_list:[]},
  ]},
];

function avc(id){let h=0;for(const c of(id||''))h=(h*31+c.charCodeAt(0))&0xffff;return AVC[h%AVC.length];}
function isExpired(d){return d?new Date(d)<new Date():false;}
function fmtDate(d){return d&&d!=='TBD'?d:'TBD';}
function dlMonthDay(d){const dt=new Date(d);return{month:dt.toLocaleString('en',{month:'short'}).toUpperCase(),day:dt.getDate()};}
function totalCards(cols){return cols.reduce((s,c)=>s+c.cards.length,0);}
function completedCards(cols){return(cols.find(c=>c.id==='done')?.cards||[]).length;}
function loadUsers(){try{return JSON.parse(localStorage.getItem('pupa_users')||'[]');}catch{return[];}}
function saveUsers(u){localStorage.setItem('pupa_users',JSON.stringify(u));}
function loadAdmin(){try{return JSON.parse(localStorage.getItem('pupa_admin')||'null');}catch{return null;}}
function saveAdmin(a){localStorage.setItem('pupa_admin',JSON.stringify(a));}

const ADMIN_EMAIL='admin@pupa.io';
function ensureAdminExists(){
  if(!loadAdmin()){saveAdmin({id:'admin_001',name:'Admin',email:ADMIN_EMAIL,pw:'admin123',initials:'AD',registeredAt:new Date().toLocaleString(),lastLogin:'—',isAdmin:true});}
  const users=loadUsers();
  const cleaned=users.filter(u=>u.isAdmin!==true&&u.email!==ADMIN_EMAIL);
  if(cleaned.length!==users.length)saveUsers(cleaned);
}

const css = `
*{box-sizing:border-box;margin:0;padding:0}
html,body,#root{height:100%;width:100%;overflow:hidden}body{font-family:'DM Sans',sans-serif;background:#f0f2f5;color:#1a1a2e}
:root{--coral:#FF4757;--coral-dark:#e03040;--cbg:rgba(255,71,87,.08);--purple:#6366f1;--purple-bg:rgba(99,102,241,.1);--bg:#f0f2f5;--white:#fff;--text:#1a1a2e;--muted:#8a8aaa;--border:#e4e7ef;--shadow:0 2px 12px rgba(0,0,0,.07);--shadow-lg:0 8px 32px rgba(0,0,0,.13);--sw:220px;--th:58px;}
#auth-wrap{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#f5f7fa,#e8ecf4);z-index:999}
.acard{display:flex;width:740px;max-width:96vw;min-height:450px;border-radius:20px;overflow:hidden;box-shadow:0 20px 64px rgba(0,0,0,.16)}
.apanel{flex:1;padding:50px 42px;display:flex;flex-direction:column;justify-content:center;background:#fff}
.apromo{flex:1;padding:50px 42px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;background:linear-gradient(145deg,#FF4757,#ff7043);color:#fff}
.apromo h2{font-family:'Sora',sans-serif;font-size:26px;font-weight:700;margin-bottom:12px}
.apromo p{font-size:13.5px;opacity:.92;line-height:1.65;margin-bottom:28px}
.pbtn{border:2px solid rgba(255,255,255,.9);background:transparent;color:#fff;padding:10px 32px;border-radius:50px;font-family:'Sora',sans-serif;font-size:12px;font-weight:700;letter-spacing:1px;cursor:pointer;transition:.2s}
.pbtn:hover{background:#fff;color:var(--coral)}
.apanel h1{font-family:'Sora',sans-serif;font-size:24px;font-weight:700;margin-bottom:4px}
.asub{font-size:13px;color:var(--muted);margin-bottom:14px}
.aerr{font-size:12px;color:var(--coral);min-height:16px;margin-bottom:8px}
.ainput{width:100%;padding:11px 14px;border:1.5px solid var(--border);border-radius:9px;font-family:'DM Sans',sans-serif;font-size:13.5px;color:var(--text);background:#fafafa;outline:none;transition:.2s;margin-bottom:11px}
.ainput:focus{border-color:var(--coral);box-shadow:0 0 0 3px rgba(255,71,87,.1);background:#fff}
.pwrap{position:relative;margin-bottom:11px}
.pwrap .ainput{margin-bottom:0;padding-right:40px}
.peye{position:absolute;right:12px;top:50%;transform:translateY(-50%);cursor:pointer;color:var(--muted);line-height:0;background:none;border:none}
.forgot{font-size:12px;color:var(--muted);text-align:center;margin-bottom:12px;cursor:pointer}
.forgot:hover{color:var(--coral)}
.abtn{width:100%;padding:12px;background:var(--coral);color:#fff;border:none;border-radius:50px;font-family:'Sora',sans-serif;font-size:12px;font-weight:700;letter-spacing:1.2px;cursor:pointer;transition:.2s}
.abtn:hover{background:var(--coral-dark)}
.role-toggle{display:flex;background:#f0f2f5;border-radius:50px;padding:4px;margin-bottom:22px;gap:2px}
.rtab{flex:1;padding:8px 0;border:none;background:none;border-radius:50px;font-family:'Sora',sans-serif;font-size:12px;font-weight:600;cursor:pointer;transition:.2s;color:var(--muted);display:flex;align-items:center;justify-content:center;gap:6px}
.rtab.active{background:#fff;color:var(--text);box-shadow:0 2px 8px rgba(0,0,0,.1)}
.rtab.admin-tab.active{background:var(--purple);color:#fff}
.admin-panel-wrap{background:linear-gradient(135deg,#1a1a2e,#16213e);min-height:100vh;display:flex;align-items:center;justify-content:center}
.admin-login-card{background:#fff;border-radius:20px;padding:48px 44px;width:420px;max-width:96vw;box-shadow:0 24px 80px rgba(0,0,0,.4)}
.admin-shield{width:36px;height:36px;background:var(--purple);border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.app-wrap{display:flex;height:100vh;width:100vw;flex-direction:row;position:fixed;inset:0}
.sidebar{width:var(--sw);background:var(--white);border-right:1px solid var(--border);display:flex;flex-direction:column;flex-shrink:0;overflow-y:auto;}
.sb-user{padding:14px 16px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px;}
.uav{width:36px;height:36px;border-radius:50%;overflow:hidden;background:var(--purple);display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:700;flex-shrink:0;}
.uname{font-size:13px;font-weight:600;line-height:1.3;color:var(--text)}
.uemail{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:130px}
.nav-sec{padding:10px 8px 2px}
.nav-lbl{font-size:11px;font-weight:600;color:var(--muted);padding:4px 8px 6px;display:flex;align-items:center;justify-content:space-between;}
.nav-lbl-add{width:18px;height:18px;border-radius:5px;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:14px;color:var(--muted);cursor:pointer;transition:.15s;}
.nav-lbl-add:hover{border-color:var(--purple);color:var(--purple)}
.nitem{display:flex;align-items:center;gap:9px;padding:7px 10px;border-radius:8px;font-size:13px;font-weight:500;color:var(--muted);cursor:pointer;transition:.15s;margin-bottom:1px;}
.nitem:hover{background:#f5f7fb;color:var(--text)}
.nitem.active{background:var(--purple-bg);color:var(--purple);font-weight:600}
.nbadge{margin-left:auto;background:var(--border);color:var(--muted);font-size:10px;font-weight:600;padding:1px 7px;border-radius:50px;}
.nitem.active .nbadge{background:var(--purple-bg);color:var(--purple)}
.sb-bot{margin-top:auto;padding:10px 8px;border-top:1px solid var(--border)}
.logout-item{display:flex;align-items:center;gap:9px;padding:7px 10px;border-radius:8px;font-size:13px;font-weight:500;color:var(--coral);cursor:pointer;transition:.15s;}
.logout-item:hover{background:var(--cbg)}
.main{flex:1;display:flex;flex-direction:column;overflow:hidden;min-width:0}
.topbar{height:var(--th);background:var(--white);border-bottom:1px solid var(--border);padding:0 24px;display:flex;align-items:center;gap:12px;flex-shrink:0;}
.tb-back{background:none;border:none;cursor:pointer;color:var(--muted);line-height:0;padding:4px;border-radius:6px;transition:.15s;display:flex;align-items:center;justify-content:center;}
.tb-back:hover{color:var(--text);background:#f0f2f5}
.bc{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted)}
.bcl{cursor:pointer;transition:.15s;background:none;border:none;color:var(--muted);font-size:13px;font-family:'DM Sans',sans-serif;}
.bcl:hover{color:var(--purple)}
.bc-sep{color:var(--border);font-size:14px}
.bc-cur{font-size:13px;font-weight:600;color:var(--text)}
.tsearch{margin-left:auto;display:flex;align-items:center;background:#f5f7fb;border:1.5px solid var(--border);border-radius:9px;padding:6px 12px;gap:8px;min-width:240px;transition:.2s;}
.tsearch:focus-within{border-color:var(--purple);background:#fff}
.tsearch input{background:none;border:none;outline:none;font-family:'DM Sans',sans-serif;font-size:13px;color:var(--text);flex:1;}
.tsearch input::placeholder{color:var(--muted)}
.tsearch-kbd{font-size:11px;color:var(--muted);background:#fff;border:1px solid var(--border);border-radius:4px;padding:1px 5px;white-space:nowrap;}
.ticon{cursor:pointer;color:var(--muted);line-height:0;padding:5px;border-radius:6px;transition:.15s;background:none;border:none;}
.ticon:hover{background:#f0f2f5;color:var(--text)}
.pview{display:none;flex:1;flex-direction:column;overflow:hidden}
.pview.active{display:flex}
.scroll-area{flex:1;overflow-y:auto;padding:20px 24px}
.scroll-area::-webkit-scrollbar{width:5px}
.scroll-area::-webkit-scrollbar-thumb{background:var(--border);border-radius:5px}
.phead{padding:18px 24px 0;display:flex;align-items:flex-start;gap:12px;flex-shrink:0;}
.phead h1{font-family:'Sora',sans-serif;font-size:24px;font-weight:700}
.phead p{font-size:12px;color:var(--muted);margin-top:4px}
.mavs{display:flex;margin-left:auto;align-items:center}
.mav{width:30px;height:30px;border-radius:50%;border:2px solid #fff;margin-left:-8px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff;flex-shrink:0;cursor:pointer;overflow:hidden;}
.mav:first-child{margin-left:0}
.mav-count{width:30px;height:30px;border-radius:50%;border:2px solid #fff;margin-left:-8px;background:#e8eaf0;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:var(--muted);flex-shrink:0;}
.phbtn{padding:7px 14px;border-radius:8px;font-family:'Sora',sans-serif;font-size:12px;font-weight:600;cursor:pointer;display:flex;align-items:center;gap:6px;transition:.15s;}
.phbtn.pu{background:var(--purple);color:#fff;border:none;margin-left:12px}
.phbtn.pu:hover{background:#4f46e5}
.phbtn.ol{background:#fff;color:var(--text);border:1.5px solid var(--border);margin-left:8px}
.phbtn.ol:hover{border-color:var(--purple);color:var(--purple)}
.vtabs{padding:12px 24px 0;display:flex;align-items:center;border-bottom:1px solid var(--border);flex-shrink:0;gap:0;}
.vtab{padding:8px 14px;font-size:13px;font-weight:500;color:var(--muted);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:.15s;display:flex;align-items:center;gap:5px;white-space:nowrap;background:none;border-left:none;border-right:none;border-top:none;font-family:'DM Sans',sans-serif;}
.vtab:hover{color:var(--text)}
.vtab.active{color:var(--purple);border-bottom:2px solid var(--purple);font-weight:600}
.ttools{margin-left:auto;display:flex;gap:6px;padding-bottom:8px;position:relative}
.toolbtn{padding:5px 12px;background:#fff;border:1.5px solid var(--border);border-radius:7px;font-size:12px;font-weight:500;cursor:pointer;color:var(--muted);display:flex;align-items:center;gap:5px;transition:.15s;font-family:'DM Sans',sans-serif;}
.toolbtn:hover{border-color:var(--purple);color:var(--purple)}
.toolbtn-dots{padding:5px 8px;background:#fff;border:1.5px solid var(--border);border-radius:7px;cursor:pointer;color:var(--muted);display:flex;align-items:center;transition:.15s;}
.toolbtn-dots:hover{border-color:var(--purple);color:var(--purple)}
.dd-menu{position:absolute;top:calc(100% + 6px);right:0;background:#fff;border:1.5px solid var(--border);border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.13);z-index:500;min-width:200px;padding:10px;}
.dd-label{font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px;padding:0 4px}
.dd-item{padding:7px 10px;border-radius:8px;cursor:pointer;font-size:13px;display:flex;align-items:center;gap:8px}
.dd-item:hover{background:#f5f7fb}
.dd-sep{border-top:1px solid var(--border);margin:8px 0}
.ov-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px;margin-bottom:20px}
.stat-card{background:#fff;border-radius:14px;padding:20px 22px;border:1px solid var(--border);position:relative;overflow:hidden}
.sc-icon{width:42px;height:42px;border-radius:11px;display:flex;align-items:center;justify-content:center;margin-bottom:12px}
.sc-num{font-family:'Sora',sans-serif;font-size:30px;font-weight:700;line-height:1;margin-bottom:5px}
.sc-lbl{font-size:12.5px;color:var(--muted)}
.sc-badge{position:absolute;top:18px;right:18px;font-size:11px;font-weight:600;padding:3px 9px;border-radius:50px;display:flex;align-items:center;gap:3px}
.sc-badge.up{background:rgba(16,185,129,.1);color:#065f46}
.ov-row2{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:20px}
.ov-card{background:#fff;border-radius:14px;border:1px solid var(--border);overflow:hidden}
.ov-card-head{padding:16px 18px 12px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border)}
.ov-card-head h3{font-family:'Sora',sans-serif;font-size:14px;font-weight:600}
.view-all{font-size:12px;color:var(--purple);cursor:pointer;font-weight:600;background:none;border:none;font-family:'DM Sans',sans-serif}
.view-all:hover{text-decoration:underline}
.donut-wrap{display:flex;align-items:center;justify-content:center;padding:20px}
.donut-rel{position:relative;display:flex;align-items:center;justify-content:center}
.donut-svg{transform:rotate(-90deg)}
.donut-center{position:absolute;text-align:center}
.donut-pct{font-family:'Sora',sans-serif;font-size:26px;font-weight:700}
.donut-sub{font-size:11px;color:var(--muted)}
.dist-row{padding:11px 18px;display:flex;align-items:center;gap:12px;border-top:1px solid var(--border)}
.dist-row:first-child{border-top:none}
.dist-lbl{font-size:13px;font-weight:500;width:90px}
.dist-bar-wrap{flex:1;background:#f0f2f5;border-radius:50px;height:7px;overflow:hidden}
.dist-bar{height:100%;border-radius:50px;transition:.6s}
.dist-cnt{font-size:12px;font-weight:600;color:var(--muted);width:60px;text-align:right}
.dl-item{padding:13px 18px;display:flex;align-items:center;gap:13px;cursor:pointer;transition:.15s;border-top:1px solid var(--border)}
.dl-item:first-child{border-top:none}
.dl-item:hover{background:#fafafa}
.dl-date{width:44px;height:48px;border-radius:9px;background:var(--cbg);display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0}
.dl-date .month{font-size:9px;font-weight:700;color:var(--coral);text-transform:uppercase}
.dl-date .day{font-family:'Sora',sans-serif;font-size:17px;font-weight:700;color:var(--coral);line-height:1}
.dl-info{flex:1;min-width:0}
.dl-title{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dl-sub{font-size:11.5px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dl-tags{display:flex;gap:6px;align-items:center;flex-shrink:0}
.expired-badge{font-size:10px;font-weight:700;padding:2px 8px;border-radius:50px;background:rgba(239,68,68,.1);color:#b91c1c;border:1px solid rgba(239,68,68,.2)}
.pri-badge{font-size:10px;font-weight:700;padding:2px 9px;border-radius:50px}
.pL{background:rgba(34,197,94,.1);color:#15803d}
.pM{background:rgba(245,158,11,.1);color:#92400e}
.pH{background:rgba(239,68,68,.1);color:#b91c1c}
.ra-item{padding:11px 18px;display:flex;align-items:flex-start;gap:12px;border-top:1px solid var(--border)}
.ra-item:first-child{border-top:none}
.ra-dot{width:9px;height:9px;border-radius:50%;flex-shrink:0;margin-top:4px}
.ra-text{font-size:13px;line-height:1.5;flex:1}
.ra-text strong{font-weight:600}
.ra-meta{font-size:11px;color:var(--muted);margin-top:3px}
.bwrap{flex:1;overflow-x:auto;overflow-y:hidden;padding:16px 20px;display:flex;gap:12px;align-items:flex-start;}
.bwrap::-webkit-scrollbar{height:6px}
.bwrap::-webkit-scrollbar-thumb{background:var(--border);border-radius:6px}
.col{background:#f8f9fc;border-radius:10px;min-width:290px;max-width:290px;display:flex;flex-direction:column;align-items:stretch;max-height:calc(100vh - 200px);border:1px solid #eaecf0;flex-shrink:0;transition:.15s;}
.col.dover{outline:2px dashed var(--purple);outline-offset:-3px;background:rgba(99,102,241,.03)}
.chead{padding:10px 12px;display:flex;align-items:center;gap:7px;background:#f8f9fc;border-radius:10px 10px 0 0;border-bottom:1px solid var(--border);}
.cdot{width:9px;height:9px;border-radius:50%;flex-shrink:0}
.ctitle{font-family:'Sora',sans-serif;font-size:13px;font-weight:600;color:var(--text)}
.ccnt{font-size:11px;font-weight:700;padding:1px 8px;border-radius:50px;margin-left:2px;}
.chead-acts{margin-left:auto;display:flex;align-items:center;gap:3px}
.cadd{background:none;border:none;cursor:pointer;color:var(--muted);font-size:18px;line-height:1;padding:2px 5px;border-radius:6px;transition:.15s;}
.cadd:hover{color:var(--purple);background:var(--purple-bg)}
.cmenu-btn{background:none;border:none;cursor:pointer;color:var(--muted);line-height:0;padding:4px;border-radius:6px;transition:.15s;}
.cmenu-btn:hover{background:#eef0f4;color:var(--text)}
.cards-list{flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:7px;min-height:40px;align-items:stretch;}
.cards-list::-webkit-scrollbar{width:3px}
.cards-list::-webkit-scrollbar-thumb{background:var(--border);border-radius:3px}
.tcard{background:#fff;border-radius:12px;padding:16px;border:1px solid #e8eaf0;cursor:pointer;transition:.15s;user-select:none;display:flex;flex-direction:column;width:100%;text-align:left;box-sizing:border-box;}
.tcard:hover{box-shadow:0 4px 20px rgba(0,0,0,.08);border-color:#d0d4e0}
.card-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;}
.sbadge{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;padding:3px 10px;border-radius:6px}
.sbadge .bd{width:6px;height:6px;border-radius:50%;flex-shrink:0}
.bns{background:rgba(100,100,130,.1);color:#555}.bns .bd{background:#888}
.bir{background:rgba(245,158,11,.12);color:#92400e}.bir .bd{background:#f59e0b}
.bir2{background:rgba(99,102,241,.12);color:#4338ca}.bir2 .bd{background:#6366f1}
.bot{background:rgba(251,146,60,.12);color:#c2410c}.bot .bd{background:#f97316}
.bcp{background:rgba(16,185,129,.1);color:#065f46}.bcp .bd{background:#10b981}
.ctit{font-family:'Sora',sans-serif;font-size:14px;font-weight:700;color:#1a1a2e;margin-bottom:5px;line-height:1.4;text-align:left;letter-spacing:-0.1px;}
.cdesc{font-size:12.5px;color:#8a8aaa;margin-bottom:13px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;text-align:left;font-weight:400;}
.assignee-row-card{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}
.assignee-lbl{font-size:12px;color:#8a8aaa;font-weight:400;}
.cavs{display:flex;align-items:center}
.cav{width:22px;height:22px;border-radius:50%;border:2px solid #fff;margin-left:-6px;font-size:8px;font-weight:700;display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0;}
.cav:first-child{margin-left:0}
.card-date-pri{display:flex;align-items:center;justify-content:space-between;margin-bottom:0;padding-bottom:10px;border-bottom:1px solid #f0f2f5;min-height:24px;}
.cdate-row{display:flex;align-items:center;gap:5px;font-size:12px;color:#8a8aaa;flex-wrap:nowrap;flex:1;min-width:0;}
.cdate-row svg{flex-shrink:0;opacity:.7}
.cdate-text{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;color:#8a8aaa;}
.exp-tag{display:inline-flex;align-items:center;font-size:9.5px;font-weight:700;padding:2px 7px;border-radius:4px;background:rgba(239,68,68,.1);color:#b91c1c;white-space:nowrap;flex-shrink:0;}
.pri-badge{font-size:10.5px;font-weight:600;padding:2px 10px;border-radius:50px;white-space:nowrap;flex-shrink:0}
.card-meta-row{display:flex;align-items:center;gap:14px;padding-top:10px;flex-wrap:nowrap;}
.card-meta-item{display:flex;align-items:center;gap:4px;font-size:11.5px;color:#8a8aaa;white-space:nowrap;}
.addcol{min-width:42px;max-width:42px;height:42px;background:#fff;border:1.5px dashed var(--border);border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;color:var(--muted);font-size:22px;transition:.15s;flex-shrink:0;align-self:flex-start;}
.addcol:hover{border-color:var(--purple);color:var(--purple);background:var(--purple-bg)}
.phpage{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:var(--muted);padding:40px}
.phpage h2{font-family:'Sora',sans-serif;font-size:20px;color:var(--text);font-weight:600}
.phpage p{font-size:13.5px;text-align:center;line-height:1.7;max-width:340px}
.overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,.25);z-index:1000;backdrop-filter:blur(1px)}
.overlay.open{display:flex;align-items:center;justify-content:center}
.overlay.open.doverlay{align-items:flex-start;justify-content:flex-end}
.modal{background:#fff;border-radius:16px;width:600px;max-width:96vw;max-height:92vh;overflow-y:auto;box-shadow:0 24px 80px rgba(0,0,0,.18);animation:su .22s ease}
.dmodal{position:fixed !important;top:0;right:0;bottom:0;width:520px;max-width:96vw;border-radius:0;max-height:100vh;height:100vh;animation:slideIn .25s ease;box-shadow:-4px 0 32px rgba(0,0,0,.12);display:flex;flex-direction:column;background:#fff;}
.dmodal .mbody{flex:1;overflow-y:auto}
@keyframes slideIn{from{transform:translateX(40px);opacity:0}to{transform:translateX(0);opacity:1}}
@keyframes su{from{transform:translateY(18px);opacity:0}to{transform:translateY(0);opacity:1}}
.mhead{padding:12px 18px;display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--border);position:sticky;top:0;background:#fff;z-index:1;flex-shrink:0;}
.mtitle{display:none}
.mhacts{display:flex;gap:4px;margin-left:auto}
.mact{background:none;border:none;cursor:pointer;color:var(--muted);line-height:0;padding:5px;border-radius:7px;transition:.15s;}
.mact:hover{color:var(--text);background:#f5f7fb}
.mclose{background:none;border:none;cursor:pointer;color:var(--muted);font-size:18px;line-height:1;padding:4px;transition:.15s;border-radius:6px;}
.mclose:hover{background:#f5f7fb;color:var(--text)}
.dmodal-title{font-family:'Sora',sans-serif;font-size:22px;font-weight:700;margin-bottom:20px;line-height:1.3;color:var(--text)}
.mbody{padding:20px 22px 32px}
.drow{display:flex;align-items:center;gap:0;margin-bottom:14px;min-height:28px}
.dlbl{width:140px;flex-shrink:0;font-size:13px;color:var(--muted);font-weight:400;display:flex;align-items:center;gap:7px;}
.dval{font-size:13px;color:var(--text);font-weight:500}
.descblock{background:#f7f8fa;border-radius:10px;padding:14px 16px;margin:14px 0;border:1px solid #eef0f4}
.descblock h4{font-size:13px;font-weight:600;margin-bottom:8px;color:var(--text)}
.descblock p{font-size:13px;color:#555;line-height:1.7}
.tag-pill{display:inline-flex;align-items:center;padding:3px 11px;border-radius:6px;font-size:12px;font-weight:500;background:#f0f2f5;color:var(--text);border:1px solid var(--border)}
.expired-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:50px;font-size:11px;font-weight:700;background:rgba(239,68,68,.1);color:#b91c1c;border:1px solid rgba(239,68,68,.2);margin-left:8px}
.atabs{display:flex;border-bottom:1px solid var(--border);margin:18px 0 0;gap:0}
.atab{padding:8px 4px;font-size:13px;font-weight:500;color:var(--muted);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:.15s;white-space:nowrap;background:none;border-left:none;border-right:none;border-top:none;font-family:'DM Sans',sans-serif;margin-right:16px;}
.atab:hover{color:var(--text)}
.atab.on{color:var(--purple);border-bottom:2px solid var(--purple);font-weight:600}
.apane{display:none;padding:14px 0}
.apane.on{display:block}
.act-day-label{font-size:12px;font-weight:600;color:var(--text);margin:12px 0 10px;}
.act-day-label:first-child{margin-top:0}
.aav{width:28px;height:28px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff}
.aitem{display:flex;gap:11px;margin-bottom:14px;align-items:flex-start}
.atxt{font-size:13px;line-height:1.5;flex:1}
.atxt strong{font-weight:600}
.atime{font-size:11px;color:var(--muted);margin-top:3px}
.cmtbox{margin-top:16px;border-top:1px solid var(--border);padding-top:14px}
.cmtrow{display:flex;gap:10px;align-items:flex-start}
.cmtiwrap{flex:1;border:1.5px solid var(--border);border-radius:10px;overflow:hidden;transition:.2s}
.cmtiwrap:focus-within{border-color:var(--purple)}
.cmti{width:100%;padding:9px 12px;border:none;outline:none;font-family:'DM Sans',sans-serif;font-size:13px;resize:none;min-height:38px;color:var(--text);background:#fafafa}
.cmtfoot{display:flex;justify-content:flex-end;padding:5px 9px;background:#fafafa;border-top:1px solid var(--border)}
.cmtsend{padding:5px 14px;background:var(--purple);color:#fff;border:none;border-radius:6px;font-family:'Sora',sans-serif;font-size:12px;font-weight:600;cursor:pointer;transition:.15s}
.cmtsend:hover{background:#4f46e5}
.apicker{position:fixed;background:#fff;border:1.5px solid var(--border);border-radius:13px;box-shadow:var(--shadow-lg);z-index:2001;width:230px;padding:12px;animation:su .15s ease}
.apsearch{width:100%;padding:8px 11px;border:1.5px solid var(--border);border-radius:8px;outline:none;font-family:'DM Sans',sans-serif;font-size:13px;margin-bottom:8px;transition:.2s}
.apsearch:focus{border-color:var(--purple)}
.aplist{display:flex;flex-direction:column;gap:2px;max-height:170px;overflow-y:auto}
.apitem{display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:8px;cursor:pointer;transition:.15s}
.apitem:hover{background:#f5f7fb}
.apitem.sel{background:var(--purple-bg)}
.apav{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff;flex-shrink:0}
.apname{font-size:13px;font-weight:500;flex:1}
.apchk{color:var(--purple);display:none}
.apitem.sel .apchk{display:block}
.avrow{display:flex;align-items:center;gap:6px;cursor:pointer;flex-wrap:wrap}
.avadd{width:26px;height:26px;border-radius:50%;border:1.5px dashed var(--muted);display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:15px;transition:.15s;flex-shrink:0;background:none}
.avrow:hover .avadd{border-color:var(--purple);color:var(--purple)}
.fgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.fg{display:flex;flex-direction:column;gap:6px}
.fg.full{grid-column:1/-1}
.flbl{font-size:11.5px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.5px}
.finput,.fsel,.ftarea{padding:10px 13px;border:1.5px solid var(--border);border-radius:9px;font-family:'DM Sans',sans-serif;font-size:13px;color:var(--text);background:#fafafa;outline:none;transition:.2s}
.finput:focus,.fsel:focus,.ftarea:focus{border-color:var(--purple);background:#fff}
.ftarea{resize:vertical;min-height:72px}
.mfoot{padding:13px 24px;border-top:1px solid var(--border);display:flex;gap:10px;justify-content:flex-end;position:sticky;bottom:0;background:#fff;border-radius:0 0 20px 20px}
.bcancl{padding:9px 18px;background:none;border:1.5px solid var(--border);border-radius:9px;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:500;cursor:pointer;color:var(--muted);transition:.15s}
.bcancl:hover{border-color:var(--text);color:var(--text)}
.bprimary{padding:9px 20px;background:var(--purple);color:#fff;border:none;border-radius:9px;font-family:'Sora',sans-serif;font-size:13px;font-weight:600;cursor:pointer;transition:.15s}
.bprimary:hover{background:#4f46e5}
.chip{display:inline-flex;padding:3px 10px;background:#f0f2f5;border-radius:50px;font-size:11.5px;color:var(--muted);margin-right:4px}
.admin-tbl{width:100%;border-collapse:collapse;font-size:13px}
.admin-tbl th{text-align:left;padding:9px 14px;font-size:11px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;border-bottom:2px solid var(--border);background:#f8f9fc}
.admin-tbl td{padding:11px 14px;border-bottom:1px solid var(--border);vertical-align:middle}
.admin-tbl tr:last-child td{border-bottom:none}
.admin-tbl tr:hover td{background:#fafafa}
.abadge{display:inline-flex;padding:3px 10px;border-radius:50px;font-size:11px;font-weight:600}
.abadge.reg{background:rgba(16,185,129,.1);color:#065f46}
.prof-new{max-width:900px;margin:0 auto;width:100%}
.prof-av-lg{width:90px;height:90px;border-radius:20px;background:var(--purple);display:flex;align-items:center;justify-content:center;font-family:'Sora',sans-serif;font-size:36px;font-weight:700;color:#fff;flex-shrink:0;}
.prof-field-lbl{font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.7px;margin-bottom:7px;display:flex;align-items:center;gap:6px;}
.delete-zone{background:#fff;border-radius:14px;border:1.5px solid rgba(239,68,68,.25);padding:22px 26px;margin-top:18px}
.delete-zone h3{font-family:'Sora',sans-serif;font-size:15px;font-weight:700;color:var(--coral);margin-bottom:8px;display:flex;align-items:center;gap:8px}
.delete-zone p{font-size:13px;color:var(--muted);margin-bottom:14px;line-height:1.6}
.btn-delete{padding:9px 20px;background:var(--coral);color:#fff;border:none;border-radius:9px;font-family:'Sora',sans-serif;font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;gap:8px;transition:.15s}
.btn-delete:hover{background:var(--coral-dark)}
.prof-edit-input{width:100%;padding:11px 14px;border:1.5px solid var(--border);border-radius:10px;font-family:'DM Sans',sans-serif;font-size:13.5px;font-weight:500;color:var(--text);background:#fff;outline:none;transition:.2s;}
.prof-edit-input:focus{border-color:var(--purple);box-shadow:0 0 0 3px rgba(99,102,241,.08)}
.prof-edit-input:disabled{background:#f5f7fb;color:var(--text);cursor:default;border-color:var(--border)}
.prof-edit-actions{display:flex;gap:10px;margin-top:20px;padding-top:18px;border-top:1px solid var(--border)}
.btn-save-profile{padding:10px 24px;background:var(--purple);color:#fff;border:none;border-radius:9px;font-family:'Sora',sans-serif;font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;gap:7px;transition:.15s;}
.btn-save-profile:hover{background:#4f46e5}
.btn-cancel-edit{padding:10px 20px;background:none;border:1.5px solid var(--border);border-radius:9px;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:500;cursor:pointer;color:var(--muted);transition:.15s;}
.btn-cancel-edit:hover{border-color:var(--text);color:var(--text)}
.btn-edit-profile{padding:10px 22px;background:#1a1a2e;color:#fff;border:none;border-radius:10px;font-family:'Sora',sans-serif;font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;gap:7px;transition:.15s;flex-shrink:0;}
.btn-edit-profile:hover{background:#2d2d4e}
.grp-label{font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;padding:6px 4px 4px}
.toast{position:fixed;top:22px;left:50%;transform:translateX(-50%);z-index:9999;padding:11px 26px;border-radius:50px;font-family:'Sora',sans-serif;font-size:13px;font-weight:600;box-shadow:0 8px 32px rgba(0,0,0,.18);animation:toastIn .3s ease;display:flex;align-items:center;gap:8px;pointer-events:none}
.toast.success{background:#10b981;color:#fff}
.toast.error{background:var(--coral);color:#fff}
@keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(-14px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
`;

const Icon = {
  eye:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  arrowLeft:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>,
  search:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  help:<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  bell:<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  dashboard:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  inbox:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>,
  calendar:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  tasks:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>,
  docs:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  meeting:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  profile:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  settings:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  admin:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  support:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  logout:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  dotsH:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>,
  clock:<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  star:<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  filter:<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
  group:<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="21" y1="10" x2="7" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/></svg>,
  sort:<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>,
  refresh:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>,
  flag:<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>,
  check:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
  addPerson:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="23" y1="11" x2="17" y2="11"/><line x1="20" y1="8" x2="20" y2="14"/></svg>,
  share:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>,
  overview:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>,
  board:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  list:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/></svg>,
  table:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/></svg>,
  timeline:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><polyline points="3 6 9 12 3 18"/></svg>,
  userGroup:<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>,
  cardIcon:<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>,
  cmtIcon:<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  linkIcon:<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
  fileIcon:<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  statusIcon:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M4.22 4.22l2.12 2.12m11.32 11.32 2.12 2.12M2 12h3m14 0h3M4.22 19.78l2.12-2.12M18.66 5.34l-2.12 2.12"/></svg>,
  priorityIcon:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  dueDateIcon:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  tagIcon:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>,
  assigneeIcon:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  download:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29"/></svg>,
};
function TaskCard({card,onDragStart,onDragEnd,onClick,users=[]}){
  const sc=SC[card.status]||'bns';
  const exp=isExpired(card.date);
  return(
    <div className="tcard" draggable onDragStart={e=>onDragStart(e,card.id)} onDragEnd={onDragEnd} onClick={()=>onClick(card.id)}>
      <div className="card-top">
        <span className={`sbadge ${sc}`}><span className="bd"/>{card.status}</span>
        <button style={{background:'none',border:'none',cursor:'pointer',color:'var(--muted)',lineHeight:0,padding:'2px'}} onClick={e=>e.stopPropagation()}>{Icon.dotsH}</button>
      </div>
      <div className="ctit">{card.title}</div>
      <div className="cdesc">{card.desc}</div>
      <div className="assignee-row-card">
        <span className="assignee-lbl">Assignees :</span>
        <div className="cavs">{(card.assignees||[]).slice(0,3).map(id=>{const u=users.find(u=>u.id===id||String(u._id)===String(id))||{initials:'?'};return<div key={id} className="cav" style={{background:avc(id)}}>{u.initials||'?'}</div>;})}</div>
      </div>
      <div className="card-date-pri">
        <div className="cdate-row">{Icon.flag}<span className="cdate-text">{fmtDate(card.date)}</span>{exp&&<span className="exp-tag">Expired</span>}</div>
        <span className={`pri-badge p${card.priority[0]}`}>{card.priority}</span>
      </div>
      <div className="card-meta-row">
        <div className="card-meta-item">{Icon.cmtIcon}<span>{(card.comments_list||[]).length} Comments</span></div>
        <div className="card-meta-item">{Icon.linkIcon}<span>{card.links||1} Links</span></div>
        <div className="card-meta-item">{Icon.fileIcon}<span>{card.files||'0/3'}</span></div>
      </div>
    </div>
  );
}

function Column({col,onAddCard,onDrop,onDragOver,onDragLeave,onCardClick,onDragStart,onDragEnd,isDragOver,filter,sortMode,groupMode,users=[]}){
  function getSortedFiltered(cards){
    let list=cards.slice();
    if(filter.type==='priority'&&filter.val!=='All')list=list.filter(c=>c.priority===filter.val);
    else if(filter.type==='status'&&filter.val!=='All'){if(filter.val==='Expired')list=list.filter(c=>isExpired(c.date));else list=list.filter(c=>c.status===filter.val);}
    if(sortMode==='date-asc')list.sort((a,b)=>new Date(a.date||'9999')-new Date(b.date||'9999'));
    else if(sortMode==='date-desc')list.sort((a,b)=>new Date(b.date||'0')-new Date(a.date||'0'));
    else if(sortMode==='pri-high')list.sort((a,b)=>(PRI_ORDER[a.priority]||99)-(PRI_ORDER[b.priority]||99));
    else if(sortMode==='pri-low')list.sort((a,b)=>(PRI_ORDER[b.priority]||99)-(PRI_ORDER[a.priority]||99));
    else if(sortMode==='title')list.sort((a,b)=>a.title.localeCompare(b.title));
    return list;
  }
  function renderCards(cards){
    const sorted=getSortedFiltered(cards);
    if(groupMode==='none')return sorted.map(c=><TaskCard key={c.id} card={c} onDragStart={onDragStart} onDragEnd={onDragEnd} onClick={onCardClick}/>);
    const groups={};
    sorted.forEach(c=>{const k=c[groupMode]||'Other';if(!groups[k])groups[k]=[];groups[k].push(c);});
    return Object.entries(groups).map(([k,cs])=>(<div key={k}><div className="grp-label">{k}</div>{cs.map(c=><TaskCard key={c.id} card={c} onDragStart={onDragStart} onDragEnd={onDragEnd} onClick={onCardClick}/>)}</div>));
  }
  return(
    <div className={`col${isDragOver?' dover':''}`} onDragOver={e=>{e.preventDefault();e.stopPropagation();onDragOver(col.id);}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))onDragLeave();}} onDrop={e=>{e.preventDefault();e.stopPropagation();onDrop(col.id);}}>
      <div className="chead">
        <div className="cdot" style={{background:col.color}}/>
        <span className="ctitle">{col.title}</span>
        <span className="ccnt" style={{background:col.color+'22',color:col.color}}>{col.cards.length}</span>
        <div className="chead-acts">
          <button className="cadd" onClick={()=>onAddCard(col.id)}>+</button>
          <button className="cmenu-btn">{Icon.dotsH}</button>
        </div>
      </div>
      <div className="cards-list">{renderCards(col.cards)}</div>
    </div>
  );
}

function DetailModal({card,columns,currentUser,onClose,onUpdate}){
  const [activeTab,setActiveTab]=useState('act');
  const [cmtText,setCmtText]=useState('');
  const [apOpen,setApOpen]=useState(false);
  const [apSearch,setApSearch]=useState('');
  const apRef=useRef(null);
  const apBtnRef=useRef(null);
  const [users,setUsers]=useState([]);

  useEffect(()=>{
    apiGetUsers().then(u=>{if(u&&!u.error)setUsers(u);else setUsers(loadUsers().filter(u=>u.isAdmin!==true&&u.email!==ADMIN_EMAIL));});
  },[]);

  function mem(id){return users.find(u=>u.id===id||(u._id&&String(u._id)===String(id)))||(currentUser?.id===id?currentUser:null)||{name:'Unknown',initials:'?',email:''};}

  function postComment(){
    if(!cmtText.trim())return;
    const now=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
    const uid=currentUser.id;
    const updatedCard={...card,comments_list:[...(card.comments_list||[]),{who:uid,text:cmtText.trim(),time:now,day:'Today'}],activity:[...(card.activity||[]),{who:uid,text:`added a comment`,time:now,date:'Today'}]};
    onUpdate(updatedCard);
    setCmtText('');
  }

  function toggleAssignee(uid){
    const assignees=card.assignees||[];
    const updated=assignees.includes(uid)?assignees.filter(a=>a!==uid):[...assignees,uid];
    onUpdate({...card,assignees:updated});
  }

  const regUsers=users.filter(u=>u.isAdmin!==true&&u.email!==ADMIN_EMAIL);
  if(currentUser&&!currentUser.isAdmin&&!regUsers.find(u=>u.id===currentUser.id))regUsers.unshift(currentUser);
  const filteredUsers=apSearch?regUsers.filter(u=>u.name.toLowerCase().includes(apSearch.toLowerCase())||u.email.toLowerCase().includes(apSearch.toLowerCase())):regUsers;
  const exp=isExpired(card.date);
  const displayDate=card.dueRange&&card.dueRange!=='TBD'&&card.dueRange!=='undefined'?card.dueRange:(card.date||'TBD');

  useEffect(()=>{
    function handler(e){if(apRef.current&&!apRef.current.contains(e.target)&&apBtnRef.current&&!apBtnRef.current.contains(e.target))setApOpen(false);}
    document.addEventListener('mousedown',handler);
    return()=>document.removeEventListener('mousedown',handler);
  },[]);

  const mine=[];
  columns.forEach(col=>col.cards.forEach(c=>{if((c.assignees||[]).includes(currentUser?.id))mine.push({card:c,col});}));
  const activityByDay={};
  (card.activity||[]).forEach(a=>{const key=a.date||a.day||'Today';if(!activityByDay[key])activityByDay[key]=[];activityByDay[key].push(a);});

  return(
    <div className="overlay open doverlay" onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div className="modal dmodal" onClick={e=>e.stopPropagation()}>
        <div className="mhead">
          <button className="mclose" onClick={onClose}>✕</button>
          <div className="mhacts"><button className="mact">{Icon.clock}</button><button className="mact">{Icon.star}</button><button className="mact">{Icon.dotsH}</button></div>
        </div>
        <div className="mbody">
          <div className="dmodal-title">{card.title}</div>
          {card.created&&<div className="drow"><span className="dlbl">{Icon.clock} Created time</span><span className="dval">{card.created}</span></div>}
          <div className="drow"><span className="dlbl">{Icon.statusIcon} Status</span><span className={`sbadge ${SC[card.status]||'bns'}`} style={{padding:'4px 12px'}}><span className="bd"/>{card.status}</span></div>
          <div className="drow"><span className="dlbl">{Icon.priorityIcon} Priority</span><span className={`pri-badge p${card.priority[0]}`} style={{padding:'4px 12px',borderRadius:6,fontSize:12.5}}>{card.priority}</span></div>
          <div className="drow"><span className="dlbl">{Icon.dueDateIcon} Due Date</span><span className="dval">{displayDate}{exp&&<span className="expired-pill">Expired</span>}</span></div>
          <div className="drow"><span className="dlbl">{Icon.tagIcon} Tags</span><div style={{display:'flex',flexWrap:'wrap',gap:6}}>{(card.tags||[]).map(t=><span key={t} className="tag-pill">{t}</span>)}</div></div>
          <div className="drow" style={{position:'relative'}}>
            <span className="dlbl">{Icon.assigneeIcon} Assignees</span>
            <div className="avrow" ref={apBtnRef} onClick={()=>setApOpen(o=>!o)}>
              <div className="cavs">{(card.assignees||[]).map(id=>{const u=mem(id);return<div key={id} className="cav" style={{background:avc(id),width:26,height:26,fontSize:9}}>{u.initials}</div>;})}</div>
              <button className="avadd">+</button>
            </div>
            {apOpen&&(
              <div className="apicker" ref={apRef} style={{position:'absolute',top:'100%',left:130,zIndex:2001}}>
                <input className="apsearch" placeholder="Search member…" value={apSearch} onChange={e=>setApSearch(e.target.value)}/>
                <div className="aplist">
                  {filteredUsers.length===0?<div style={{padding:10,fontSize:12.5,color:'var(--muted)',textAlign:'center'}}>No members yet.</div>
                    :filteredUsers.map(u=>{const sel=(card.assignees||[]).includes(u.id);return(<div key={u.id} className={`apitem${sel?' sel':''}`} onClick={()=>toggleAssignee(u.id)}><div className="apav" style={{background:avc(u.id)}}>{u.initials}</div><div className="apname">{u.name}</div>{sel&&<span className="apchk">{Icon.check}</span>}</div>);})}
                </div>
              </div>
            )}
          </div>
          <div className="descblock"><h4>Project Description</h4><p>{card.desc}</p></div>
          <div className="atabs">
            {[['act','Activity'],['myw','My Work'],['asgn','Assigned'],['cmt','Comments']].map(([k,label])=>(
              <button key={k} className={`atab${activeTab===k?' on':''}`} onClick={()=>setActiveTab(k)}>
                {label}{k==='cmt'&&(card.comments_list||[]).length>0&&<span style={{background:'var(--purple-bg)',color:'var(--purple)',fontSize:10,padding:'1px 7px',borderRadius:50,marginLeft:3}}>{(card.comments_list||[]).length}</span>}
              </button>
            ))}
          </div>
          <div className={`apane${activeTab==='act'?' on':''}`}>
            {Object.keys(activityByDay).length===0?<div style={{fontSize:13,color:'var(--muted)'}}>No activity yet.</div>
              :Object.entries(activityByDay).map(([day,acts])=>(<div key={day}><div className="act-day-label">{day}</div>{acts.map((a,i)=>{const m=mem(a.who);return(<div key={i} className="aitem"><div className="aav" style={{background:avc(a.who)}}>{m.initials}</div><div style={{flex:1}}><div className="atxt"><strong>{m.name}</strong>{' '}{a.text}</div><div className="atime">{a.time}</div></div></div>);})}</div>))}
          </div>
          <div className={`apane${activeTab==='myw'?' on':''}`}>
            {mine.length===0?<div style={{fontSize:13,color:'var(--muted)'}}>No tasks assigned to you.</div>
              :mine.map(({card:c,col})=>(<div key={c.id} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 0',borderBottom:'1px solid var(--border)'}}><span className={`sbadge ${SC[c.status]||'bns'}`} style={{fontSize:11}}><span className="bd"/>{c.status}</span><div style={{flex:1,fontSize:13,fontWeight:500}}>{c.title}</div><div style={{fontSize:11.5,color:'var(--muted)'}}>{col.title}</div></div>))}
          </div>
          <div className={`apane${activeTab==='asgn'?' on':''}`}>
            {(card.assignees||[]).length===0?<div style={{fontSize:13,color:'var(--muted)'}}>No assignees yet.</div>
              :(card.assignees||[]).map(uid=>{const m=mem(uid);return(<div key={uid} style={{display:'flex',alignItems:'center',gap:12,padding:'10px 0',borderBottom:'1px solid var(--border)'}}><div className="aav" style={{background:avc(uid)}}>{m.initials}</div><div><div style={{fontSize:13,fontWeight:600}}>{m.name}</div><div style={{fontSize:11.5,color:'var(--muted)'}}>{m.email}</div></div></div>);})}
          </div>
          <div className={`apane${activeTab==='cmt'?' on':''}`}>
            {(card.comments_list||[]).length===0?<div style={{fontSize:13,color:'var(--muted)',marginBottom:12}}>No comments yet.</div>
              :(card.comments_list||[]).map((cm,i)=>{const m=mem(cm.who);return(<div key={i} className="aitem"><div className="aav" style={{background:avc(cm.who)}}>{m.initials}</div><div style={{flex:1}}><div className="atxt"><strong>{m.name}</strong></div><div style={{fontSize:13,color:'var(--text)',margin:'3px 0'}}>{cm.text}</div><div className="atime">{cm.time} · {cm.day}</div></div></div>);})}
            <div className="cmtbox"><div className="cmtrow">
              <div className="aav" style={{background:currentUser?avc(currentUser.id):'#6366f1'}}>{currentUser?.initials||'U'}</div>
              <div className="cmtiwrap"><textarea className="cmti" placeholder="Write a comment…" rows={1} value={cmtText} onChange={e=>setCmtText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();postComment();}}}/><div className="cmtfoot"><button className="cmtsend" onClick={postComment}>Send</button></div></div>
            </div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateModal({columns,defaultColId,currentUser,onClose,onCreate}){
  const [title,setTitle]=useState('');
  const [desc,setDesc]=useState('');
  const [status,setStatus]=useState('Not Started');
  const [priority,setPriority]=useState('Low');
  const [date,setDate]=useState('');
  const [tags,setTags]=useState('');
  const [colId,setColId]=useState(defaultColId||columns[0]?.id||'');
  function submit(){
    if(!title.trim()){alert('Please enter a task title.');return;}
    const now=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
    const uid=currentUser?.id||'';
    onCreate({id:Date.now(),title:title.trim(),desc:desc.trim()||'No description.',status,priority,date:date||'',dueRange:date||'TBD',tags:tags?tags.split(',').map(t=>t.trim()).filter(Boolean):['Task'],assignees:uid?[uid]:[],activity:uid?[{who:uid,text:'created this task',time:now,date:'Today'}]:[],comments_list:[],created:new Date().toLocaleString()},colId);
    onClose();
  }
  return(
    <div className="overlay open" onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <div className="mhead"><div className="mtitle">Create New Task</div><button className="mclose" onClick={onClose}>✕</button></div>
        <div className="mbody">
          <div className="fgrid">
            <div className="fg full"><label className="flbl">Task Title</label><input className="finput" placeholder="Enter task title…" value={title} onChange={e=>setTitle(e.target.value)}/></div>
            <div className="fg full"><label className="flbl">Description</label><textarea className="ftarea" placeholder="Add a description…" value={desc} onChange={e=>setDesc(e.target.value)}/></div>
            <div className="fg"><label className="flbl">Status</label><select className="fsel" value={status} onChange={e=>setStatus(e.target.value)}>{['Not Started','In Progress','In Research','On Track','Complete'].map(s=><option key={s}>{s}</option>)}</select></div>
            <div className="fg"><label className="flbl">Priority</label><select className="fsel" value={priority} onChange={e=>setPriority(e.target.value)}>{['Low','Medium','High'].map(p=><option key={p}>{p}</option>)}</select></div>
            <div className="fg"><label className="flbl">Due Date</label><input className="finput" type="date" value={date} onChange={e=>setDate(e.target.value)}/></div>
            <div className="fg"><label className="flbl">Tags (comma-separated)</label><input className="finput" placeholder="HTML, CSS…" value={tags} onChange={e=>setTags(e.target.value)}/></div>
            <div className="fg full"><label className="flbl">Column</label><select className="fsel" value={colId} onChange={e=>setColId(e.target.value)}>{columns.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></div>
          </div>
        </div>
        <div className="mfoot"><button className="bcancl" onClick={onClose}>Cancel</button><button className="bprimary" onClick={submit}>Create Task</button></div>
      </div>
    </div>
  );
}

function ProfileView({currentUser,setCurrentUser,columns,users,persistUsers,logout,showToast}){
  const [editing,setEditing]=useState(false);
  const [editName,setEditName]=useState(currentUser.name);
  const [editEmail,setEditEmail]=useState(currentUser.email);
  const [editErr,setEditErr]=useState('');
  useEffect(()=>{setEditName(currentUser.name);setEditEmail(currentUser.email);},[currentUser.name,currentUser.email]);
  function isValidEmail(e){return/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);}
  function fmtJoinDate(raw){if(!raw||raw==='—')return'—';try{const d=new Date(raw);if(isNaN(d))return raw;return d.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'});}catch{return raw;}}
  function handleSave(){
    const name=editName.trim();const email=editEmail.trim().toLowerCase();
    if(!name){setEditErr('Name cannot be empty.');return;}
    if(!isValidEmail(email)){setEditErr('Enter a valid email address.');return;}
    const admin=loadAdmin();
    const conflict=users.find(u=>u.email===email&&u.id!==currentUser.id)||(admin&&admin.email===email&&admin.id!==currentUser.id);
    if(conflict){setEditErr('That email is already in use.');return;}
    const newInitials=name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    const updated={...currentUser,name,email,initials:newInitials};
    if(currentUser.isAdmin){saveAdmin(updated);}else{persistUsers(users.map(u=>u.id===currentUser.id?updated:u));}
    setCurrentUser(updated);setEditing(false);setEditErr('');
    showToast('Profile updated successfully ✓','success');
  }
  function handleCancel(){setEditName(currentUser.name);setEditEmail(currentUser.email);setEditErr('');setEditing(false);}
  const roleLabel=currentUser.isAdmin?'Platform Administrator':'Platform Member';
  return(
    <div className="pview active">
      <div style={{padding:'28px 32px 0',display:'flex',alignItems:'flex-start',justifyContent:'space-between',flexShrink:0}}>
        <h1 style={{fontFamily:"'Sora',sans-serif",fontSize:30,fontWeight:700,color:'var(--text)',lineHeight:1.2}}>My Profile</h1>
        {!editing&&<button className="btn-edit-profile" onClick={()=>setEditing(true)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit Profile</button>}
      </div>
      <div className="scroll-area"><div className="prof-new">
        <div style={{background:'#fff',borderRadius:14,border:'1px solid var(--border)',padding:'32px 32px 28px',marginBottom:20}}>
          <div style={{display:'flex',alignItems:'center',gap:22,marginBottom:32,paddingBottom:28,borderBottom:'1px solid var(--border)'}}>
            <div className="prof-av-lg">{currentUser.initials}</div>
            <div><div style={{fontFamily:"'Sora',sans-serif",fontSize:22,fontWeight:700,color:'var(--text)',marginBottom:6}}>{currentUser.name}</div><div style={{fontSize:13.5,color:'var(--muted)'}}>{roleLabel}</div></div>
          </div>
          {editErr&&<div style={{fontSize:13,color:'var(--coral)',background:'rgba(255,71,87,.07)',border:'1px solid rgba(255,71,87,.2)',borderRadius:9,padding:'10px 16px',marginBottom:18,display:'flex',alignItems:'center',gap:8}}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>{editErr}</div>}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'20px 28px'}}>
            <div><div className="prof-field-lbl"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>Full Name</div><input className="prof-edit-input" value={editing?editName:currentUser.name} onChange={e=>setEditName(e.target.value)} disabled={!editing} placeholder="Your full name"/></div>
            <div><div className="prof-field-lbl"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>Email Address</div><input className="prof-edit-input" type="email" value={editing?editEmail:currentUser.email} onChange={e=>setEditEmail(e.target.value)} disabled={!editing} placeholder="your@email.com"/></div>
            <div><div className="prof-field-lbl"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>Joined Date</div><input className="prof-edit-input" value={fmtJoinDate(currentUser.registeredAt)||'—'} disabled/></div>
            <div><div className="prof-field-lbl"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>Account Accuracy</div><input className="prof-edit-input" value="Verified Professional" disabled/></div>
          </div>
          {editing&&<div className="prof-edit-actions"><button className="btn-save-profile" onClick={handleSave}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>Save Changes</button><button className="btn-cancel-edit" onClick={handleCancel}>Cancel</button></div>}
        </div>
        <div className="delete-zone">
          <h3><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>Delete My Account</h3>
          <p>Deleting your account will permanently remove all your data and access. This action cannot be reversed.</p>
          <button className="btn-delete" onClick={()=>{if(window.confirm('Are you sure? This cannot be undone.')){const updated=users.filter(u=>u.id!==currentUser.id);persistUsers(updated);logout();}}}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>Delete My Account</button>
        </div>
      </div></div>
    </div>
  );
}

export default function KanbanApp(){
  const [users,setUsers]=useState([]);
  const [currentUser,setCurrentUser]=useState(null);
  const [columns,setColumns]=useState(INIT_COLUMNS);
  const [view,setView]=useState('tasks');
  const [taskTab,setTaskTab]=useState('ov');
  const [searchQ,setSearchQ]=useState('');
  const [inboxItems,setInboxItems]=useState([]);
  const [detailCard,setDetailCard]=useState(null);
  const [createColId,setCreateColId]=useState(null);
  const [dragId,setDragId]=useState(null);
  const [dragOverCol,setDragOverCol]=useState(null);
  const [filter,setFilter]=useState({type:null,val:null});
  const [sortMode,setSortMode]=useState('none');
  const [groupMode,setGroupMode]=useState('none');
  const [openDD,setOpenDD]=useState(null);
  const [siEmail,setSiEmail]=useState('');
  const [siPw,setSiPw]=useState('');
  const [siErr,setSiErr]=useState('');
  const [siPwVis,setSiPwVis]=useState(false);
  const [suName,setSuName]=useState('');
  const [suEmail,setSuEmail]=useState('');
  const [suPw,setSuPw]=useState('');
  const [suErr,setSuErr]=useState('');
  const [suPwVis,setSuPwVis]=useState(false);
  const [authMode,setAuthMode]=useState('signin');
  const [loginRole,setLoginRole]=useState('user');
  const [toast,setToast]=useState(null);

  // ── CHANGE 1: useEffect loads from MongoDB ──
  useEffect(()=>{
    const s=document.createElement('style');
    s.textContent=css;
    document.head.appendChild(s);
    ensureAdminExists();
    apiGetColumns().then(cols=>{if(cols&&cols.length&&!cols.error)setColumns(cols);});
    apiGetUsers().then(u=>{if(u&&!u.error)setUsers(u);});
    return()=>document.head.removeChild(s);
  },[]);

  useEffect(()=>{
    function handler(e){if(!e.target.closest('.ttools'))setOpenDD(null);}
    document.addEventListener('click',handler);
    return()=>document.removeEventListener('click',handler);
  },[]);

  function persistUsers(u){setUsers(u);saveUsers(u);}
  function showToast(msg,type='success'){setToast({msg,type});setTimeout(()=>setToast(null),2800);}
  function isValidEmail(e){return/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);}

  // ── CHANGE 2: signUp calls MongoDB ──
  async function signUp(){
    if(!suName.trim()||!suEmail.trim()||!suPw){setSuErr('Please fill in all fields.');return;}
    const data=await apiRegister(suName.trim(),suEmail.trim(),suPw);
    if(data.error){setSuErr(data.error);return;}
    setSuName('');setSuEmail('');setSuPw('');
    setSiEmail(suEmail.toLowerCase().trim());
    setAuthMode('signin');
    showToast('Account created! Please sign in.','success');
  }

  // ── CHANGE 3: signIn calls MongoDB ──
  async function signIn(){
    const email=siEmail.trim().toLowerCase();
    if(!email||!siPw){setSiErr('Please fill all fields.');return;}
    const adminAcc=loadAdmin();
    if(adminAcc&&adminAcc.email===email&&adminAcc.pw===siPw){
      saveAdmin({...adminAcc,lastLogin:new Date().toLocaleString()});
      setCurrentUser({...adminAcc,isAdmin:true});
      showToast('Welcome, Admin! 🔐');
      return;
    }
    const data=await apiLogin(email,siPw);
    if(data.error){setSiErr(data.error);return;}
    localStorage.setItem('pupa_token',data.token);
    setCurrentUser({...data.user,isAdmin:false});
    setSiErr('');
    const allUsers=await apiGetUsers();
    if(allUsers&&!allUsers.error)setUsers(allUsers);
    showToast('Welcome back, '+data.user.name+' 👋');
  }

  function logout(){
    setCurrentUser(null);localStorage.removeItem('pupa_token');
    setSiEmail('');setSiPw('');setSiErr('');setAuthMode('signin');
  }

  function onDragStart(e,cardId){setDragId(cardId);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(cardId));}
  function onDragEnd(){setDragId(null);setDragOverCol(null);}
  function onDrop(colId){
    if(dragId==null)return;
    setTimeout(()=>{
      setColumns(prev=>{
        let card=null;
        const next=prev.map(col=>{const idx=col.cards.findIndex(c=>c.id===dragId);if(idx!==-1){card=col.cards[idx];return{...col,cards:col.cards.filter((_,i)=>i!==idx)};}return col;});
        if(!card)return prev;
        return next.map(col=>col.id===colId?{...col,cards:[...col.cards,card]}:col);
      });
      setDragId(null);setDragOverCol(null);
    },0);
  }

  function openDetail(id){
    let found=null;
    columns.forEach(col=>{const c=col.cards.find(x=>String(x.id)===String(id));if(c)found=c;});
    setDetailCard(found);
  }

  function updateCard(updated){
    setColumns(prev=>prev.map(col=>({...col,cards:col.cards.map(c=>String(c.id)===String(updated.id)?updated:c)})));
    setDetailCard(updated);
    if(updated.comments_list?.length>(detailCard?.comments_list?.length||0)){
      const lastCmt=updated.comments_list[updated.comments_list.length-1];
      setInboxItems(prev=>[{who:lastCmt.who,text:`commented on <strong>${updated.title}</strong>`,time:lastCmt.time,sub:updated.title,read:false},...prev]);
    }
  }

  function addColumn(){
    const name=prompt('Column name:');if(!name)return;
    const colors=['#6366f1','#ec4899','#06b6d4','#f97316'];
    setColumns(prev=>[...prev,{id:'c'+Date.now(),title:name,color:colors[prev.length%colors.length],cards:[]}]);
  }

  function createCard(card,colId){
    setColumns(prev=>prev.map(col=>col.id===colId?{...col,cards:[...col.cards,card]}:col));
    if(currentUser)setInboxItems(prev=>[{who:currentUser.id,text:`created task <strong>${card.title}</strong>`,time:new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),sub:card.title,read:false},...prev]);
    setTaskTab('bd');
  }

  const total=totalCards(columns),done=completedCards(columns),pct=total?Math.round(done/total*100):0;
  const allCards=columns.flatMap(col=>col.cards).filter(c=>c.date).sort((a,b)=>new Date(a.date)-new Date(b.date));
  const allAct=columns.flatMap(col=>col.cards.flatMap(c=>(c.activity||[]).map(a=>({...a,cardTitle:c.title}))));
  const unread=inboxItems.filter(i=>!i.read).length;
  const pool=users.slice();
  if(currentUser&&!currentUser.isAdmin&&!pool.find(u=>u.id===currentUser.id))pool.unshift(currentUser);

  function mem(id){
    const admin=loadAdmin();
    return users.find(u=>u.id===id||String(u._id)===String(id))
      ||(currentUser?.id===id?currentUser:null)
      ||(admin?.id===id?admin:null)
      ||{name:'Unknown',initials:'?',email:''};
  }

  if(!currentUser){
    if(loginRole==='admin'){
      return(
        <div className="admin-panel-wrap">
          <div className="admin-login-card">
            <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:28}}>
              <div className="admin-shield"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
              <div><h1 style={{fontFamily:"'Sora',sans-serif",fontSize:20,fontWeight:700,margin:0}}>Admin Login</h1><div style={{fontSize:12,color:'var(--muted)',marginTop:2}}>Restricted access — admins only</div></div>
            </div>
            <div className="role-toggle" style={{marginBottom:22}}>
              <button className="rtab" onClick={()=>setLoginRole('user')}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>User</button>
              <button className="rtab admin-tab active"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>Admin</button>
            </div>
            <div className="aerr">{siErr}</div>
            <input className="ainput" type="email" placeholder="Admin email" value={siEmail} onChange={e=>setSiEmail(e.target.value)}/>
            <div className="pwrap"><input className="ainput" type={siPwVis?'text':'password'} placeholder="Admin password" value={siPw} onChange={e=>setSiPw(e.target.value)} onKeyDown={e=>e.key==='Enter'&&signIn()}/><button className="peye" onClick={()=>setSiPwVis(v=>!v)}>{Icon.eye}</button></div>
            <button style={{width:'100%',padding:12,background:'var(--purple)',color:'#fff',border:'none',borderRadius:50,fontFamily:"'Sora',sans-serif",fontSize:12,fontWeight:700,letterSpacing:'1.2px',cursor:'pointer',marginTop:4}} onClick={signIn}>ADMIN SIGN IN</button>
            <div style={{textAlign:'center',marginTop:16,fontSize:12,color:'var(--muted)'}}>Not an admin? <span style={{color:'var(--purple)',cursor:'pointer',fontWeight:600}} onClick={()=>{setLoginRole('user');setSiErr('');}}>Switch to User Login →</span></div>
            {toast&&<div className={`toast ${toast.type}`}>{toast.type==='success'?<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>}{toast.msg}</div>}
          </div>
        </div>
      );
    }
    return(
      <div id="auth-wrap">
        {authMode==='signin'?(
          <div className="acard">
            <div className="apanel">
              <h1>Sign in</h1><div className="asub">or use your account</div>
              <div className="role-toggle">
                <button className="rtab active"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>User</button>
                <button className="rtab admin-tab" onClick={()=>{setLoginRole('admin');setSiErr('');}}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>Admin</button>
              </div>
              <div className="aerr">{siErr}</div>
              <input className="ainput" type="email" placeholder="Email" value={siEmail} onChange={e=>setSiEmail(e.target.value)}/>
              <div className="pwrap"><input className="ainput" type={siPwVis?'text':'password'} placeholder="Password" value={siPw} onChange={e=>setSiPw(e.target.value)} onKeyDown={e=>e.key==='Enter'&&signIn()}/><button className="peye" onClick={()=>setSiPwVis(v=>!v)}>{Icon.eye}</button></div>
              <div className="forgot">Forgot your password?</div>
              <button className="abtn" onClick={signIn}>SIGN IN</button>
            </div>
            <div className="apromo"><h2>Hello, Friend!</h2><p>Enter your personal details and start your journey with us</p><button className="pbtn" onClick={()=>{setAuthMode('signup');setSiErr('');}}>SIGN UP</button></div>
          </div>
        ):(
          <div className="acard">
            <div className="apromo"><h2>Welcome Back!</h2><p>To keep connected with us please login with your personal info</p><button className="pbtn" onClick={()=>{setAuthMode('signin');setSuErr('');}}>SIGN IN</button></div>
            <div className="apanel">
              <h1>Create Account</h1><div className="asub">or use your email for registration</div>
              <div className="aerr">{suErr}</div>
              <input className="ainput" type="text" placeholder="Name" value={suName} onChange={e=>setSuName(e.target.value)}/>
              <input className="ainput" type="email" placeholder="Email" value={suEmail} onChange={e=>setSuEmail(e.target.value)}/>
              <div className="pwrap"><input className="ainput" type={suPwVis?'text':'password'} placeholder="Password" value={suPw} onChange={e=>setSuPw(e.target.value)} onKeyDown={e=>e.key==='Enter'&&signUp()}/><button className="peye" onClick={()=>setSuPwVis(v=>!v)}>{Icon.eye}</button></div>
              <button className="abtn" onClick={signUp}>SIGN UP</button>
            </div>
          </div>
        )}
        {toast&&<div className={`toast ${toast.type}`}>{toast.type==='success'?<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>:<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>}{toast.msg}</div>}
      </div>
    );
  }

  const navItems=[
    {key:'dashboard',icon:Icon.dashboard,label:'Dashboard',section:'Menu'},
    {key:'inbox',icon:Icon.inbox,label:'Inbox',section:'Menu',badge:unread||null},
    {key:'calendar',icon:Icon.calendar,label:'Calendar',section:'Menu'},
    {key:'tasks',icon:Icon.tasks,label:'Tasks',section:'Team spaces',badge:totalCards(columns)||null},
    {key:'docs',icon:Icon.docs,label:'Docs',section:'Team spaces'},
    {key:'meeting',icon:Icon.meeting,label:'Meeting',section:'Team spaces'},
    {key:'profile',icon:Icon.profile,label:'Profile',section:'Other'},
    {key:'settings',icon:Icon.settings,label:'Settings',section:'Other'},
    ...(currentUser?.isAdmin===true?[{key:'admin',icon:Icon.admin,label:'Admin / Data',section:'Other'}]:[]),
    {key:'support',icon:Icon.support,label:'Support',section:'Other'},
  ];
  const sections=['Menu','Team spaces','Other'];
  const displayCols=columns.map(col=>({...col,cards:searchQ?col.cards.filter(c=>c.title.toLowerCase().includes(searchQ.toLowerCase())):col.cards}));

  return(
    <div className="app-wrap">
      <div className="sidebar">
        <div className="sb-user">
          <div className="uav">{currentUser.initials}</div>
          <div style={{minWidth:0,flex:1}}>
            <div className="uname" style={{display:'flex',alignItems:'center',gap:5}}>{currentUser.name}{currentUser.isAdmin===true&&<span style={{fontSize:9,fontWeight:700,background:'var(--purple)',color:'#fff',padding:'1px 6px',borderRadius:50,letterSpacing:.3}}>ADMIN</span>}</div>
            <div className="uemail">{currentUser.email}</div>
          </div>
          <button style={{background:'none',border:'none',cursor:'pointer',color:'var(--muted)',lineHeight:0,flexShrink:0}}>{Icon.dotsH}</button>
        </div>
        {sections.map(sec=>{
          const items=navItems.filter(n=>n.section===sec);
          return(<div className="nav-sec" key={sec}><div className="nav-lbl">{sec}{sec==='Team spaces'&&<span className="nav-lbl-add">+</span>}</div>{items.map(n=>(<div key={n.key} className={`nitem${view===n.key?' active':''}`} onClick={()=>setView(n.key)}>{n.icon}{n.label}{n.badge?<span className="nbadge">{n.badge}</span>:null}</div>))}</div>);
        })}
        <div className="sb-bot"><div className="logout-item" onClick={logout}>{Icon.logout}Logout</div></div>
      </div>

      <div className="main">
        <div className="topbar">
          <button className="tb-back" onClick={()=>setView('tasks')}>{Icon.arrowLeft}</button>
          <div className="bc"><button className="bcl" onClick={()=>setView('tasks')}>Team spaces</button><span className="bc-sep">›</span><span className="bc-cur">{navItems.find(n=>n.key===view)?.label||view}</span></div>
          <div className="tsearch">{Icon.search}<input type="text" placeholder="Search" value={searchQ} onChange={e=>setSearchQ(e.target.value)}/><span className="tsearch-kbd">⌘ F</span></div>
          <button className="ticon">{Icon.help}</button>
          <button className="ticon" style={{position:'relative'}} onClick={()=>setView('inbox')}>{Icon.bell}{unread>0&&<span style={{position:'absolute',top:2,right:2,width:7,height:7,borderRadius:'50%',background:'var(--coral)',border:'1.5px solid #fff'}}/>}</button>
        </div>

        <div className={`pview${view==='tasks'?' active':''}`}>
          <div className="phead">
            <div><h1>Tasks</h1><p>Short description will be placed here</p></div>
            <div className="mavs" style={{marginLeft:'auto'}}>{pool.slice(0,3).map((u,i)=>(<div key={u.id} className="mav" style={{background:AVC[i%AVC.length]}}>{u.initials}</div>))}{pool.length>3&&<div className="mav-count">+{pool.length-3}</div>}{pool.length===0&&<div className="mav-count">+2</div>}</div>
            <button className="phbtn pu">{Icon.addPerson}Invite Member</button>
            <button className="phbtn ol">{Icon.share}Share</button>
          </div>
          <div className="vtabs">
            {[['ov','Overview',Icon.overview],['bd','Board',Icon.board],['li','List',Icon.list],['tb','Table',Icon.table],['tl','Timeline',Icon.timeline]].map(([k,label,icon])=>(<button key={k} className={`vtab${taskTab===k?' active':''}`} onClick={()=>setTaskTab(k)}>{icon}{label}</button>))}
            <div className="ttools">
              <button className="toolbtn" onClick={e=>{e.stopPropagation();setOpenDD(openDD==='filter'?null:'filter')}}>{Icon.filter}Filter</button>
              <button className="toolbtn" onClick={e=>{e.stopPropagation();setOpenDD(openDD==='group'?null:'group')}}>{Icon.group}Group by</button>
              <button className="toolbtn" onClick={e=>{e.stopPropagation();setOpenDD(openDD==='sort'?null:'sort')}}>{Icon.sort}Sort</button>
              <button className="toolbtn-dots" onClick={e=>e.stopPropagation()}>{Icon.dotsH}</button>
              {openDD==='filter'&&(<div className="dd-menu"><div className="dd-label">Filter by Priority</div>{['All','High','Medium','Low'].map(v=>(<div key={v} className="dd-item" onClick={()=>{setFilter({type:'priority',val:v});setOpenDD(null);setTaskTab('bd');}}>{v==='All'?v:<span className={`pri-badge p${v[0]}`}>{v}</span>}</div>))}<div className="dd-sep"/><div className="dd-label">Filter by Status</div>{['All','Not Started','In Progress','In Research','On Track','Complete','Expired'].map(v=>(<div key={v} className="dd-item" onClick={()=>{setFilter({type:'status',val:v});setOpenDD(null);setTaskTab('bd');}}>{v}</div>))}</div>)}
              {openDD==='group'&&(<div className="dd-menu"><div className="dd-label">Group by</div>{[['none','None (default)'],['priority','Priority'],['status','Status']].map(([v,l])=>(<div key={v} className="dd-item" onClick={()=>{setGroupMode(v);setOpenDD(null);setTaskTab('bd');}}>{l}</div>))}</div>)}
              {openDD==='sort'&&(<div className="dd-menu"><div className="dd-label">Sort by</div>{[['none','Default'],['date-asc','Due Date ↑'],['date-desc','Due Date ↓'],['pri-high','Priority High→Low'],['pri-low','Priority Low→High'],['title','Title A→Z']].map(([v,l])=>(<div key={v} className="dd-item" onClick={()=>{setSortMode(v);setOpenDD(null);setTaskTab('bd');}}>{l}</div>))}</div>)}
            </div>
          </div>
          {taskTab==='ov'&&(
            <div className="scroll-area">
              <div className="ov-grid">
                {[{color:'#6366f1',num:total,lbl:'Total Tasks',badge:'+12%'},{color:'#10b981',num:done,lbl:'Completed',badge:`+${pct}%`},{color:'#f59e0b',num:columns.find(c=>c.id==='inprogress')?.cards.length||0,lbl:'In Progress',badge:null}].map(s=>(<div key={s.lbl} className="stat-card">{s.badge&&<span className="sc-badge up">{s.badge}</span>}<div className="sc-icon" style={{background:s.color}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></div><div className="sc-num">{s.num}</div><div className="sc-lbl">{s.lbl}</div></div>))}
              </div>
              <div className="ov-row2">
                <div className="ov-card"><div className="ov-card-head"><h3>Completion Rate</h3><span style={{fontSize:11,color:'var(--muted)'}}>Average Performance</span></div><div className="donut-wrap"><div className="donut-rel"><svg className="donut-svg" width="160" height="160" viewBox="0 0 160 160"><circle cx="80" cy="80" r="65" fill="none" stroke="#f0f2f5" strokeWidth="16"/><circle cx="80" cy="80" r="65" fill="none" stroke="#6366f1" strokeWidth="16" strokeDasharray={`${2*Math.PI*65*pct/100} ${2*Math.PI*65}`} strokeLinecap="round"/></svg><div className="donut-center"><div className="donut-pct">{pct}%</div><div className="donut-sub">Completion</div></div></div></div></div>
                <div className="ov-card"><div className="ov-card-head"><h3>Task Distribution</h3></div>{columns.map(col=>(<div key={col.id} className="dist-row"><span className="dist-lbl">{col.title}</span><div className="dist-bar-wrap"><div className="dist-bar" style={{width:total?`${Math.round(col.cards.length/total*100)}%`:'0%',background:col.color}}/></div><span className="dist-cnt">{col.cards.length} Tasks</span></div>))}</div>
              </div>
              <div className="ov-row2">
                <div className="ov-card"><div className="ov-card-head"><h3>Upcoming Deadlines</h3><button className="view-all" onClick={()=>setTaskTab('bd')}>View All</button></div>{allCards.length===0?<div style={{padding:18,textAlign:'center',color:'var(--muted)',fontSize:13}}>No upcoming deadlines</div>:allCards.slice(0,4).map(c=>{const{month,day}=dlMonthDay(c.date);const exp=isExpired(c.date);return(<div key={c.id} className="dl-item" onClick={()=>openDetail(c.id)}><div className="dl-date"><div className="month">{month}</div><div className="day">{day}</div></div><div className="dl-info"><div className="dl-title">{c.title}</div><div className="dl-sub">{c.desc}</div></div><div className="dl-tags">{exp&&<span className="expired-badge">Expired</span>}<span className={`pri-badge p${c.priority[0]}`}>{c.priority}</span></div></div>);})}</div>
                <div className="ov-card"><div className="ov-card-head"><h3>Recent Activity</h3><button className="view-all" onClick={()=>{}}>{Icon.refresh}</button></div>{allAct.length===0?<div style={{padding:18,textAlign:'center',color:'var(--muted)',fontSize:13}}>No recent activity</div>:allAct.slice(0,5).map((a,i)=>{const m=mem(a.who);return(<div key={i} className="ra-item"><div className="ra-dot" style={{background:avc(a.who)}}/><div><div className="ra-text"><strong>{m.name}</strong> {a.text}</div><div className="ra-meta">{a.time} · {a.date||a.day||''}{a.cardTitle?` · ${a.cardTitle}`:''}</div></div></div>);})}</div>
              </div>
            </div>
          )}
          {taskTab==='bd'&&(<div style={{flex:1,overflow:'hidden',display:'flex',flexDirection:'column'}}><div className="bwrap">{displayCols.map(col=>(<Column key={col.id} col={col} onAddCard={id=>{setCreateColId(id);}} onDrop={onDrop} onDragOver={id=>setDragOverCol(id)} onDragLeave={()=>setDragOverCol(null)} onCardClick={openDetail} onDragStart={onDragStart} onDragEnd={onDragEnd} isDragOver={dragOverCol===col.id} filter={filter} sortMode={sortMode} groupMode={groupMode} users={users}/>))}<button className="addcol" onClick={addColumn}>+</button></div></div>)}
          {taskTab==='li'&&<div className="phpage"><h2>List View</h2><p>All tasks in a sortable list.</p></div>}
          {taskTab==='tb'&&<div className="phpage"><h2>Table View</h2><p>Spreadsheet-style task management.</p></div>}
          {taskTab==='tl'&&<div className="phpage"><h2>Timeline</h2><p>Gantt-style timeline view.</p></div>}
        </div>

        {view==='dashboard'&&<div className="pview active"><div className="phpage"><h2>Dashboard</h2><p>Analytics and workspace overview.</p></div></div>}
        {view==='inbox'&&(<div className="pview active"><div className="phead"><div><h1>Inbox</h1><p>{unread} notification{unread!==1?'s':''}</p></div></div><div className="scroll-area">{inboxItems.length===0?<div style={{textAlign:'center',color:'var(--muted)',fontSize:13,padding:40}}>No notifications yet.</div>:inboxItems.map((n,i)=>(<div key={i} style={{display:'flex',gap:12,padding:'14px 0',borderBottom:'1px solid var(--border)',alignItems:'flex-start',cursor:'pointer'}} onClick={()=>{const arr=[...inboxItems];arr[i]={...arr[i],read:true};setInboxItems(arr);}}><div style={{width:9,height:9,borderRadius:'50%',background:n.read?'var(--border)':'var(--purple)',marginTop:4,flexShrink:0}}/><div className="aav" style={{background:avc(n.who),flexShrink:0}}>{mem(n.who).initials}</div><div style={{flex:1}}><div style={{fontSize:13,lineHeight:1.5}} dangerouslySetInnerHTML={{__html:n.text}}/><div style={{fontSize:11.5,color:'var(--muted)',marginTop:3}}>{n.time}{n.sub?` · ${n.sub}`:''}</div></div></div>))}</div></div>)}
        {view==='calendar'&&(<div className="pview active"><div className="phead"><div><h1>Calendar</h1><p>March 2026</p></div></div><div className="scroll-area"><div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:7,maxWidth:800}}>{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>(<div key={d} style={{textAlign:'center',fontSize:11.5,fontWeight:600,color:'var(--muted)',padding:'5px 0'}}>{d}</div>))}{Array.from({length:new Date(2026,2,1).getDay()}).map((_,i)=><div key={`e${i}`}/>)}{Array.from({length:31},(_,i)=>i+1).map(d=>{const t=d===16;const dStr=`2026-03-${String(d).padStart(2,'0')}`;const dayCards=allCards.filter(c=>c.date===dStr);return(<div key={d} style={{padding:7,borderRadius:9,border:'1px solid var(--border)',minHeight:56,background:t?'var(--purple-bg)':'#fff',cursor:'pointer'}}><div style={{fontSize:12,fontWeight:t?700:500,color:t?'var(--purple)':'var(--text)'}}>{d}</div>{dayCards.map(c=><div key={c.id} style={{marginTop:3,padding:'2px 5px',borderRadius:4,background:'var(--purple-bg)',color:'var(--purple)',fontSize:9.5,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{c.title}</div>)}</div>);})}</div></div></div>)}
        {view==='docs'&&<div className="pview active"><div className="phpage"><h2>Docs</h2><p>Team documents and wikis.</p></div></div>}
        {view==='meeting'&&<div className="pview active"><div className="phpage"><h2>Meeting</h2><p>Schedule and manage team meetings.</p></div></div>}
        {view==='settings'&&<div className="pview active"><div className="phpage"><h2>Settings</h2><p>Configure your workspace preferences.</p></div></div>}
        {view==='support'&&<div className="pview active"><div className="phpage"><h2>Support</h2><p>Help centre and contact support.</p></div></div>}
        {view==='profile'&&<ProfileView currentUser={currentUser} setCurrentUser={setCurrentUser} columns={columns} users={users} persistUsers={persistUsers} logout={logout} showToast={showToast}/>}
        {view==='admin'&&currentUser?.isAdmin!==true&&(<div className="pview active"><div style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:14,color:'var(--muted)',padding:40}}><svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{opacity:.3}}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><h2 style={{fontFamily:"'Sora',sans-serif",fontSize:20,color:'var(--text)',fontWeight:600}}>Access Denied</h2><p style={{fontSize:13.5,textAlign:'center',lineHeight:1.7,maxWidth:300}}>You don't have permission to view this page.</p></div></div>)}
        {view==='admin'&&currentUser?.isAdmin===true&&(
          <div className="pview active">
            <div className="phead"><div><h1>Admin Panel</h1><p>All registered users and board data</p></div><button className="phbtn ol" style={{marginLeft:'auto'}} onClick={()=>apiGetUsers().then(u=>{if(u&&!u.error)setUsers(u);})}>{Icon.refresh}Refresh</button></div>
            <div style={{margin:'10px 24px 0',background:'linear-gradient(135deg,var(--purple-bg),rgba(99,102,241,.05))',border:'1.5px solid rgba(99,102,241,.2)',borderRadius:12,padding:'12px 18px',display:'flex',alignItems:'center',gap:12,flexShrink:0}}>
              <div style={{width:34,height:34,borderRadius:9,background:'var(--purple)',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontWeight:700,fontSize:12,flexShrink:0}}>{currentUser.initials}</div>
              <div style={{flex:1}}><div style={{fontSize:13,fontWeight:700,color:'var(--text)'}}>{currentUser.name}</div><div style={{fontSize:11.5,color:'var(--muted)'}}>{currentUser.email}</div></div>
              <span style={{fontSize:11,fontWeight:700,background:'var(--purple)',color:'#fff',padding:'3px 12px',borderRadius:50}}>ADMIN</span>
            </div>
            <div className="scroll-area">
              <div style={{background:'#fff',borderRadius:14,border:'1px solid var(--border)',overflow:'hidden',marginBottom:20}}>
                <div style={{padding:'13px 18px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:10}}>{Icon.userGroup}<span style={{fontFamily:'Sora,sans-serif',fontSize:14,fontWeight:600}}>Users</span><span className="chip">{users.length} users</span></div>
                <table className="admin-tbl"><thead><tr><th>#</th><th>Name</th><th>Email</th><th>Registered</th><th>Last Login</th><th>Type</th></tr></thead>
                <tbody>{users.length===0?<tr><td colSpan={6} style={{textAlign:'center',color:'var(--muted)',padding:20,fontSize:13}}>No registered users yet.</td></tr>:users.map((u,i)=>(<tr key={u.id||u._id}><td style={{color:'var(--muted)'}}>{i+1}</td><td><div style={{display:'flex',alignItems:'center',gap:9}}><div className="aav" style={{background:avc(u.id||String(u._id)),width:26,height:26,fontSize:9}}>{u.initials}</div>{u.name}</div></td><td style={{color:'var(--muted)'}}>{u.email}</td><td style={{color:'var(--muted)',fontSize:12}}>{u.registeredAt||'—'}</td><td style={{color:'var(--muted)',fontSize:12}}>{u.lastLogin||'—'}</td><td><span className="abadge reg">Registered</span></td></tr>))}</tbody></table>
              </div>
              <div style={{background:'#fff',borderRadius:14,border:'1px solid var(--border)',overflow:'hidden'}}>
                <div style={{padding:'13px 18px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:10}}>{Icon.cardIcon}<span style={{fontFamily:'Sora,sans-serif',fontSize:14,fontWeight:600}}>Cards</span><span className="chip">{totalCards(columns)} cards</span></div>
                <table className="admin-tbl"><thead><tr><th>#</th><th>Title</th><th>Column</th><th>Status</th><th>Priority</th><th>Assignees</th><th>Comments</th></tr></thead>
                <tbody>{columns.flatMap(col=>col.cards.map(c=>({c,col}))).map(({c,col},i)=>(<tr key={c.id}><td style={{color:'var(--muted)'}}>{i+1}</td><td style={{fontWeight:500,maxWidth:180,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{c.title}</td><td><div style={{display:'flex',alignItems:'center',gap:5}}><div style={{width:7,height:7,borderRadius:'50%',background:col.color,flexShrink:0}}/>{col.title}</div></td><td><span className={`sbadge ${SC[c.status]||'bns'}`} style={{fontSize:10.5}}><span className="bd"/>{c.status}</span></td><td><span className={`pri-badge p${c.priority[0]}`} style={{fontSize:10.5,padding:'2px 9px',borderRadius:50}}>{c.priority}</span></td><td><div style={{display:'flex'}}>{(c.assignees||[]).map(id=><div key={id} className="cav" style={{background:avc(id),width:20,height:20,fontSize:8}}>{mem(id).initials}</div>)}</div></td><td style={{color:'var(--muted)'}}>{(c.comments_list||[]).length}</td></tr>))}</tbody></table>
              </div>
            </div>
          </div>
        )}
      </div>

      {detailCard&&<DetailModal card={detailCard} columns={columns} currentUser={currentUser} onClose={()=>setDetailCard(null)} onUpdate={updateCard}/>}
      {createColId!==null&&<CreateModal columns={columns} defaultColId={createColId} currentUser={currentUser} onClose={()=>setCreateColId(null)} onCreate={createCard}/>}
      {toast&&<div className={`toast ${toast.type}`}>{toast.type==='success'?<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>:<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>}{toast.msg}</div>}
    </div>
  );
}