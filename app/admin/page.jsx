'use client';
import { useEffect, useState } from 'react';
export default function Admin() {
  const [key, setKey] = useState('');
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState('');
  const [sub, setSub] = useState({ name: '', code: '', type: 'core', tracks: '', icon: 'book', color: '#2563eb' });
  const [les, setLes] = useState({ subjectId: '', title: '', content: '', order: 1, durationMinutes: 10 });
  const [q, setQ] = useState({ subjectId: '', lessonId: '', text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '', concept: '', difficulty: 'medium' });
  const api = async (p, m = 'GET', b) => {
    const r = await fetch('/api/admin/' + p + '?key=' + encodeURIComponent(key), { method: m, headers: b ? { 'Content-Type': 'application/json' } : {}, body: b ? JSON.stringify(b) : undefined });
    return r.json();
  };
  const load = async () => {
    if (!key) return;
    localStorage.setItem('admin_key', key);
    const d = await api('list');
    if (d.error) setMsg(d.error); else { setData(d); setMsg('تم التحميل'); }
  };
  useEffect(() => { const k = localStorage.getItem('admin_key'); if (k) setKey(k); }, []);
  const addS = async e => { e.preventDefault(); const d = await api('subject', 'POST', sub); setMsg(d.ok ? 'تمت إضافة المادة' : d.error); if (d.ok) load(); };
  const addL = async e => { e.preventDefault(); const d = await api('lesson', 'POST', les); setMsg(d.ok ? 'تمت إضافة الدرس' : d.error); if (d.ok) load(); };
  const addQ = async e => { e.preventDefault(); const d = await api('question', 'POST', { ...q, options: q.options.filter(x => x.trim()) }); setMsg(d.ok ? 'تمت إضافة السؤال' : d.error); if (d.ok) load(); };
  const subs = data?.subjects || [];
  const less = (data?.lessons || []).filter(l => !q.subjectId || String(l.subject) === q.subjectId);
  return (
    <div className="max-w-3xl mx-auto p-4 text-sm">
      <h1 className="text-xl font-bold mb-2">لوحة الأدمن</h1>
      <div className="flex gap-2 mb-4">
        <input className="border p-2 rounded flex-1" placeholder="ADMIN_KEY" value={key} onChange={e => setKey(e.target.value)} />
        <button className="bg-blue-600 text-white px-3 rounded" onClick={load}>تحميل</button>
      </div>
      {msg && <div className="bg-yellow-50 p-2 rounded mb-3">{msg}</div>}
      {data && <div className="mb-4 text-xs">مواد: {subs.length} | دروس: {(data.lessons || []).length} | أسئلة: {data.questions.length}</div>}
      <form onSubmit={addS} className="bg-white p-3 rounded-xl shadow-sm mb-4 space-y-2">
        <b>إضافة مادة</b>
        <input className="border p-2 w-full rounded" placeholder="اسم المادة" value={sub.name} onChange={e => setSub({ ...sub, name: e.target.value })} required />
        <div className="grid grid-cols-2 gap-2">
          <input className="border p-2 rounded" placeholder="code" value={sub.code} onChange={e => setSub({ ...sub, code: e.target.value })} />
          <select className="border p-2 rounded" value={sub.type} onChange={e => setSub({ ...sub, type: e.target.value })}>
            <option value="core">أساسية</option><option value="track">تخصصية</option><option value="general">عامة</option>
          </select>
        </div>
        <input className="border p-2 w-full rounded" placeholder="المسارات: medicine,engineering" value={sub.tracks} onChange={e => setSub({ ...sub, tracks: e.target.value })} />
        <button className="bg-blue-600 text-white px-3 py-1 rounded">إضافة المادة</button>
      </form>
      <form onSubmit={addL} className="bg-white p-3 rounded-xl shadow-sm mb-4 space-y-2">
        <b>إضافة درس</b>
        <select className="border p-2 w-full rounded" value={les.subjectId} onChange={e => setLes({ ...les, subjectId: e.target.value })} required>
          <option value="">اختر المادة</option>
          {subs.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <input className="border p-2 w-full rounded" placeholder="عنوان الدرس" value={les.title} onChange={e => setLes({ ...les, title: e.target.value })} required />
        <textarea className="border p-2 w-full rounded" rows={4} placeholder="محتوى الدرس" value={les.content} onChange={e => setLes({ ...les, content: e.target.value })} required />
        <button className="bg-blue-600 text-white px-3 py-1 rounded">إضافة الدرس</button>
      </form>
      <form onSubmit={addQ} className="bg-white p-3 rounded-xl shadow-sm mb-4 space-y-2">
        <b>إضافة سؤال</b>
        <select className="border p-2 w-full rounded" value={q.subjectId} onChange={e => setQ({ ...q, subjectId: e.target.value, lessonId: '' })} required>
          <option value="">اختر المادة</option>
          {subs.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <select className="border p-2 w-full rounded" value={q.lessonId} onChange={e => setQ({ ...q, lessonId: e.target.value })}>
          <option value="">(اختياري) الدرس</option>
          {less.map(l => <option key={l._id} value={l._id}>{l.title}</option>)}
        </select>
        <textarea className="border p-2 w-full rounded" rows={2} placeholder="نص السؤال" value={q.text} onChange={e => setQ({ ...q, text: e.target.value })} required />
        {q.options.map((o, i) => (
          <input key={i} className="border p-2 w-full rounded" placeholder={'الخيار ' + (i + 1)} value={o} onChange={e => { const oo = [...q.options]; oo[i] = e.target.value; setQ({ ...q, options: oo }); }} required={i < 2} />
        ))}
        <div className="grid grid-cols-2 gap-2">
          <select className="border p-2 rounded" value={q.correctIndex} onChange={e => setQ({ ...q, correctIndex: Number(e.target.value) })}>
            {q.options.map((_, i) => <option key={i} value={i}>الإجابة الصحيحة: {i + 1}</option>)}
          </select>
          <select className="border p-2 rounded" value={q.difficulty} onChange={e => setQ({ ...q, difficulty: e.target.value })}>
            <option value="easy">سهل</option><option value="medium">متوسط</option><option value="hard">صعب</option>
          </select>
        </div>
        <input className="border p-2 w-full rounded" placeholder="المفهوم" value={q.concept} onChange={e => setQ({ ...q, concept: e.target.value })} />
        <textarea className="border p-2 w-full rounded" rows={2} placeholder="الشرح" value={q.explanation} onChange={e => setQ({ ...q, explanation: e.target.value })} />
        <button className="bg-blue-600 text-white px-3 py-1 rounded">إضافة السؤال</button>
      </form>
    </div>
  );
}
