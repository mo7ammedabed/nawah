/* ===== Lesson + Live Code Editor — API-backed (sandbox WS + AI tutor SSE) ===== */
import React from 'react';
import { useParams } from 'react-router-dom';
import { Icon } from '@/shared/ui/Icon.jsx';
import { highlight } from '@/shared/lib/highlight.js';
import { PageLoading, PageError, PageNotice } from '@/shared/ui/States.jsx';
import { useLesson, useChallenge, useRunCode, useSubmitLesson, useSubmitChallenge, useSubmissionStream, useAiTutor } from '@/shared/api';

export function PageLesson({ go }) {
  const { lessonId, challengeId } = useParams();

  if (!lessonId && !challengeId) {
    return <PageNotice icon="code" title="افتح درساً أو تحدياً" sub="اختر درساً من صفحة المسار أو تحدياً من صفحة التحديات لفتح المحرّر."
      action="تصفّح المسارات" onAction={() => go('paths')} />;
  }
  if (challengeId) return <ChallengeEditor go={go} challengeId={challengeId} />;
  return <LessonEditor go={go} lessonId={lessonId} />;
}

function LessonEditor({ go, lessonId }) {
  const q = useLesson(lessonId);
  if (q.isPending) return <PageLoading label="جارٍ تحميل الدرس…" />;
  if (q.isError) return <PageError error={q.error} onRetry={q.refetch} />;
  if (q.data.type === 'video') return <VideoLesson go={go} lesson={q.data} />;
  return <Editor go={go} lesson={q.data} mode="lesson" />;
}

/* ── Video lesson (type: "video") ── */
function VideoLesson({ go, lesson }) {
  const ctx = lesson.pathContext;
  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 68px)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 28px', borderBottom: '1px solid var(--line)', background: 'var(--surface)' }}>
        <button className="icon-btn" onClick={() => go('paths')}><Icon name="arrowR" size={20} /></button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
            {ctx ? `${ctx.pathTitle} · ${ctx.moduleTitle} · درس ${ctx.index} من ${ctx.total}` : 'درس فيديو'}
          </div>
          <h2 style={{ margin: '2px 0 0', fontSize: 17, fontWeight: 700 }}>{lesson.title}</h2>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => go('paths')}>التالي <Icon name="arrowL" size={15} /></button>
      </div>

      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <div style={{ width: '38%', maxWidth: 520, flex: 'none', borderInlineEnd: '1px solid var(--line)', overflowY: 'auto', padding: '24px 26px', background: 'var(--surface)' }}>
          <LessonContent lesson={lesson} />
        </div>
        <div style={{ flex: 1, background: '#0b0b0f', display: 'grid', placeItems: 'center', padding: 24, minWidth: 0 }}>
          <VideoPlayer url={lesson.videoUrl} provider={lesson.videoProvider} />
        </div>
      </div>
    </div>
  );
}

function youtubeId(url) {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
  return m ? m[1] : url.split('/').pop();
}
function VideoPlayer({ url, provider }) {
  if (!url) return <div style={{ color: '#888', fontSize: 14 }}>لا يوجد فيديو لهذا الدرس.</div>;
  const frame = { width: '100%', maxWidth: 920, aspectRatio: '16 / 9', borderRadius: 12, overflow: 'hidden', background: '#000', boxShadow: '0 8px 40px rgba(0,0,0,.4)' };
  if (provider === 'youtube') {
    return <div style={frame}><iframe title="video" src={`https://www.youtube.com/embed/${youtubeId(url)}`} style={{ width: '100%', height: '100%', border: 0 }} allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div>;
  }
  if (provider === 'vimeo') {
    return <div style={frame}><iframe title="video" src={`https://player.vimeo.com/video/${url.split('/').pop()}`} style={{ width: '100%', height: '100%', border: 0 }} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /></div>;
  }
  // file / hls → native <video> (browsers with native HLS play .m3u8 directly)
  return <video src={url} controls style={{ ...frame, display: 'block' }} />;
}

function ChallengeEditor({ go, challengeId }) {
  const q = useChallenge(challengeId);
  if (q.isPending) return <PageLoading label="جارٍ تحميل التحدي…" />;
  if (q.isError) return <PageError error={q.error} onRetry={q.refetch} />;
  const c = q.data;
  // Adapt a Challenge into the editor's lesson shape.
  // TODO(api): GET /challenges/{id} should also return starterCode + tests for the editor.
  const lesson = {
    id: c.id, title: c.title, type: 'code', instructionsMd: c.description, hintMd: null,
    starterCode: c.starterCode ?? '', languageCode: c.languageCode, tests: c.tests ?? [], pathContext: null,
  };
  return <Editor go={go} lesson={lesson} mode="challenge" />;
}

function Editor({ go, lesson, mode }) {
  const [code, setCode] = React.useState(lesson.starterCode ?? '');
  const [tab, setTab] = React.useState('lesson');
  const [submissionId, setSubmissionId] = React.useState(null);
  const [finalResult, setFinalResult] = React.useState(null); // lesson submit result
  const taRef = React.useRef(), preRef = React.useRef();

  const run = useRunCode(lesson.id);
  const submitLesson = useSubmitLesson(lesson.id);
  const submitChallenge = useSubmitChallenge(lesson.id);
  const stream = useSubmissionStream(submissionId);

  const sync = () => { if (preRef.current && taRef.current) { preRef.current.scrollTop = taRef.current.scrollTop; preRef.current.scrollLeft = taRef.current.scrollLeft; } };
  const body = { sourceCode: code, languageCode: lesson.languageCode };

  const onRun = () => {
    setFinalResult(null);
    setTab('tests');
    if (mode === 'challenge') {
      submitChallenge.mutate(body, { onSuccess: (r) => setSubmissionId(r.submission.id) });
    } else {
      run.mutate(body, { onSuccess: (r) => setSubmissionId(r.submissionId) });
    }
  };
  const onSubmit = () => {
    if (mode === 'challenge') { onRun(); return; }
    submitLesson.mutate(body, { onSuccess: (r) => setFinalResult(r) });
  };

  const busy = run.isPending || submitChallenge.isPending || stream.isRunning;
  const lines = code.split('\n');

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 68px)' }}>
      {/* lesson topbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 28px', borderBottom: '1px solid var(--line)', background: 'var(--surface)' }}>
        <button className="icon-btn" onClick={() => go('paths')}><Icon name="arrowR" size={20} /></button>
        <div style={{ flex: 1, minWidth: 0 }}>
          {lesson.pathContext
            ? <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{lesson.pathContext.pathTitle} · {lesson.pathContext.moduleTitle} · درس {lesson.pathContext.index} من {lesson.pathContext.total}</div>
            : <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{mode === 'challenge' ? 'تحدٍّ برمجي' : 'درس'}</div>}
          <h2 style={{ margin: '2px 0 0', fontSize: 17, fontWeight: 700 }}>{lesson.title}</h2>
        </div>
        <button className="btn btn-primary btn-sm" onClick={onSubmit} disabled={submitLesson.isPending}>التالي <Icon name="arrowL" size={15} /></button>
      </div>

      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        {/* LEFT: instructions / tests / ai */}
        <div style={{ width: '42%', maxWidth: 560, flex: 'none', borderInlineEnd: '1px solid var(--line)', display: 'flex', flexDirection: 'column', background: 'var(--surface)' }}>
          <div style={{ display: 'flex', gap: 4, padding: '10px 16px 0', borderBottom: '1px solid var(--line)' }}>
            {[['lesson', 'الشرح', 'book'], ['tests', 'الاختبارات', 'checkCircle'], ['ai', 'مساعد AI', 'sparkle']].map(([k, l, ic]) => (
              <button key={k} onClick={() => setTab(k)} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 14px', fontSize: 13.5, fontWeight: 600,
                color: tab === k ? 'var(--ink)' : 'var(--muted)', borderBottom: tab === k ? '2px solid var(--ink)' : '2px solid transparent', marginBottom: -1, background: 'none', cursor: 'pointer' }}>
                <Icon name={ic} size={16} /> {l}
              </button>
            ))}
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '24px 26px' }}>
            {tab === 'lesson' && <LessonContent lesson={lesson} />}
            {tab === 'tests' && <TestsPanel lesson={lesson} stream={stream} finalResult={finalResult} onRun={onRun} />}
            {tab === 'ai' && <AITutor lessonId={lesson.id} code={code} />}
          </div>
        </div>

        {/* RIGHT: editor */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: 'var(--code-bg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', height: 46, borderBottom: '1px solid var(--code-line)' }}>
            <div style={{ display: 'flex', gap: 7 }}>
              <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#FF5F57' }} />
              <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#FEBC2E' }} />
              <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#28C840' }} />
            </div>
            <span className="mono" style={{ fontSize: 12.5, color: 'var(--code-dim)' }}>solution.{lesson.languageCode === 'python' ? 'py' : lesson.languageCode === 'flutter' || lesson.languageCode === 'dart' ? 'dart' : 'js'}</span>
            <div style={{ flex: 1 }} />
            <button onClick={() => setCode(lesson.starterCode ?? '')} className="mono" style={{ fontSize: 11.5, color: 'var(--code-dim)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Icon name="refresh" size={14} /> إعادة تعيين
            </button>
          </div>
          {/* code area */}
          <div style={{ flex: 1, position: 'relative', overflow: 'hidden', minHeight: 0 }}>
            <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
              <div className="mono" style={{ padding: '16px 8px 16px 0', textAlign: 'end', color: 'var(--code-dim)', fontSize: 13.5, lineHeight: '22px', userSelect: 'none', width: 46, flex: 'none', opacity: .5 }}>
                {lines.map((_, i) => <div key={i}>{i + 1}</div>)}
              </div>
              <div style={{ position: 'relative', flex: 1 }}>
                <pre ref={preRef} className="mono" aria-hidden="true" style={{ position: 'absolute', inset: 0, margin: 0, padding: '16px 16px', fontSize: 13.5, lineHeight: '22px', whiteSpace: 'pre', overflow: 'auto', pointerEvents: 'none', color: 'var(--code-text)' }}
                  dangerouslySetInnerHTML={{ __html: highlight(code) + '\n' }} />
                <textarea ref={taRef} value={code} onChange={(e) => setCode(e.target.value)} onScroll={sync} spellCheck="false"
                  dir="ltr" className="mono"
                  style={{ position: 'absolute', inset: 0, margin: 0, padding: '16px 16px', fontSize: 13.5, lineHeight: '22px', whiteSpace: 'pre', overflow: 'auto',
                    background: 'transparent', color: 'transparent', caretColor: '#fff', border: 'none', outline: 'none', resize: 'none', tabSize: 2 }} />
              </div>
            </div>
          </div>
          {/* console */}
          <div style={{ borderTop: '1px solid var(--code-line)', background: 'var(--code-panel)', maxHeight: (submissionId || finalResult) ? 200 : 46, transition: '.25s', overflowY: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', height: 46, position: 'sticky', top: 0, background: 'var(--code-panel)' }}>
              <span className="mono" style={{ fontSize: 12, color: 'var(--code-dim)', display: 'flex', alignItems: 'center', gap: 7 }}><Icon name="terminal" size={15} /> الطرفية</span>
              <div style={{ flex: 1 }} />
              <button className="btn btn-sm" style={{ background: '#2A2840', color: 'var(--code-text)' }} onClick={() => setTab('ai')}><Icon name="sparkle" size={15} /> اسأل AI</button>
              <button className="btn btn-accent btn-sm" onClick={onRun} disabled={busy}><Icon name="play" size={15} /> {busy ? 'جارٍ…' : 'تشغيل الكود'}</button>
            </div>
            <Console stream={stream} finalResult={finalResult} mode={mode} runError={run.error || submitChallenge.error} />
          </div>
        </div>
      </div>
      <style>{`.t-kw{color:var(--code-purple)}.t-str{color:var(--code-green)}.t-num{color:var(--code-orange)}.t-cm{color:var(--code-dim);font-style:italic}.t-fn{color:var(--code-blue)}.t-type{color:#7FE3C5}`}</style>
    </div>
  );
}

function Console({ stream, finalResult, mode, runError }) {
  if (runError) return <div className="mono" style={{ padding: '0 16px 16px', color: '#FF8FB6', fontSize: 12.5 }}>✗ {runError.detail || 'تعذّر التشغيل'}</div>;
  if (finalResult) {
    return (
      <div style={{ padding: '0 16px 14px' }}>
        <div className="mono" style={{ fontSize: 12, color: finalResult.lessonCompleted ? 'var(--code-green)' : '#FFB37A' }}>
          {finalResult.lessonCompleted ? `✓ اكتمل الدرس! +${finalResult.xpAwarded} XP` : '✗ بعض الاختبارات فشلت'}
        </div>
      </div>
    );
  }
  if (stream.status === 'idle') return null;
  if (stream.isRunning && stream.results.length === 0) {
    return <div className="mono" style={{ padding: '0 16px 16px', color: 'var(--code-dim)', fontSize: 12.5 }}>⟳ جارٍ التشغيل في بيئة معزولة (sandbox)…</div>;
  }
  return (
    <div style={{ padding: '0 16px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
      {stream.results.map((r, i) => (
        <div key={i} className="mono" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 8, color: r.ok ? 'var(--code-green)' : '#FF8FB6' }}>
          <Icon name={r.ok ? 'check' : 'plus'} size={14} style={r.ok ? {} : { transform: 'rotate(45deg)' }} /> {r.name}
        </div>
      ))}
      {stream.completed && (
        <div className="mono" style={{ fontSize: 12, marginTop: 4, color: stream.completed.passed ? 'var(--code-green)' : '#FFB37A' }}>
          {stream.completed.passed ? `✓ نجحت كل الاختبارات!${stream.completed.xpAwarded ? ` +${stream.completed.xpAwarded} XP` : ''}` : '✗ بعض الاختبارات فشلت — جرّب مساعد AI'}
        </div>
      )}
    </div>
  );
}

const ic = { fontFamily: 'var(--mono)', background: 'var(--code-bg)', color: 'var(--code-green)', padding: '1px 6px', borderRadius: 5, fontSize: 12.5, direction: 'ltr', display: 'inline-block' };

function LessonContent({ lesson }) {
  return (
    <div style={{ lineHeight: 1.8 }}>
      <span className="chip accent" style={{ marginBottom: 14 }}><Icon name="target" size={14} /> الهدف</span>
      <h3 style={{ margin: '4px 0 12px', fontSize: 18 }}>{lesson.title}</h3>
      {lesson.instructionsMd
        ? <p style={{ color: 'var(--ink-2)', fontSize: 14, whiteSpace: 'pre-wrap' }}>{lesson.instructionsMd}</p>
        : <p style={{ color: 'var(--muted)', fontSize: 14 }}>لا يوجد شرح لهذا الدرس.</p>}
      {lesson.hintMd && (
        <>
          <div className="eyebrow" style={{ margin: '18px 0 8px' }}>تلميح</div>
          <p style={{ color: 'var(--muted)', fontSize: 13.5, whiteSpace: 'pre-wrap' }}>{lesson.hintMd}</p>
        </>
      )}
      {lesson.tests?.length > 0 && (
        <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 16 }}>
          سيُختبر حلّك على <b style={{ color: 'var(--ink)' }}>{lesson.tests.length}</b> حالات. اضغط «تشغيل الكود» للتحقق. <code style={ic}>count = count + 1</code>
        </p>
      )}
    </div>
  );
}

function TestsPanel({ lesson, stream, finalResult, onRun }) {
  const hasRun = stream.status !== 'idle' || finalResult;
  if (!hasRun) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 20px' }}>
        <div style={{ width: 64, height: 64, margin: '0 auto 16px', borderRadius: 18, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', color: 'var(--muted)' }}>
          <Icon name="checkCircle" size={30} />
        </div>
        <h4 style={{ margin: '0 0 6px' }}>{lesson.tests?.length || 0} اختبارات بانتظارك</h4>
        <p style={{ color: 'var(--muted)', fontSize: 13.5, margin: '0 0 18px' }}>شغّل الكود لرؤية أيّ الحالات نجحت.</p>
        <button className="btn btn-accent" onClick={onRun} style={{ margin: '0 auto' }}><Icon name="play" size={16} /> تشغيل الاختبارات</button>
      </div>
    );
  }
  const pass = stream.completed?.passed ?? finalResult?.lessonCompleted;
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderRadius: 12, marginBottom: 16, background: pass ? 'var(--accent-soft)' : '#FFEBE3' }}>
        <span style={{ color: pass ? 'var(--accent)' : 'var(--coral)' }}><Icon name={pass ? 'checkCircle' : 'bell'} size={22} /></span>
        <span style={{ fontWeight: 700, fontSize: 14.5 }}>{pass ? 'أحسنت! اجتزت التمرين' : stream.isRunning ? 'جارٍ التشغيل…' : 'لم تكتمل بعد'}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {stream.results.map((r, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', border: '1px solid var(--line)', borderRadius: 10 }}>
            <span style={{ width: 24, height: 24, borderRadius: 7, display: 'grid', placeItems: 'center', background: r.ok ? 'var(--accent-soft)' : '#FFEBE3', color: r.ok ? 'var(--accent)' : 'var(--coral)' }}>
              <Icon name={r.ok ? 'check' : 'plus'} size={15} style={r.ok ? {} : { transform: 'rotate(45deg)' }} />
            </span>
            <span style={{ fontSize: 13.5, flex: 1 }} className="mono" dir="ltr">{r.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AITutor({ lessonId, code }) {
  const tutor = useAiTutor();
  const [input, setInput] = React.useState('');

  const ask = (message, hintStep) => tutor.start({ lessonId, sourceCode: code, message, hintStep });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 14, borderBottom: '1px solid var(--line)' }}>
        <span style={{ width: 38, height: 38, borderRadius: 11, background: 'linear-gradient(135deg,#6B53F2,#12B886)', display: 'grid', placeItems: 'center', color: '#fff' }}><Icon name="sparkle" size={20} /></span>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14.5 }}>مُرشد نواة الذكي</div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>يرشدك بالتلميحات — لا يعطيك الحل جاهزاً</div>
        </div>
      </div>

      {tutor.error && <div style={{ background: '#FFEBE3', color: 'var(--coral)', borderRadius: 10, padding: '10px 12px', fontSize: 12.5 }}>{tutor.error.detail || (tutor.error.code === 'plan_feature_locked' ? 'مساعد AI متاح في الباقة الاحترافية' : 'تعذّر الاتصال بالمساعد')}</div>}

      {(tutor.text || tutor.isStreaming) && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <span style={{ width: 28, height: 28, flex: 'none', borderRadius: 9, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', color: 'var(--violet)' }}><Icon name="sparkle" size={15} /></span>
          <div style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: '4px 14px 14px 14px', padding: '11px 14px', fontSize: 13.5, lineHeight: 1.7, color: 'var(--ink-2)' }}>
            {tutor.text}{tutor.isStreaming && <span style={{ opacity: .5 }}>▌</span>}
          </div>
        </div>
      )}

      {!tutor.text && !tutor.isStreaming && (
        <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => ask(undefined, 1)}><Icon name="sparkle" size={15} /> اطلب تلميحاً</button>
      )}

      <div style={{ marginTop: 'auto', paddingTop: 14 }}>
        <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) { ask(input.trim()); setInput(''); } }}
          style={{ display: 'flex', gap: 8, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, padding: '8px 8px 8px 14px', alignItems: 'center' }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="اسأل المُرشد عن أي شيء…" style={{ flex: 1, border: 'none', outline: 'none', fontSize: 13.5, background: 'none' }} />
          <button type="submit" className="icon-btn" style={{ width: 34, height: 34, background: 'var(--ink)', color: '#fff' }} disabled={tutor.isStreaming}><Icon name="send" size={16} /></button>
        </form>
      </div>
    </div>
  );
}
