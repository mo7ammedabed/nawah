/* ===== ENTERPRISE role pages — API-backed ===== */
import React from 'react';
import { Icon } from '@/shared/ui/Icon.jsx';
import { Avatar, SectionHead, Stat, Pill } from '@/shared/ui/ui.jsx';
import { PageLoading, PageError } from '@/shared/ui/States.jsx';
import { Modal, MField, fieldInput } from '@/shared/ui/Modal.jsx';
import { LANG } from '@/shared/config/lang.js';
import { useEnterpriseDashboard, useTalent, useSponsoredChallenges, useAddToShortlist, useShortlist, useRemoveFromShortlist, useCreateSponsoredChallenge } from '@/shared/api';

// TODO(api): nav badges (counts) removed — drive from enterprise dashboard stats if surfaced in the shell.
export const ENTERPRISE_NAV = [
  { id:'dashboard', label:'لوحة الشركة', icon:'dashboard' },
  { id:'talent', label:'البحث عن المواهب', icon:'search' },
  { id:'challenges', label:'تحدياتنا المرعية', icon:'rocket' },
  { id:'shortlist', label:'القائمة المختصرة', icon:'star' },
];

export function EnterprisePages({route, go}){
  if(route==='talent') return <ETalent/>;
  if(route==='challenges') return <EChallenges/>;
  if(route==='shortlist') return <EShortlist/>;
  return <EDashboard go={go}/>;
}

function EShortlist(){
  const q = useShortlist();
  const remove = useRemoveFromShortlist();
  const rows = q.data ?? [];
  return (
    <div className="page fade-in">
      <div className="page-head"><div className="eyebrow" style={{marginBottom:8}}>// القائمة المختصرة</div><h1 className="page-title">مواهبك المختارة</h1><p className="page-sub">المرشّحون الذين أضفتهم لمتابعتهم والتواصل معهم.</p></div>
      {q.isPending ? <PageLoading label="جارٍ تحميل القائمة…"/>
        : q.isError ? <PageError error={q.error} onRetry={q.refetch}/>
        : rows.length===0 ? <div className="card" style={{padding:30,textAlign:'center',color:'var(--muted)'}}>قائمتك المختصرة فارغة — أضِف مواهب من صفحة البحث.</div>
        : (
          <div className="card" style={{overflow:'hidden'}}>
            {rows.map((t,i)=>(
              <div key={t.shortlistId || t.talentUserId} style={{display:'flex',alignItems:'center',gap:14,padding:'15px 20px',borderTop:i?'1px solid var(--line)':'none'}}>
                <Avatar initials={t.initials} size={42} color="#3A9BE0"/>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:600,fontSize:14.5}}>{t.name}</div>
                  {t.note && <div style={{fontSize:12,color:'var(--muted)',marginTop:2}}>{t.note}</div>}
                </div>
                {typeof t.matchPct==='number' && <div style={{textAlign:'center'}}><div className="mono" style={{fontSize:16,fontWeight:700,color:'var(--accent)'}}>{t.matchPct}٪</div><div style={{fontSize:10,color:'var(--muted)'}}>مطابقة</div></div>}
                <button className="btn btn-ghost btn-sm" disabled={remove.isPending} onClick={()=>remove.mutate(t.talentUserId)}>إزالة</button>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}

function EDashboard({go}){
  const q = useEnterpriseDashboard();
  if(q.isPending) return <PageLoading label="جارٍ تحميل لوحة الشركة…"/>;
  if(q.isError) return <PageError error={q.error} onRetry={q.refetch}/>;
  const { stats, recommendedTalent, sponsoredChallenges, hiringFunnel } = q.data;

  return (
    <div className="page fade-in">
      <div className="page-head" style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:20,flexWrap:'wrap'}}>
        <div>
          <div className="eyebrow" style={{marginBottom:8}}>// لوحة الشركة</div>
          <h1 className="page-title">اكتشف المواهب الصاعدة</h1>
          <p className="page-sub">اكتشف المواهب في حاضنة نواة، واطرح تحدياتك برعايتك.</p>
        </div>
        <button className="btn btn-accent" onClick={()=>go('talent')}><Icon name="search" size={18}/> ابحث عن موهبة</button>
      </div>

      <div className="grid stagger" style={{gridTemplateColumns:'repeat(4,1fr)',marginBottom:22}}>
        <Stat icon="users" label="مواهب في الحاضنة" value={stats.talentInIncubator?.toLocaleString()} color="#3A9BE0"/>
        <Stat icon="target" label="مطابقون لمعاييرك" value={stats.matching} color="#12B886"/>
        <Stat icon="star" label="قائمتك المختصرة" value={stats.shortlist} color="#F5B53D"/>
        <Stat icon="rocket" label="تحديات نشطة" value={stats.activeChallenges} color="#6B53F2"/>
      </div>

      <div className="grid" style={{gridTemplateColumns:'1fr 360px',alignItems:'start'}}>
        <div style={{display:'flex',flexDirection:'column',gap:22}}>
          <div>
            <SectionHead mono="// أفضل المطابقات" title="مواهب موصى بها لك" action="كل المواهب" onAction={()=>go('talent')}/>
            <div className="grid" style={{gridTemplateColumns:'1fr 1fr'}}>
              {recommendedTalent.slice(0,2).map(t=><TalentCard key={t.id} t={t}/>)}
            </div>
          </div>
          <div>
            <SectionHead mono="// تحدياتك" title="التحديات المرعية" action="إدارة" onAction={()=>go('challenges')}/>
            <div className="card" style={{overflow:'hidden'}}>
              {sponsoredChallenges.length===0 && <div style={{padding:18,color:'var(--muted)',fontSize:13}}>لا تحديات</div>}
              {sponsoredChallenges.map((c,i)=>(
                <div key={c.id} style={{display:'flex',alignItems:'center',gap:14,padding:'15px 18px',borderTop:i?'1px solid var(--line)':'none'}}>
                  <span style={{width:40,height:40,borderRadius:11,background:(c.color||'#6B53F2')+'18',color:c.color||'#6B53F2',display:'grid',placeItems:'center',flex:'none'}}><Icon name="rocket" size={20}/></span>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:600,fontSize:14}}>{c.title}</div>
                    <div className="mono" style={{fontSize:11.5,color:'var(--muted)',marginTop:3}}>{c.participantsCount} مشارك · {c.submissionsCount} حلّ</div>
                  </div>
                  <SponsoredStatus status={c.status}/>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* hiring funnel */}
        <div className="card" style={{padding:'22px 24px'}}>
          <h3 style={{margin:'0 0 4px',fontSize:15.5,fontWeight:700}}>قمع التوظيف</h3>
          <p style={{margin:'0 0 20px',fontSize:12.5,color:'var(--muted)'}}>من الحاضنة إلى عرض العمل</p>
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            {hiringFunnel.map((f,i)=>{
              const c=['#3A9BE0','#4DA9DC','#12B886','#6B53F2','#FF6A45'][i%5];
              return (
                <div key={i}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:5}}><span style={{fontSize:12.5,fontWeight:500}}>{f.stage}</span><span className="mono" style={{fontSize:12,fontWeight:700}}>{f.count}</span></div>
                  <div style={{height:30,borderRadius:8,background:c,width:`${f.relativeWidthPct}%`,minWidth:60,display:'flex',alignItems:'center',paddingInline:10,transition:'.5s'}}><span className="mono" style={{fontSize:10.5,color:'#fff'}}>{f.relativeWidthPct}٪</span></div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function SponsoredStatus({status}){
  const live = status==='live';
  return <span className="tag-mono" style={live?{background:'#FFEBE3',color:'#E0492A'}:{background:'var(--surface-2)',color:'var(--muted)',border:'1px solid var(--line)'}}>{live?'مباشر':status==='scheduled'?'مجدول':'منتهٍ'}</span>;
}

function TalentCard({t}){
  const shortlist = useAddToShortlist();
  return (
    <div className="card" style={{padding:20,display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',alignItems:'center',gap:12}}>
        <Avatar initials={t.initials} size={48} color={t.color||'#3A9BE0'}/>
        <div style={{flex:1}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}><span style={{fontWeight:700,fontSize:15}}>{t.name}</span>{t.isAvailableForHire && <span style={{width:8,height:8,borderRadius:'50%',background:'var(--accent)'}} title="متاح للعمل"/>}</div>
          <div style={{fontSize:12.5,color:'var(--muted)',marginTop:2}}>{t.title} · مستوى {t.level}</div>
        </div>
        <div style={{textAlign:'center'}}>
          <div className="mono" style={{fontSize:19,fontWeight:700,color:'var(--accent)'}}>{t.matchPct}٪</div>
          <div style={{fontSize:10,color:'var(--muted)'}}>مطابقة</div>
        </div>
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:7}}>
        {(t.skills||[]).map((s)=>(
          <div key={s.name} style={{display:'flex',alignItems:'center',gap:10}}>
            <span className="mono" style={{fontSize:11.5,width:64,color:'var(--ink-2)'}} dir="ltr">{s.name}</span>
            <div className="progress" style={{flex:1}}><i style={{width:`${s.value}%`,background:t.color||'#3A9BE0'}}/></div>
          </div>
        ))}
      </div>
      <div style={{display:'flex',alignItems:'center',gap:12,paddingTop:12,borderTop:'1px solid var(--line)'}}>
        <span className="mono" style={{fontSize:11.5,color:'var(--muted)'}}><Icon name="trophy" size={13} style={{verticalAlign:-2}}/> {t.badgesCount} وسام</span>
        <span className="mono" style={{fontSize:11.5,color:'var(--muted)'}}><Icon name="certificate" size={13} style={{verticalAlign:-2}}/> {t.certificatesCount}</span>
        <div style={{flex:1}}/>
        <button className="btn btn-primary btn-sm" style={{padding:'7px 14px'}} disabled={shortlist.isPending} onClick={()=>shortlist.mutate({talentUserId:t.id})}>أضف للقائمة</button>
      </div>
    </div>
  );
}

function ETalent(){
  const [search,setSearch]=React.useState('');
  const [skill,setSkill]=React.useState(undefined);
  const skills=['الكل','Flutter','React','Python','Node.js'];
  const q = useTalent(search || undefined, skill);
  const rows = (q.data?.pages ?? []).flatMap(p=>p.items);

  return (
    <div className="page fade-in">
      <div className="page-head"><div className="eyebrow" style={{marginBottom:8}}>// البحث عن المواهب</div><h1 className="page-title">اكتشف نجوم الحاضنة</h1><p className="page-sub">صفِّ حسب المهارة والمستوى، واعثر على الموهبة المناسبة لفريقك.</p></div>
      <div className="card" style={{padding:'14px 18px',marginBottom:20,display:'flex',alignItems:'center',gap:12}}>
        <Icon name="search" size={20} style={{color:'var(--muted)'}}/>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث بالاسم، المهارة، أو المسار…" style={{flex:1,border:'none',outline:'none',fontSize:14.5,background:'none'}}/>
      </div>
      <div style={{display:'flex',gap:8,marginBottom:20,flexWrap:'wrap'}}>{skills.map(s=><Pill key={s} active={(skill||'الكل')===s} onClick={()=>setSkill(s==='الكل'?undefined:s)}>{s}</Pill>)}</div>

      {q.isPending ? <PageLoading label="جارٍ البحث…"/>
        : q.isError ? <PageError error={q.error} onRetry={q.refetch}/>
        : rows.length===0 ? <div className="card" style={{padding:30,textAlign:'center',color:'var(--muted)'}}>لا نتائج</div>
        : <>
            <div className="grid" style={{gridTemplateColumns:'1fr 1fr'}}>{rows.map(t=><TalentCard key={t.id} t={t}/>)}</div>
            {q.hasNextPage && <button className="btn btn-ghost btn-sm" style={{margin:'18px auto 0',display:'block'}} onClick={()=>q.fetchNextPage()} disabled={q.isFetchingNextPage}>تحميل المزيد</button>}
          </>}
    </div>
  );
}

function EChallenges(){
  const q = useSponsoredChallenges();
  const [createOpen,setCreateOpen]=React.useState(false);
  return (
    <div className="page fade-in">
      {createOpen && <SponsoredChallengeModal onClose={()=>setCreateOpen(false)}/>}
      <div className="page-head" style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:20}}>
        <div><div className="eyebrow" style={{marginBottom:8}}>// التحديات المرعية</div><h1 className="page-title">تحدياتك على المنصة</h1><p className="page-sub">اطرح تحدياً برعاية شركتك واجذب المواهب لحلّه.</p></div>
        <button className="btn btn-accent" onClick={()=>setCreateOpen(true)}><Icon name="plus" size={18}/> تحدٍّ جديد</button>
      </div>
      {q.isPending ? <PageLoading label="جارٍ تحميل التحديات…"/>
        : q.isError ? <PageError error={q.error} onRetry={q.refetch}/>
        : (
          <div className="grid" style={{gridTemplateColumns:'repeat(3,1fr)'}}>
            {q.data.map((c)=>(
              <div key={c.id} className="card" style={{padding:0,overflow:'hidden'}}>
                <div style={{height:7,background:c.color||'#6B53F2'}}/>
                <div style={{padding:22}}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:16}}>
                    <span style={{width:46,height:46,borderRadius:13,background:(c.color||'#6B53F2')+'18',color:c.color||'#6B53F2',display:'grid',placeItems:'center'}}><Icon name="rocket" size={24}/></span>
                    <SponsoredStatus status={c.status}/>
                  </div>
                  <h3 style={{margin:'0 0 16px',fontSize:16.5,fontWeight:700}}>{c.title}</h3>
                  <div style={{display:'flex',gap:18,marginBottom:16}}>
                    <div><div className="mono" style={{fontSize:18,fontWeight:700}}>{c.participantsCount}</div><div style={{fontSize:11,color:'var(--muted)'}}>مشارك</div></div>
                    <div><div className="mono" style={{fontSize:18,fontWeight:700}}>{c.submissionsCount}</div><div style={{fontSize:11,color:'var(--muted)'}}>حلّ مُرسل</div></div>
                  </div>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',paddingTop:14,borderTop:'1px solid var(--line)'}}>
                    <span style={{fontSize:12.5,color:'var(--muted)'}}><Icon name="clock" size={14} style={{verticalAlign:-2}}/> {new Date(c.deadlineAt).toLocaleDateString('ar')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}

function SponsoredChallengeModal({ onClose }){
  const create = useCreateSponsoredChallenge();
  const [f,setF]=React.useState({ title:'', languageCode:'python', description:'', prize:'', deadlineAt:'' });
  const set=(k,v)=>setF(s=>({...s,[k]:v}));
  const valid = f.title.trim() && f.description.trim() && f.deadlineAt;
  const save=()=>create.mutate({
    title:f.title.trim(), languageCode:f.languageCode, description:f.description.trim(),
    prize:f.prize.trim()||undefined, deadlineAt:new Date(f.deadlineAt).toISOString(),
  }, { onSuccess:onClose });
  return (
    <Modal open onClose={onClose} title="تحدٍّ مرعي جديد" width={500}
      footer={<>
        <button className="btn btn-ghost btn-sm" onClick={onClose}>إلغاء</button>
        <button className="btn btn-accent btn-sm" disabled={!valid || create.isPending} onClick={save}>{create.isPending?'جارٍ…':'نشر التحدي'}</button>
      </>}>
      <MField label="عنوان التحدي"><input style={fieldInput} value={f.title} onChange={e=>set('title',e.target.value)} placeholder="تحدي بناء واجهة لوحة تحكم"/></MField>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
        <MField label="اللغة"><select style={fieldInput} value={f.languageCode} onChange={e=>set('languageCode',e.target.value)}>{Object.entries(LANG).map(([k,v])=><option key={k} value={k}>{v.name}</option>)}</select></MField>
        <MField label="الموعد النهائي"><input type="date" style={fieldInput} value={f.deadlineAt} onChange={e=>set('deadlineAt',e.target.value)}/></MField>
      </div>
      <MField label="الجائزة (اختياري)"><input style={fieldInput} value={f.prize} onChange={e=>set('prize',e.target.value)} placeholder="٥٠٠٠ ر.س"/></MField>
      <MField label="الوصف"><textarea style={{...fieldInput,height:'auto',minHeight:80,padding:'10px 12px',resize:'vertical'}} value={f.description} onChange={e=>set('description',e.target.value)} placeholder="اشرح هدف التحدي والمطلوب…"/></MField>
      {create.isError && <p style={{color:'var(--coral)',fontSize:12.5}}>{create.error?.detail || 'تعذّر النشر'}</p>}
    </Modal>
  );
}
