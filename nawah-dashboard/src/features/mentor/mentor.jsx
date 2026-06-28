/* ===== MENTOR role pages — API-backed ===== */
import React from 'react';
import { Icon } from '@/shared/ui/Icon.jsx';
import { Avatar, LangBadge, DiffBadge, SectionHead, Stat, Pill } from '@/shared/ui/ui.jsx';
import { PageLoading, PageError } from '@/shared/ui/States.jsx';
import { useMentorDashboard, useMentorStudents, useMessageStudent, useMentorQuestions, useAnswerQuestion, useMentorSchedule } from '@/shared/api';
import { MentorReviews } from './MentorReviews.jsx';
import { AuthoringPage } from '@/features/authoring/authoring.jsx';

// `perm` items render only when the user holds that permission (filtered in App.jsx).
export const MENTOR_NAV = [
  { id:'dashboard', label:'لوحة الموجّه', icon:'dashboard' },
  { id:'students', label:'طلابي', icon:'users' },
  { id:'reviews', label:'مراجعة المشاريع', icon:'code' },
  { id:'authoring', label:'تأليف المسارات', icon:'layers', perm:'content.author' },
  { id:'questions', label:'أسئلة الطلاب', icon:'message' },
  { id:'schedule', label:'الجدول', icon:'calendar' },
];

export function MentorPages({route, go}){
  if(route==='reviews') return <MentorReviews/>;
  if(route==='students') return <MentorStudents/>;
  if(route==='authoring') return <AuthoringPage/>;
  if(route==='questions') return <MentorQuestions/>;
  if(route==='schedule') return <MentorSchedule/>;
  return <MentorDashboard go={go}/>;
}

const SESSION_TYPE = { mentoring:'جلسة إرشاد', project_review:'مراجعة مشروع', group:'جلسة جماعية' };

const STATUS = { advanced:['متقدّم','#0E9568','#E2F6EE'], active:['نشط','#3A9BE0','#E8F2FB'], struggling:['متعثّر','#E0492A','#FFEBE3'] };
export function statusChip(status){
  const [label,c,bg] = STATUS[status] || STATUS.active;
  return <span className="tag-mono" style={{background:bg,color:c}}>{label}</span>;
}

export function MentorDashboard({go}){
  const q = useMentorDashboard();
  if(q.isPending) return <PageLoading label="جارٍ تحميل لوحة الموجّه…"/>;
  if(q.isError) return <PageError error={q.error} onRetry={q.refetch}/>;
  const { stats, pendingReviews, strugglingStudents, todaySchedule, pendingQuestions } = q.data;

  return (
    <div className="page fade-in">
      <div className="page-head" style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:20,flexWrap:'wrap'}}>
        <div>
          <div className="eyebrow" style={{marginBottom:8}}>// لوحة الموجّه</div>
          <h1 className="page-title">صباح الخير</h1>
          <p className="page-sub">لديك {stats.pendingReviews} مشاريع بانتظار المراجعة و{strugglingStudents.length} طلاب يحتاجون متابعة.</p>
        </div>
        <button className="btn btn-primary" onClick={()=>go('reviews')}><Icon name="code" size={18}/> ابدأ المراجعة</button>
      </div>

      <div className="grid stagger" style={{gridTemplateColumns:'repeat(4,1fr)',marginBottom:22}}>
        <Stat icon="users" label="طلابي النشطون" value={stats.activeStudents} color="#3A9BE0"/>
        <Stat icon="code" label="مراجعات معلّقة" value={stats.pendingReviews} color="#FF6A45"/>
        <Stat icon="star" label="تقييم الموجّه" value={stats.rating} color="#F5B53D"/>
        <Stat icon="checkCircle" label="مراجعات الشهر" value={stats.reviewsThisMonth} color="#12B886"/>
      </div>

      <div className="grid" style={{gridTemplateColumns:'1fr 340px',alignItems:'start'}}>
        <div style={{display:'flex',flexDirection:'column',gap:22}}>
          {/* pending reviews */}
          <div>
            <SectionHead mono="// قائمة المراجعة" title="مشاريع بانتظار مراجعتك" action="عرض الكل" onAction={()=>go('reviews')}/>
            <div className="card" style={{overflow:'hidden'}}>
              {pendingReviews.length===0 && <div style={{padding:18,color:'var(--muted)',fontSize:13}}>لا مشاريع معلّقة</div>}
              {pendingReviews.map((r,i)=>(
                <div key={r.projectId} style={{display:'flex',alignItems:'center',gap:14,padding:'15px 18px',borderTop:i?'1px solid var(--line)':'none'}}>
                  <Avatar initials={r.studentInitials} size={40} color="#6B53F2"/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:600,fontSize:14.5}}>{r.title}</div>
                    <div style={{fontSize:12,color:'var(--muted)',marginTop:3}}>{r.studentName} · {r.submittedAt}</div>
                  </div>
                  <LangBadge lang={r.languageCode} withName={false}/>
                  <DiffBadge diff={r.complexity}/>
                  <span className="mono" style={{fontSize:11.5,color:'var(--muted)'}}>{r.filesCount} ملف</span>
                  <button className="btn btn-ghost btn-sm" onClick={()=>go('reviews')}>مراجعة</button>
                </div>
              ))}
            </div>
          </div>
          {/* struggling students */}
          <div>
            <SectionHead mono="// يحتاجون متابعة" title="طلاب متعثّرون" action="كل الطلاب" onAction={()=>go('students')}/>
            <div className="grid" style={{gridTemplateColumns:'1fr 1fr'}}>
              {strugglingStudents.map(s=><StrugglingCard key={s.id} s={s}/>)}
            </div>
          </div>
        </div>

        {/* right: schedule + questions */}
        <div style={{display:'flex',flexDirection:'column',gap:22}}>
          <div className="card" style={{padding:'20px 22px'}}>
            <h3 style={{margin:'0 0 16px',fontSize:15,fontWeight:700}}>جدول اليوم</h3>
            <div style={{display:'flex',flexDirection:'column',gap:14}}>
              {todaySchedule.length===0 && <span style={{color:'var(--muted)',fontSize:13}}>لا جلسات اليوم</span>}
              {todaySchedule.map((e)=>(
                <div key={e.id} style={{display:'flex',gap:12}}>
                  <div className="mono" style={{fontSize:12.5,fontWeight:600,width:54,color:'var(--ink-2)',paddingTop:2}}>{new Date(e.scheduledAt).toLocaleTimeString('ar',{hour:'2-digit',minute:'2-digit'})}</div>
                  <div style={{width:3,borderRadius:3,background:e.color,flex:'none'}}/>
                  <div style={{flex:1}}>
                    <div style={{fontSize:13.5,fontWeight:600}}>{e.studentName || e.title}</div>
                    <div style={{fontSize:11.5,color:'var(--muted)',marginTop:2}}>{e.title} · {e.durationMinutes} د</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card" style={{padding:'20px 22px'}}>
            <h3 style={{margin:'0 0 14px',fontSize:15,fontWeight:700}}>أسئلة بانتظار ردّك</h3>
            <div style={{display:'flex',flexDirection:'column',gap:12}}>
              {pendingQuestions.length===0 && <span style={{color:'var(--muted)',fontSize:13}}>لا أسئلة معلّقة</span>}
              {pendingQuestions.map((qq,i)=>(
                <div key={qq.id} style={{paddingBottom:12,borderBottom:i<pendingQuestions.length-1?'1px solid var(--line)':'none'}}>
                  <div style={{display:'flex',gap:7,marginBottom:6}}><LangBadge lang={qq.languageCode} withName={false}/><span style={{fontSize:11.5,color:'var(--muted)'}}>{qq.studentName}</span></div>
                  <p style={{margin:0,fontSize:13.5,fontWeight:500,lineHeight:1.5}}>{qq.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StrugglingCard({s}){
  const msg = useMessageStudent(s.id);
  return (
    <div className="card" style={{padding:18,display:'flex',alignItems:'center',gap:13}}>
      <Avatar initials={s.initials} size={44} color={s.color || '#FF6A45'}/>
      <div style={{flex:1}}>
        <div style={{fontWeight:600,fontSize:14}}>{s.name}</div>
        <div style={{fontSize:11.5,color:'var(--muted)',marginTop:2}}>{s.pathTitle} · {s.lastActiveAt}</div>
        <div className="progress" style={{marginTop:8}}><i style={{width:`${s.progressPct}%`,background:s.color||'#FF6A45'}}/></div>
      </div>
      <button className="icon-btn" style={{background:'var(--surface-2)'}} disabled={msg.isPending} onClick={()=>msg.mutate('مرحباً، كيف يمكنني مساعدتك؟')}><Icon name="message" size={18}/></button>
    </div>
  );
}

const FILTERS = [
  { label:'الكل', value:undefined },
  { label:'متقدّمون', value:'advanced' },
  { label:'نشطون', value:'active' },
  { label:'متعثّرون', value:'struggling' },
];

export function MentorStudents(){
  const [idx,setIdx]=React.useState(0);
  const q = useMentorStudents(FILTERS[idx].value);
  const rows = (q.data?.pages ?? []).flatMap(p=>p.items);

  return (
    <div className="page fade-in">
      <div className="page-head"><div className="eyebrow" style={{marginBottom:8}}>// طلابي</div><h1 className="page-title">طلابك تحت إشرافك</h1><p className="page-sub">تابع تقدّم كل طالب وتدخّل عند الحاجة.</p></div>
      <div style={{display:'flex',gap:8,marginBottom:18}}>{FILTERS.map((x,i)=><Pill key={x.label} active={idx===i} onClick={()=>setIdx(i)}>{x.label}</Pill>)}</div>

      {q.isPending ? <PageLoading label="جارٍ تحميل الطلاب…"/>
        : q.isError ? <PageError error={q.error} onRetry={q.refetch}/>
        : (
          <div className="card" style={{overflow:'hidden'}}>
            <div style={{display:'grid',gridTemplateColumns:'2fr 1.4fr 1.6fr 1fr 0.8fr',padding:'13px 20px',borderBottom:'1px solid var(--line)',fontSize:11.5,color:'var(--muted)',fontWeight:600}} className="mono">
              <span>الطالب</span><span>المسار</span><span>التقدّم</span><span>آخر نشاط</span><span>الحالة</span>
            </div>
            {rows.map((s,i)=>(
              <div key={s.id} style={{display:'grid',gridTemplateColumns:'2fr 1.4fr 1.6fr 1fr 0.8fr',alignItems:'center',padding:'14px 20px',borderTop:i?'1px solid var(--line)':'none'}}>
                <div style={{display:'flex',alignItems:'center',gap:11}}><Avatar initials={s.initials} size={38} color={s.color||'#3A9BE0'}/><span style={{fontWeight:600,fontSize:14}}>{s.name}</span></div>
                <div><LangBadge lang={s.languageCode}/></div>
                <div style={{display:'flex',alignItems:'center',gap:10,paddingInlineEnd:20}}><div className="progress" style={{flex:1}}><i style={{width:`${s.progressPct}%`,background:s.color||'#3A9BE0'}}/></div><span className="mono" style={{fontSize:11.5,color:'var(--muted)'}}>{s.progressPct}٪</span></div>
                <span style={{fontSize:12.5,color:'var(--muted)'}}>{s.lastActiveAt}</span>
                <div>{statusChip(s.status)}</div>
              </div>
            ))}
            {q.hasNextPage && <button className="btn btn-ghost btn-sm" style={{margin:14}} onClick={()=>q.fetchNextPage()} disabled={q.isFetchingNextPage}>تحميل المزيد</button>}
          </div>
        )}
    </div>
  );
}

/* ── Questions inbox ── */
const QFILTERS = [{ label:'مفتوحة', value:'open' }, { label:'مُجابة', value:'answered' }];

function MentorQuestions(){
  const [idx,setIdx]=React.useState(0);
  const q = useMentorQuestions(QFILTERS[idx].value);
  const rows = (q.data?.pages ?? []).flatMap(p=>p.items);
  return (
    <div className="page fade-in">
      <div className="page-head"><div className="eyebrow" style={{marginBottom:8}}>// أسئلة الطلاب</div><h1 className="page-title">أسئلة بانتظار ردّك</h1><p className="page-sub">أجِب على أسئلة طلابك المرتبطة بالمسارات والتمارين.</p></div>
      <div style={{display:'flex',gap:8,marginBottom:18}}>{QFILTERS.map((f,i)=><Pill key={f.value} active={idx===i} onClick={()=>setIdx(i)}>{f.label}</Pill>)}</div>
      {q.isPending ? <PageLoading label="جارٍ تحميل الأسئلة…"/>
        : q.isError ? <PageError error={q.error} onRetry={q.refetch}/>
        : rows.length===0 ? <div className="card" style={{padding:30,textAlign:'center',color:'var(--muted)'}}>لا أسئلة في هذا التبويب</div>
        : (
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            {rows.map(qq=><QuestionCard key={qq.id} q={qq}/>)}
            {q.hasNextPage && <button className="btn btn-ghost btn-sm" style={{alignSelf:'center'}} onClick={()=>q.fetchNextPage()} disabled={q.isFetchingNextPage}>تحميل المزيد</button>}
          </div>
        )}
    </div>
  );
}

function QuestionCard({ q }){
  const answer = useAnswerQuestion();
  const [open,setOpen]=React.useState(false);
  const [body,setBody]=React.useState('');
  const submit = ()=> body.trim() && answer.mutate({ id:q.id, body:body.trim() }, { onSuccess:()=>{ setOpen(false); setBody(''); } });
  return (
    <div className="card" style={{padding:'18px 20px'}}>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
        <LangBadge lang={q.languageCode} withName={false}/>
        <span style={{fontWeight:600,fontSize:13.5}}>{q.studentName}</span>
        <span style={{fontSize:11.5,color:'var(--muted)'}}>{q.createdAt}</span>
        <div style={{flex:1}}/>
        {typeof q.votes==='number' && <span className="mono" style={{fontSize:11.5,color:'var(--muted)'}}><Icon name="bolt" size={12} style={{verticalAlign:-1}}/> {q.votes}</span>}
        <span className="tag-mono" style={q.status==='answered'?{background:'var(--accent-soft)',color:'var(--accent-ink)'}:{background:'#FDF3DD',color:'#B8860B'}}>{q.status==='answered'?'مُجاب':'مفتوح'}</span>
      </div>
      <p style={{margin:'0 0 12px',fontSize:14.5,fontWeight:500,lineHeight:1.6}}>{q.body}</p>
      {q.status!=='answered' && (open
        ? <div style={{display:'flex',flexDirection:'column',gap:8}}>
            <textarea value={body} onChange={e=>setBody(e.target.value)} placeholder="اكتب إجابتك…" style={{width:'100%',minHeight:80,border:'1px solid var(--line-strong)',borderRadius:12,padding:'11px 13px',fontSize:13.5,outline:'none',resize:'vertical',fontFamily:'var(--ui)'}}/>
            {answer.isError && <span style={{color:'var(--coral)',fontSize:12.5}}>{answer.error?.detail || 'تعذّر الإرسال'}</span>}
            <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
              <button className="btn btn-ghost btn-sm" onClick={()=>setOpen(false)}>إلغاء</button>
              <button className="btn btn-accent btn-sm" disabled={answer.isPending || !body.trim()} onClick={submit}><Icon name="send" size={15}/> إرسال</button>
            </div>
          </div>
        : <button className="btn btn-primary btn-sm" onClick={()=>setOpen(true)}><Icon name="message" size={15}/> أجِب</button>)}
    </div>
  );
}

/* ── Schedule ── */
function MentorSchedule(){
  const q = useMentorSchedule();
  const sessions = q.data ?? [];
  return (
    <div className="page fade-in">
      <div className="page-head"><div className="eyebrow" style={{marginBottom:8}}>// الجدول</div><h1 className="page-title">جلساتك اليوم</h1><p className="page-sub">مواعيد الإرشاد ومراجعات المشاريع المجدولة.</p></div>
      {q.isPending ? <PageLoading label="جارٍ تحميل الجدول…"/>
        : q.isError ? <PageError error={q.error} onRetry={q.refetch}/>
        : sessions.length===0 ? <div className="card" style={{padding:30,textAlign:'center',color:'var(--muted)'}}>لا جلسات مجدولة</div>
        : (
          <div className="card" style={{padding:'8px 0'}}>
            {sessions.map((e,i)=>(
              <div key={e.id} style={{display:'flex',gap:14,alignItems:'center',padding:'14px 20px',borderTop:i?'1px solid var(--line)':'none'}}>
                <div className="mono" style={{fontSize:13,fontWeight:700,width:64,color:'var(--ink-2)'}}>{e.scheduledAt ? new Date(e.scheduledAt).toLocaleTimeString('ar',{hour:'2-digit',minute:'2-digit'}) : '—'}</div>
                <div style={{width:3,height:40,borderRadius:3,background:e.color||'#6B53F2',flex:'none'}}/>
                <div style={{flex:1}}>
                  <div style={{fontSize:14.5,fontWeight:600}}>{e.title || e.studentName}</div>
                  <div style={{fontSize:12,color:'var(--muted)',marginTop:2}}>{SESSION_TYPE[e.type]||e.type}{e.studentName?` · ${e.studentName}`:''} · {e.durationMinutes} د</div>
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
