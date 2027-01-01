'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
export default function ExamPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [subs, setSubs] = useState([]);
  const [selected, setSelected] = useState('');
  const [count, setCount] = useState(5);
  const [diff, setDiff] = useState('medium');
  const [qs, setQs] = useState([]);
  const [ans, setAns] = useState({});
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState('select');
  const [err, setErr] = useState('');
  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(d => {
      if (!d.user) { router.push('/'); return; }
      setUser(d.user);
      fetch('/api/subjects').then(r => r.json()).then(setSubs);
    });
  }, []);
  const gen = async () => {
    if (!selected) { setErr('اختر مادة أولاً'); return; }
    setErr(''); setStage('gen');
    try {
      const r = await fetch('/api/ai/exam', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subjectId: selected, count, difficulty: diff }) });
      const d = await r.json();
      if (d.error) { setErr(d.error); setStage('select'); return; }
      setQs(d.questions); setAns({}); setStage('exam');
    } catch (e) { setErr('فشل: ' + e.message); setStage('select'); }
  };
  const submit = async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/quiz/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject: selected, answers: qs.map(q => ({ questionId: q._id, selected: ans[q._id] == null ? -1 : ans[q._id] })), durationSeconds: 120 }) });
      const d = await r.json();
      if (d.error) { setErr(d.error); setBusy(false); return; }
      setRes(d); setStage('res');
    } catch (e) { setErr('فشل: ' + e.message); }
    setBusy(false);
  };
  if (!user) return <div className="p-8 text-center">جارٍ التحميل...</div>;
  return (
    <div className="max-w-3xl mx-auto p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">🎯 امتحان AI</h1>
        <a href="/" className="text-blue-600 text-sm">← الرئيسية</a>
      </div>
      {err && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-3">{err}</div>}
      {stage === 'select' && (
        <div className="bg-white p-5 rounded-xl shadow-sm">
          <p className="text-sm text-gray-600 mb-3">يقرأ المساعد الذكي دروس المادة وينشئ أسئلة امتحانية جديدة.</p>
          <select value={selected} onChange={e => setSelected(e.target.value)} className="w-full border p-2 rounded-lg mb-3">
            <option value="">اختر مادة...</option>
            {subs.map(s => <option key={s._id} value={s._id}>{s.icon} {s.name}</option>)}
          </select>
          <select value={count} onChange={e => setCount(Number(e.target.value))} className="w-full border p-2 rounded-lg mb-3">
            {[3, 5, 7, 10].map(n => <option key={n} value={n}>{n} أسئلة</option>)}
          </select>
          <select value={diff} onChange={e => setDiff(e.target.value)} className="w-full border p-2 rounded-lg mb-4">
            <option value="easy">سهل</option><option value="medium">متوسط</option><option value="hard">صعب</option>
          </select>
          <button onClick={gen} className="w-full bg-purple-600 text-white py-2 rounded-lg">✨ إنشاء الامتحان</button>
        </div>
      )}
      {stage === 'gen' && (
        <div className="bg-white p-8 rounded-xl shadow-sm text-center">
          <div className="text-4xl mb-2">🤖</div>
          <p className="font-bold">المساعد الذكي يقرأ الدروس وينشئ الأسئلة...</p>
          <p className="text-sm text-gray-500">قد يستغرق 15-30 ثانية</p>
        </div>
      )}
      {stage === 'exam' && (
        <div>
          {qs.map((q, i) => (
            <div key={q._id} className="bg-white p-4 rounded-xl shadow-sm mb-3">
              <p className="font-bold mb-2">{i + 1}. {q.text}</p>
              {q.options.map((o, idx) => (
                <label key={idx} className="flex items-center gap-2 p-2 rounded hover:bg-gray-50 cursor-pointer">
                  <input type="radio" name={q._id} checked={ans[q._id] === idx} onChange={() => { const na = Object.assign({}, ans); na[q._id] = idx; setAns(na); }} />
                  <span>{o}</span>
                </label>
              ))}
            </div>
          ))}
          <button onClick={submit} disabled={busy || Object.keys(ans).length < qs.length} className="w-full bg-blue-600 text-white py-2 rounded-lg disabled:opacity-50">
            {busy ? '...' : 'إرسال (' + Object.keys(ans).length + '/' + qs.length + ')'}
          </button>
        </div>
      )}
      {stage === 'res' && res && (
        <div>
          <div className="bg-white p-5 rounded-xl shadow-sm text-center mb-4">
            <p className="text-4xl font-bold text-purple-600">{res.score}%</p>
            <p className="text-gray-600">{res.correctCount} من {res.total}</p>
          </div>
          {res.detailed.map((d, i) => (
            <div key={i} className={'bg-white p-4 rounded-xl shadow-sm mb-3 border-r-4 ' + (d.correct ? 'border-green-500' : 'border-red-500')}>
              <p className="font-bold mb-2">{i + 1}. {d.text}</p>
              {d.options.map((o, idx) => (
                <p key={idx} className={'text-sm ' + (idx === d.correctIndex ? 'text-green-700 font-bold' : (idx === d.selected && !d.correct ? 'text-red-600' : 'text-gray-600'))}>
                  {idx === d.correctIndex ? '✅' : (idx === d.selected ? '❌' : '○')} {o}
                </p>
              ))}
              {d.explanation && <p className="text-xs text-gray-600 mt-2">💡 {d.explanation}</p>}
            </div>
          ))}
          <div className="flex gap-2">
            <button onClick={() => { setStage('select'); setQs([]); setAns({}); setRes(null); }} className="flex-1 bg-purple-600 text-white py-2 rounded-lg">امتحان جديد</button>
            <a href="/" className="flex-1 bg-gray-200 text-center py-2 rounded-lg">الرئيسية</a>
          </div>
        </div>
      )}
    </div>
  );
}
