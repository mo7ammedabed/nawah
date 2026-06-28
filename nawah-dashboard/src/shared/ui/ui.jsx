/* ===== Shared UI components ===== */
import { Icon } from './Icon.jsx';
import { LANG } from '@/shared/config/lang.js';

export function LangBadge({lang, withName=true, size='sm'}){
  const l = LANG[lang] || {name:lang, color:'#76727F'};
  return (
    <span className="tag-mono" style={{background:l.color+'1A', color:l.color, display:'inline-flex', alignItems:'center', gap:6}}>
      <span className="lang-dot" style={{background:l.color}}/>{withName && l.name}
    </span>
  );
}

// Accepts the API enum (easy|medium|hard) or Arabic; renders the Arabic label.
export function DiffBadge({diff}){
  const norm = {easy:'سهل', medium:'متوسط', hard:'صعب'}[diff] || diff;
  const map = {'سهل':['#12B886','#E2F6EE'], 'متوسط':['#F5B53D','#FDF3DD'], 'صعب':['#FF6A45','#FFEBE3']};
  const [c,bg] = map[norm] || map['سهل'];
  return <span className="tag-mono" style={{background:bg, color:c}}>{norm}</span>;
}

export function Avatar({initials, size=40, color='var(--ink)', img}){
  return (
    <div className="avatar" style={{width:size, height:size, background:color, fontSize:size*0.38, borderRadius:size*0.3}}>
      {img ? <img src={img} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : initials}
    </div>
  );
}

export function ProgressRing({value, size=56, stroke=5, color='var(--accent)', track='var(--paper-2)', children}){
  const r = (size-stroke)/2, c = 2*Math.PI*r, off = c*(1-value/100);
  return (
    <div style={{position:'relative', width:size, height:size, flex:'none'}}>
      <svg width={size} height={size} style={{transform:'rotate(-90deg)'}}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={track} strokeWidth={stroke}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round"
          style={{transition:'stroke-dashoffset .8s cubic-bezier(.2,.7,.2,1)'}}/>
      </svg>
      <div style={{position:'absolute', inset:0, display:'grid', placeItems:'center'}}>{children}</div>
    </div>
  );
}

export function SectionHead({title, sub, action, onAction, mono}){
  return (
    <div style={{display:'flex', alignItems:'flex-end', justifyContent:'space-between', marginBottom:16, gap:16}}>
      <div>
        {mono && <div className="eyebrow" style={{marginBottom:6}}>{mono}</div>}
        <h2 style={{margin:0, fontSize:20, fontWeight:700, letterSpacing:'-.01em'}}>{title}</h2>
        {sub && <p style={{margin:'5px 0 0', color:'var(--muted)', fontSize:13.5}}>{sub}</p>}
      </div>
      {action && <button className="btn btn-ghost btn-sm" onClick={onAction}>{action}<Icon name="arrowL" size={16}/></button>}
    </div>
  );
}

export function Stat({icon, label, value, sub, color='var(--accent)', tint}){
  return (
    <div className="card" style={{padding:'18px 20px', display:'flex', flexDirection:'column', gap:12}}>
      <div style={{display:'flex', alignItems:'center', justifyContent:'space-between'}}>
        <span style={{fontSize:12.5, color:'var(--muted)', fontWeight:500}}>{label}</span>
        <span style={{width:34, height:34, borderRadius:10, display:'grid', placeItems:'center', background:tint||(color+'18'), color}}>
          <Icon name={icon} size={18}/>
        </span>
      </div>
      <div style={{display:'flex', alignItems:'baseline', gap:8}}>
        <span style={{fontSize:28, fontWeight:700, letterSpacing:'-.02em', fontFamily:'var(--mono)'}}>{value}</span>
        {sub && <span style={{fontSize:12, color:'var(--muted)'}}>{sub}</span>}
      </div>
    </div>
  );
}

export function Pill({active, children, onClick}){
  return (
    <button onClick={onClick} className="chip" style={active?{background:'var(--ink)', color:'#fff', borderColor:'var(--ink)'}:{}}>
      {children}
    </button>
  );
}

// mini bar chart
export function ActivityBars({data}){
  const max = Math.max(...data.map(d=>d.v));
  return (
    <div style={{display:'flex', alignItems:'flex-end', gap:10, height:90}}>
      {data.map((d,i)=>(
        <div key={i} style={{flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:8}}>
          <div style={{width:'100%', maxWidth:34, height:`${(d.v/max)*70}px`, borderRadius:7,
            background: d.v===max?'var(--accent)':'var(--paper-2)', transition:'.5s', minHeight:6}}/>
          <span style={{fontSize:10.5, color:'var(--muted)'}}>{d.day.slice(0,3)}</span>
        </div>
      ))}
    </div>
  );
}

export function Toast({show, children}){
  return (
    <div style={{position:'fixed', bottom:24, insetInlineStart:'50%', transform:`translateX(50%) translateY(${show?0:80}px)`,
      opacity:show?1:0, transition:'.35s cubic-bezier(.2,.7,.2,1)', zIndex:200, pointerEvents:'none'}}>
      <div style={{background:'var(--ink)', color:'#fff', padding:'12px 20px', borderRadius:14, boxShadow:'var(--sh-pop)',
        display:'flex', alignItems:'center', gap:10, fontSize:14, fontWeight:500}}>
        <span style={{color:'var(--code-green)'}}><Icon name="checkCircle" size={20}/></span>{children}
      </div>
    </div>
  );
}
