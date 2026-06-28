/* ===== ADMIN role pages — API-backed ===== */
import React from 'react';
import { Icon } from '@/shared/ui/Icon.jsx';
import { Avatar, SectionHead, Pill } from '@/shared/ui/ui.jsx';
import { LANG } from '@/shared/config/lang.js';
import { PageLoading, PageError } from '@/shared/ui/States.jsx';
import { useConfirm } from '@/shared/ui/Confirm.jsx';
import { Modal, MField, fieldInput } from '@/shared/ui/Modal.jsx';
import { useAdminDashboard, useAdminPaths, useInfraMetrics, useServices, useAdminMetricsStream, useApprovePath, useRejectPath, useAdminUsers, useUpdateAdminUser, useExportReport } from '@/shared/api';
import { PathBuilder } from '@/features/authoring/authoring.jsx';

const MONTHS = ['ينا','فبر','مار','أبر','ماي','يون','يول','أغس','سبت','أكت','نوف','ديس'];

// TODO(api): nav badges removed — the infra "!" alert should come from serviceHealth (any status!=operational).
export const ADMIN_NAV = [
  { id:'dashboard', label:'لوحة النظام', icon:'dashboard' },
  { id:'content', label:'المحتوى والمسارات', icon:'layers' },
  { id:'users', label:'المستخدمون', icon:'users' },
  { id:'infra', label:'البنية التحتية', icon:'cpu' },
];

export function AdminPages({route, go}){
  if(route==='content') return <AContent/>;
  if(route==='infra') return <AInfra/>;
  if(route==='users') return <AUsers/>;
  return <ADashboard go={go}/>;
}

const USTATUS = [{label:'الكل',value:undefined},{label:'نشط',value:'active'},{label:'موقوف',value:'suspended'}];
const UROLE = { student:'طالب', mentor:'موجّه', enterprise:'شركة', admin:'أدمن', super_admin:'أدمن أعلى' };

function AUsers(){
  const [q,setQ]=React.useState('');
  const [statusIdx,setStatusIdx]=React.useState(0);
  const [page,setPage]=React.useState(1);
  const query = useAdminUsers({ q: q.trim() || undefined, status: USTATUS[statusIdx].value, page, pageSize: 15 });
  const update = useUpdateAdminUser();
  const data = query.data;
  const rows = data?.items ?? [];
  const info = data?.pageInfo;

  return (
    <div className="page fade-in">
      <div className="page-head"><div className="eyebrow" style={{marginBottom:8}}>// المستخدمون</div><h1 className="page-title">إدارة المستخدمين</h1><p className="page-sub">ابحث، صفِّ، وأوقِف أو فعّل الحسابات.</p></div>

      <div className="card" style={{padding:'14px 18px',marginBottom:16,display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
        <Icon name="search" size={20} style={{color:'var(--muted)'}}/>
        <input value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="بحث بالاسم أو البريد…" style={{flex:1,minWidth:160,border:'none',outline:'none',fontSize:14.5,background:'none'}}/>
        <div style={{display:'flex',gap:8}}>{USTATUS.map((s,i)=><Pill key={s.label} active={statusIdx===i} onClick={()=>{setStatusIdx(i);setPage(1);}}>{s.label}</Pill>)}</div>
      </div>

      {query.isPending ? <PageLoading label="جارٍ تحميل المستخدمين…"/>
        : query.isError ? <PageError error={query.error} onRetry={query.refetch}/>
        : rows.length===0 ? <div className="card" style={{padding:30,textAlign:'center',color:'var(--muted)'}}>لا مستخدمين مطابقين</div>
        : (
          <div className="card" style={{overflow:'hidden'}}>
            <div style={{display:'grid',gridTemplateColumns:'2fr 1.2fr 1fr 1fr 0.9fr',padding:'13px 20px',borderBottom:'1px solid var(--line)',fontSize:11.5,color:'var(--muted)',fontWeight:600}} className="mono">
              <span>المستخدم</span><span>الدور</span><span>الباقة</span><span>الحالة</span><span></span>
            </div>
            {rows.map((u,i)=>{
              const suspended = u.status==='suspended';
              return (
                <div key={u.id} style={{display:'grid',gridTemplateColumns:'2fr 1.2fr 1fr 1fr 0.9fr',alignItems:'center',padding:'13px 20px',borderTop:i?'1px solid var(--line)':'none'}}>
                  <div style={{display:'flex',alignItems:'center',gap:11,minWidth:0}}>
                    <Avatar initials={(u.name||'؟').charAt(0)} size={36} color={['#12B886','#3A9BE0','#6B53F2','#F5B53D'][i%4]}/>
                    <div style={{minWidth:0}}><div style={{fontWeight:600,fontSize:13.5,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{u.name}</div><div className="mono" style={{fontSize:11,color:'var(--muted)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}} dir="ltr">{u.email}</div></div>
                  </div>
                  <span style={{fontSize:12.5}}>{UROLE[u.role]||u.role}</span>
                  <span className="mono" style={{fontSize:12.5,color:'var(--muted)'}}>{u.planCode||'—'}</span>
                  <span className="tag-mono" style={suspended?{background:'#FFEBE3',color:'#E0492A'}:{background:'var(--accent-soft)',color:'var(--accent-ink)'}}>{suspended?'موقوف':'نشط'}</span>
                  <div style={{textAlign:'end'}}>
                    <button className="btn btn-ghost btn-sm" disabled={update.isPending} onClick={()=>update.mutate({id:u.id, body:{status: suspended?'active':'suspended'}})}>{suspended?'تفعيل':'إيقاف'}</button>
                  </div>
                </div>
              );
            })}
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 20px',borderTop:'1px solid var(--line)'}}>
              <button className="btn btn-ghost btn-sm" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>السابق</button>
              <span className="mono" style={{fontSize:12,color:'var(--muted)'}}>صفحة {info?.page ?? page}{info?.totalPages?` / ${info.totalPages}`:''}</span>
              <button className="btn btn-ghost btn-sm" disabled={info?.totalPages ? page>=info.totalPages : rows.length<15} onClick={()=>setPage(p=>p+1)}>التالي</button>
            </div>
          </div>
        )}
      {update.isError && <p style={{color:'var(--coral)',fontSize:12.5,marginTop:10}}>{update.error?.detail || 'تعذّر التحديث'}</p>}
    </div>
  );
}

// SVG area chart
function RevenueChart({data}){
  const W=560,H=180,pad=10;
  if(!data.length) return null;
  const max=Math.max(...data),min=Math.min(...data)-4;
  const span=(max-min)||1;
  const pts=data.map((v,i)=>[pad+i*(W-2*pad)/(Math.max(1,data.length-1)), H-pad-((v-min)/span)*(H-2*pad)]);
  const line=pts.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area=`${line} L${pts[pts.length-1][0]} ${H} L${pts[0][0]} ${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{width:'100%',height:'auto'}} dir="ltr">
      <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#12B886" stopOpacity="0.22"/><stop offset="1" stopColor="#12B886" stopOpacity="0"/></linearGradient></defs>
      {[0,0.5,1].map(g=><line key={g} x1={pad} x2={W-pad} y1={pad+g*(H-2*pad)} y2={pad+g*(H-2*pad)} stroke="var(--line)" strokeWidth="1"/>)}
      <path d={area} fill="url(#rev)"/>
      <path d={line} fill="none" stroke="#12B886" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      {pts.map((p,i)=>i===pts.length-1 && <circle key={i} cx={p[0]} cy={p[1]} r="4.5" fill="#12B886" stroke="#fff" strokeWidth="2"/>)}
    </svg>
  );
}

function ADashboard({go}){
  const q = useAdminDashboard();
  const [exportOpen,setExportOpen]=React.useState(false);
  if(q.isPending) return <PageLoading label="جارٍ تحميل لوحة النظام…"/>;
  if(q.isError) return <PageError error={q.error} onRetry={q.refetch}/>;
  const d = q.data;
  // Null-safe against partial/missing fields in the real response (prevents a crash;
  // missing numbers render as 0/—, not invented data).
  const k = d.kpis || {};
  const revenueMonthly = d.revenueMonthly || [];
  const planSplit = d.planSplit || [];
  const recentSignups = d.recentSignups || [];
  const serviceHealth = d.serviceHealth || [];
  const num = (n) => (n ?? 0).toLocaleString();
  const pct = (n) => (n ?? 0);
  const KPI = [
    { label:'الإيراد الشهري (MRR)', value:`$${((k.mrrCents ?? 0)/100000).toFixed(1)}k`, delta:`${pct(k.mrrDeltaPct)>=0?'+':''}${pct(k.mrrDeltaPct)}٪`, up:pct(k.mrrDeltaPct)>=0, icon:'bolt', color:'#12B886' },
    { label:'إجمالي المستخدمين', value:num(k.totalUsers), delta:`${pct(k.usersDelta)>=0?'+':''}${num(k.usersDelta)}`, up:pct(k.usersDelta)>=0, icon:'users', color:'#3A9BE0' },
    { label:'نشطون يومياً', value:num(k.dau), delta:`${pct(k.dauDeltaPct)>=0?'+':''}${pct(k.dauDeltaPct)}٪`, up:pct(k.dauDeltaPct)>=0, icon:'fire', color:'#FF6A45' },
    { label:'معدّل التسرّب', value:`${pct(k.churnPct)}٪`, delta:`${pct(k.churnDeltaPct)>=0?'+':''}${pct(k.churnDeltaPct)}٪`, up:pct(k.churnDeltaPct)<=0, icon:'target', color:'#6B53F2' },
  ];
  const planColors=['#12B886','#3A9BE0','#6B53F2','#F5B53D'];

  return (
    <div className="page fade-in">
      <div className="page-head" style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:20,flexWrap:'wrap'}}>
        <div><div className="eyebrow" style={{marginBottom:8}}>// لوحة النظام</div><h1 className="page-title">نظرة عامة على المنصة</h1><p className="page-sub">آخر تحديث الآن · مؤشرات الأداء اللحظية.</p></div>
        <button className="btn btn-ghost" onClick={()=>setExportOpen(true)}><Icon name="download" size={17}/> تصدير تقرير</button>
      </div>
      {exportOpen && <ReportExportModal onClose={()=>setExportOpen(false)}/>}

      <div className="grid stagger" style={{gridTemplateColumns:'repeat(4,1fr)',marginBottom:22}}>
        {KPI.map(kp=>(
          <div key={kp.label} className="card" style={{padding:'18px 20px'}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:14}}>
              <span style={{fontSize:12.5,color:'var(--muted)',fontWeight:500}}>{kp.label}</span>
              <span style={{width:32,height:32,borderRadius:9,background:kp.color+'18',color:kp.color,display:'grid',placeItems:'center'}}><Icon name={kp.icon} size={17}/></span>
            </div>
            <div className="mono" style={{fontSize:26,fontWeight:700,letterSpacing:'-.02em'}}>{kp.value}</div>
            <div style={{display:'flex',alignItems:'center',gap:5,marginTop:6,fontSize:12,color:kp.up?'var(--accent-ink)':'var(--coral)',fontWeight:600}}>
              <Icon name="arrowL" size={13} style={{transform:kp.up?'rotate(45deg)':'rotate(-45deg)'}}/>{kp.delta}
            </div>
          </div>
        ))}
      </div>

      <div className="grid" style={{gridTemplateColumns:'1.6fr 1fr',alignItems:'start',marginBottom:22}}>
        <div className="card" style={{padding:'22px 24px'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:18}}>
            <div><h3 style={{margin:0,fontSize:15.5,fontWeight:700}}>الإيراد الشهري</h3><span style={{fontSize:12,color:'var(--muted)'}}>آخر {revenueMonthly.length} شهراً</span></div>
            <span className="chip accent">{pct(d.revenueGrowthPct)>=0?'+':''}{pct(d.revenueGrowthPct)}٪ نمو</span>
          </div>
          <RevenueChart data={revenueMonthly.map(r=>r.mrrCents)}/>
          <div style={{display:'flex',justifyContent:'space-between',marginTop:8}} className="mono">
            {revenueMonthly.filter((_,i)=>i%2===0).map((r,i)=><span key={i} style={{fontSize:10.5,color:'var(--muted-2)'}}>{MONTHS[(r.month-1)%12]}</span>)}
          </div>
        </div>
        <div className="card" style={{padding:'22px 24px'}}>
          <h3 style={{margin:'0 0 18px',fontSize:15.5,fontWeight:700}}>توزيع الاشتراكات</h3>
          <div style={{display:'flex',flexDirection:'column',gap:14}}>
            {planSplit.map((p,i)=>(
              <div key={p.planCode}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}><span style={{fontSize:13,fontWeight:500}}>{p.name}</span><span className="mono" style={{fontSize:12,color:'var(--muted)'}}>{(p.count ?? 0).toLocaleString()}</span></div>
                <div className="progress"><i style={{width:`${p.pct}%`,background:planColors[i%4]}}/></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid" style={{gridTemplateColumns:'1.6fr 1fr',alignItems:'start'}}>
        <div>
          <SectionHead mono="// آخر التسجيلات" title="مستخدمون جدد" action="كل المستخدمين" onAction={()=>go('users')}/>
          <div className="card" style={{overflow:'hidden'}}>
            {recentSignups.map((u,i)=>(
              <div key={u.id} style={{display:'flex',alignItems:'center',gap:13,padding:'13px 18px',borderTop:i?'1px solid var(--line)':'none'}}>
                <Avatar initials={(u.name||'؟').charAt(0)} size={38} color={['#12B886','#3A9BE0','#6B53F2','#F5B53D'][i%4]}/>
                <div style={{flex:1}}><div style={{fontWeight:600,fontSize:13.5}}>{u.name}</div><div className="mono" style={{fontSize:11.5,color:'var(--muted)'}} dir="ltr">{u.email}</div></div>
                {u.planCode && <span className="chip" style={{fontSize:11}}>{u.planCode}</span>}
                <span style={{fontSize:11.5,color:'var(--muted)',width:80,textAlign:'end'}}>{u.joinedAt}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <SectionHead mono="// الصحة" title="حالة الخدمات" action="التفاصيل" onAction={()=>go('infra')}/>
          <div className="card" style={{padding:'8px 0'}}>
            {serviceHealth.slice(0,5).map((s,i)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:11,padding:'10px 18px'}}>
                <span style={{width:9,height:9,borderRadius:'50%',background:s.status==='operational'?'var(--accent)':'#F5B53D',boxShadow:`0 0 0 3px ${s.status==='operational'?'var(--accent-soft)':'#FDF3DD'}`}}/>
                <span className="mono" style={{flex:1,fontSize:12.5}} dir="ltr">{s.name}</span>
                <span className="mono" style={{fontSize:11,color:'var(--muted)'}}>{s.latencyMs}ms</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const CONTENT_TABS = [
  { label:'بانتظار الموافقة', value:'pending_approval' },
  { label:'مسودّات', value:'draft' },
  { label:'منشور', value:'published' },
  { label:'الكل', value:undefined },
];
const CSTATUS = {
  draft:['مسودّة','#B8860B','#FDF3DD'],
  pending_approval:['بانتظار الموافقة','#3A9BE0','#E8F2FB'],
  published:['منشور','var(--accent-ink)','var(--accent-soft)'],
};

function AContent(){
  const [tab,setTab]=React.useState(0);
  const [building,setBuilding]=React.useState(false);
  const q = useAdminPaths(CONTENT_TABS[tab].value);
  const approve = useApprovePath();
  const reject = useRejectPath();
  const confirm = useConfirm();

  if(building) return <PathBuilder onDone={()=>setBuilding(false)}/>;

  const doReject = async (id)=>{
    const note = await confirm({ title:'رفض المسار', message:'سيصل السبب للمؤلّف ويعود المسار إلى مسودّة.', withInput:true, placeholder:'سبب الرفض…', confirmText:'رفض', danger:true });
    if(note) reject.mutate({ id, note });
  };

  return (
    <div className="page fade-in">
      <div className="page-head" style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:20}}>
        <div><div className="eyebrow" style={{marginBottom:8}}>// المحتوى والمسارات</div><h1 className="page-title">إدارة وموافقة المسارات</h1><p className="page-sub">راجِع المسارات المُرسلة، وانشرها أو ارفضها مع السبب.</p></div>
        <button className="btn btn-accent" onClick={()=>setBuilding(true)}><Icon name="plus" size={18}/> مسار جديد</button>
      </div>

      <div style={{display:'flex',gap:8,marginBottom:18}}>{CONTENT_TABS.map((t,i)=><Pill key={t.label} active={tab===i} onClick={()=>setTab(i)}>{t.label}</Pill>)}</div>

      {q.isPending ? <PageLoading label="جارٍ تحميل المحتوى…"/>
        : q.isError ? <PageError error={q.error} onRetry={q.refetch}/>
        : q.data.length===0 ? <div className="card" style={{padding:30,textAlign:'center',color:'var(--muted)'}}>لا مسارات في هذا التبويب</div>
        : (
          <div className="card" style={{overflow:'hidden'}}>
            {q.data.map((c,i)=>{
              const [label,color,bg]=CSTATUS[c.status]||CSTATUS.draft;
              return (
                <div key={c.id} style={{display:'flex',alignItems:'center',gap:14,padding:'14px 20px',borderTop:i?'1px solid var(--line)':'none'}}>
                  <span style={{width:34,height:34,borderRadius:9,background:(LANG[c.languageCode]?.color||'#999')+'18',color:LANG[c.languageCode]?.color,display:'grid',placeItems:'center',flex:'none'}}><Icon name="layers" size={17}/></span>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:600,fontSize:14}}>{c.title}</div>
                    <div className="mono" style={{fontSize:11,color:'var(--muted)',marginTop:2}}>{c.slug} · {c.modulesCount ?? 0} وحدات · {LANG[c.languageCode]?.name||c.languageCode}</div>
                  </div>
                  <span className="tag-mono" style={{background:bg,color}}>{label}</span>
                  {c.status==='pending_approval' && (
                    <div style={{display:'flex',gap:8}}>
                      <button className="btn btn-ghost btn-sm" disabled={reject.isPending} onClick={()=>doReject(c.id)}>رفض</button>
                      <button className="btn btn-accent btn-sm" disabled={approve.isPending} onClick={()=>approve.mutate(c.id)}><Icon name="check" size={15}/> نشر</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      {(approve.isError||reject.isError) && <p style={{color:'var(--coral)',fontSize:12.5,marginTop:10}}>{(approve.error||reject.error)?.detail || 'تعذّرت العملية'}</p>}
    </div>
  );
}

function AInfra(){
  const metricsQ = useInfraMetrics();
  const servicesQ = useServices();
  const live = useAdminMetricsStream();   // WS overrides when connected

  const m = live.infra || metricsQ.data;
  const services = live.services || servicesQ.data;

  if((metricsQ.isPending && !live.infra) || (servicesQ.isPending && !live.services)) return <PageLoading label="جارٍ تحميل المراقبة…"/>;
  if(metricsQ.isError && !live.infra) return <PageError error={metricsQ.error} onRetry={metricsQ.refetch}/>;
  if(servicesQ.isError && !live.services) return <PageError error={servicesQ.error} onRetry={servicesQ.refetch}/>;

  const containerPct = m.containers.total ? Math.round(m.containers.active/m.containers.total*100) : 0;
  const INFRA = [
    { label:'المعالج (CPU)', val:m.cpu, color:'#12B886', raw:`${m.cpu}٪` },
    { label:'الذاكرة (RAM)', val:m.ram, color:'#3A9BE0', raw:`${m.ram}٪` },
    { label:'الطلبات/ثانية', val:Math.min(100,m.rps/40), color:'#6B53F2', raw:`${m.rps>=1000?(m.rps/1000).toFixed(1)+'k':m.rps}` },
    { label:'حاويات نشطة', val:containerPct, color:'#F5B53D', raw:`${m.containers.active} / ${m.containers.total}` },
  ];
  const okCount = services.filter(s=>s.status==='operational').length;

  return (
    <div className="page fade-in">
      <div className="page-head"><div className="eyebrow" style={{marginBottom:8}}>// البنية التحتية</div><h1 className="page-title">مراقبة الأنظمة (Monitoring)</h1><p className="page-sub">صحة الخدمات المصغّرة (Microservices) ومؤشرات الأداء اللحظية.</p></div>

      <div className="grid" style={{gridTemplateColumns:'repeat(4,1fr)',marginBottom:22}}>
        {INFRA.map((x,i)=>(
          <div key={i} className="card" style={{padding:'18px 20px'}}>
            <div style={{fontSize:12.5,color:'var(--muted)',marginBottom:10}}>{x.label}</div>
            <div className="mono" style={{fontSize:24,fontWeight:700,marginBottom:10}}>{x.raw}</div>
            <div className="progress"><i style={{width:`${x.val}%`,background:x.color}}/></div>
          </div>
        ))}
      </div>

      <SectionHead mono="// الخدمات المصغّرة" title="حالة الخدمات" sub={`${services.length} خدمات · ${okCount} تعمل بكفاءة · ${services.length-okCount} غير ذلك`}/>
      <div className="card" style={{overflow:'hidden'}}>
        <div style={{display:'grid',gridTemplateColumns:'2fr 1fr 1fr 1fr 1.4fr',padding:'13px 20px',borderBottom:'1px solid var(--line)',fontSize:11.5,color:'var(--muted)',fontWeight:600}} className="mono">
          <span>الخدمة</span><span>الحالة</span><span>التشغيل</span><span>زمن الاستجابة</span><span>الحِمل</span>
        </div>
        {services.map((s,i)=>{
          const ok=s.status==='operational';
          return (
            <div key={i} style={{display:'grid',gridTemplateColumns:'2fr 1fr 1fr 1fr 1.4fr',alignItems:'center',padding:'14px 20px',borderTop:i?'1px solid var(--line)':'none'}}>
              <span className="mono" style={{fontSize:13,fontWeight:500}} dir="ltr">{s.name}</span>
              <div style={{display:'flex',alignItems:'center',gap:7}}><span style={{width:8,height:8,borderRadius:'50%',background:ok?'var(--accent)':'#F5B53D'}}/><span style={{fontSize:12.5,color:ok?'var(--accent-ink)':'#B8860B',fontWeight:600}}>{ok?'تعمل':s.status==='slow'?'بطيئة':'معطّلة'}</span></div>
              <span className="mono" style={{fontSize:12.5,color:'var(--muted)'}}>{s.uptimePct}٪</span>
              <span className="mono" style={{fontSize:12.5,color:s.latencyMs>=1000?'#E0492A':'var(--ink-2)'}}>{s.latencyMs>=1000?`${(s.latencyMs/1000).toFixed(1)}s`:`${s.latencyMs}ms`}</span>
              <div style={{display:'flex',alignItems:'center',gap:9,paddingInlineEnd:16}}><div className="progress" style={{flex:1}}><i style={{width:`${s.loadPct}%`,background:s.loadPct>80?'#FF6A45':s.loadPct>60?'#F5B53D':'var(--accent)'}}/></div><span className="mono" style={{fontSize:11,color:'var(--muted)',width:34}}>{s.loadPct}٪</span></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const REPORT_TYPES = [['platform','تقرير المنصة'],['financial','مالي'],['content_performance','أداء المحتوى'],['mentor_activity','نشاط الموجّهين'],['learner_progress','تقدّم المتعلّمين'],['leaderboard','لوحة الصدارة'],['infra_sla','البنية / SLA']];

function ReportExportModal({ onClose }){
  const exp = useExportReport();
  const [f,setF]=React.useState({ type:'platform', range:'30d', format:'pdf' });
  const set=(k,v)=>setF(s=>({...s,[k]:v}));
  const run=()=>exp.mutate(f, { onSuccess:(res)=>{ if(res?.downloadUrl){ window.open(res.downloadUrl,'_blank'); onClose(); } } });
  return (
    <Modal open onClose={onClose} title="تصدير تقرير"
      footer={<>
        <button className="btn btn-ghost btn-sm" onClick={onClose}>إغلاق</button>
        <button className="btn btn-accent btn-sm" disabled={exp.isPending} onClick={run}>{exp.isPending?'جارٍ التجهيز…':'تصدير'}</button>
      </>}>
      <MField label="نوع التقرير"><select style={fieldInput} value={f.type} onChange={e=>set('type',e.target.value)}>{REPORT_TYPES.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></MField>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
        <MField label="المدى"><select style={fieldInput} value={f.range} onChange={e=>set('range',e.target.value)}><option value="7d">آخر ٧ أيام</option><option value="30d">آخر ٣٠ يوماً</option><option value="90d">آخر ٩٠ يوماً</option><option value="year">السنة</option></select></MField>
        <MField label="الصيغة"><select style={fieldInput} value={f.format} onChange={e=>set('format',e.target.value)}><option value="pdf">PDF</option><option value="csv">CSV</option></select></MField>
      </div>
      {exp.isSuccess && !exp.data?.downloadUrl && <p style={{color:'var(--accent-ink)',fontSize:12.5}}>تم بدء التجهيز (#{exp.data?.exportId ?? '—'}) — سيتوفّر الرابط قريباً.</p>}
      {exp.isError && <p style={{color:'var(--coral)',fontSize:12.5}}>{exp.error?.detail || 'تعذّر التصدير'}</p>}
    </Modal>
  );
}
