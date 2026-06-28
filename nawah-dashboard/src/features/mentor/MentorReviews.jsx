/* ===== MENTOR: project code review — API-backed ===== */
import React from 'react';
import { Icon } from '@/shared/ui/Icon.jsx';
import { Avatar, LangBadge, DiffBadge } from '@/shared/ui/ui.jsx';
import { highlight } from '@/shared/lib/highlight.js';
import { PageLoading, PageError, PageNotice } from '@/shared/ui/States.jsx';
import { useMentorReviews, useProject, useSubmitReview, useAnalyzeProject } from '@/shared/api';

export function MentorReviews(){
  const queue = useMentorReviews('pending');
  const [activeId,setActiveId]=React.useState(null);

  if(queue.isPending) return <PageLoading label="جارٍ تحميل قائمة المراجعة…"/>;
  if(queue.isError) return <PageError error={queue.error} onRetry={queue.refetch}/>;
  const items = queue.data;
  if(items.length===0) return <PageNotice icon="checkCircle" title="لا مشاريع للمراجعة" sub="لا توجد مشاريع معلّقة حالياً."/>;

  const currentId = activeId || items[0].projectId;

  return (
    <div className="fade-in" style={{display:'flex',height:'calc(100vh - 68px)'}}>
      {/* queue */}
      <div style={{width:280,flex:'none',borderInlineEnd:'1px solid var(--line)',background:'var(--surface)',display:'flex',flexDirection:'column'}}>
        <div style={{padding:'18px 20px',borderBottom:'1px solid var(--line)'}}>
          <div className="eyebrow" style={{marginBottom:4}}>قائمة المراجعة</div>
          <div style={{fontWeight:700,fontSize:16}}>{items.length} مشاريع معلّقة</div>
        </div>
        <div style={{flex:1,overflowY:'auto'}}>
          {items.map(r=>(
            <button key={r.projectId} onClick={()=>setActiveId(r.projectId)} style={{width:'100%',textAlign:'start',padding:'14px 18px',borderBottom:'1px solid var(--line)',background:currentId===r.projectId?'var(--surface-2)':'none',cursor:'pointer',display:'flex',gap:11,alignItems:'center',borderInlineStart:currentId===r.projectId?'3px solid var(--ink)':'3px solid transparent'}}>
              <Avatar initials={r.studentInitials} size={36} color="#6B53F2"/>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:600,fontSize:13.5,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{r.title}</div>
                <div style={{fontSize:11,color:'var(--muted)',marginTop:2}}>{r.studentName} · {r.submittedAt}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <ReviewDetail key={currentId} projectId={currentId}/>
    </div>
  );
}

function ReviewDetail({projectId}){
  const q = useProject(projectId);
  const submit = useSubmitReview(projectId);
  const analyze = useAnalyzeProject(projectId);
  const [ratings,setRatings]=React.useState({ratingStructure:0,ratingCodeQuality:0,ratingFunctionality:0});
  const [note,setNote]=React.useState('');

  if(q.isPending) return <div style={{flex:1,display:'grid',placeItems:'center'}}><PageLoading label="جارٍ تحميل المشروع…"/></div>;
  if(q.isError) return <div style={{flex:1}}><PageError error={q.error} onRetry={q.refetch}/></div>;

  const project = q.data;
  const file = project.files?.[0];
  const lines = (file?.content ?? '').split('\n');
  const comments = project.comments ?? [];
  const decide = (decision)=> submit.mutate({...ratings, generalNote:note, decision});

  return (
    <>
      {/* code */}
      <div style={{flex:1,display:'flex',flexDirection:'column',minWidth:0,background:'var(--code-bg)'}}>
        <div style={{display:'flex',alignItems:'center',gap:12,padding:'0 18px',height:52,borderBottom:'1px solid var(--code-line)'}}>
          <LangBadge lang={project.languageCode}/>
          <span className="mono" style={{fontSize:13,color:'var(--code-text)'}}>{file?.filename || '—'}</span>
          <span className="mono" style={{fontSize:11.5,color:'var(--code-dim)'}}>· {lines.length} سطر · {project.files?.length||0} ملفات</span>
          <div style={{flex:1}}/>
          <button className="btn btn-sm" style={{background:'#2A2840',color:'var(--code-text)'}} disabled={analyze.isPending} onClick={()=>analyze.mutate(undefined)}><Icon name="sparkle" size={15}/> {analyze.isPending?'جارٍ…':'تحليل AI'}</button>
        </div>
        <div style={{flex:1,overflowY:'auto',padding:'14px 0'}}>
          {analyze.data && (
            <div style={{margin:'0 16px 12px',background:'var(--code-panel)',border:'1px solid var(--code-line)',borderRadius:10,padding:'12px 14px'}}>
              <div className="mono" style={{fontSize:11,color:'var(--code-dim)',marginBottom:6}}>تحليل AI</div>
              <div style={{fontSize:12.5,color:'var(--code-text)',lineHeight:1.6}}>{analyze.data.summary}</div>
            </div>
          )}
          {lines.map((ln,i)=>{
            const hasComment=comments.find(c=>c.lineNumber===i+1);
            return (
              <div key={i}>
                <div className="mono" style={{display:'flex',fontSize:13,lineHeight:'22px'}}>
                  <span style={{width:48,textAlign:'end',paddingInlineEnd:14,color:'var(--code-dim)',opacity:.5,flex:'none',userSelect:'none'}}>{i+1}</span>
                  <span dir="ltr" style={{whiteSpace:'pre',color:'var(--code-text)',flex:1,paddingInlineEnd:16}} dangerouslySetInnerHTML={{__html:highlight(ln)||' '}}/>
                </div>
                {hasComment && (
                  <div style={{margin:'4px 16px 8px 48px',background:'var(--code-panel)',border:'1px solid var(--code-line)',borderRadius:10,padding:'10px 13px',display:'flex',gap:9}}>
                    <Avatar initials={(hasComment.authorName||'؟').charAt(0)} size={26} color="#6B53F2"/>
                    <div><div className="mono" style={{fontSize:10.5,color:'var(--code-dim)',marginBottom:3}}>{hasComment.authorName} · ملاحظة على السطر {hasComment.lineNumber}</div><div style={{fontSize:12.5,color:'var(--code-text)',lineHeight:1.6}}>{hasComment.text}</div></div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <style>{`.t-kw{color:var(--code-purple)}.t-str{color:var(--code-green)}.t-num{color:var(--code-orange)}.t-cm{color:var(--code-dim);font-style:italic}.t-fn{color:var(--code-blue)}.t-type{color:#7FE3C5}`}</style>
      </div>

      {/* feedback panel */}
      <div style={{width:320,flex:'none',borderInlineStart:'1px solid var(--line)',background:'var(--surface)',display:'flex',flexDirection:'column'}}>
        <div style={{padding:'18px 20px',borderBottom:'1px solid var(--line)'}}>
          <div style={{display:'flex',alignItems:'center',gap:11,marginBottom:14}}>
            <Avatar initials={(project.studentName||'؟').charAt(0)} size={40} color="#6B53F2"/>
            <div><div style={{fontWeight:700,fontSize:14.5}}>{project.studentName}</div><div style={{fontSize:12,color:'var(--muted)'}}>{project.title}</div></div>
          </div>
          <div style={{display:'flex',gap:8}}><DiffBadge diff={project.complexity}/></div>
        </div>
        <div style={{flex:1,overflowY:'auto',padding:'18px 20px'}}>
          <div className="eyebrow" style={{marginBottom:12}}>تقييم سريع</div>
          {[['البنية والتنظيم','ratingStructure'],['جودة الكود','ratingCodeQuality'],['الوظائف','ratingFunctionality']].map(([l,key])=>(
            <div key={key} style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:11}}>
              <span style={{fontSize:13}}>{l}</span>
              <div style={{display:'flex',gap:3,color:'var(--amber)'}}>{[1,2,3,4,5].map(j=>(
                <button key={j} onClick={()=>setRatings(r=>({...r,[key]:j}))} style={{cursor:'pointer'}}>
                  <Icon name="star" size={15} fill={j<=ratings[key]?'solid':'none'} style={j<=ratings[key]?{}:{color:'var(--line-strong)'}}/>
                </button>
              ))}</div>
            </div>
          ))}
          <div style={{height:1,background:'var(--line)',margin:'16px 0'}}/>
          <div className="eyebrow" style={{marginBottom:10}}>ملاحظة عامة</div>
          <textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="اكتب ملاحظة عامة للطالب…" style={{width:'100%',minHeight:90,border:'1px solid var(--line-strong)',borderRadius:12,padding:'11px 13px',fontSize:13.5,outline:'none',resize:'vertical',fontFamily:'var(--ui)'}}/>
          {submit.isError && <p style={{color:'var(--coral)',fontSize:12.5,marginTop:8}}>{submit.error?.detail || 'تعذّر إرسال المراجعة'}</p>}
          {submit.isSuccess && <p style={{color:'var(--accent-ink)',fontSize:12.5,marginTop:8}}>تم إرسال المراجعة ✓</p>}
        </div>
        <div style={{padding:'14px 20px',borderTop:'1px solid var(--line)',display:'flex',gap:10}}>
          <button className="btn btn-ghost btn-sm" style={{flex:1}} disabled={submit.isPending} onClick={()=>decide('changes_requested')}>طلب تعديل</button>
          <button className="btn btn-accent btn-sm" style={{flex:1}} disabled={submit.isPending} onClick={()=>decide('approved')}><Icon name="check" size={16}/> اعتماد</button>
        </div>
      </div>
    </>
  );
}
