cat > app/page.jsx << 'P1'
'use client';
import { useState, useEffect } from 'react';
const api = async (u, m='GET', b) => (await fetch('/api/'+u,{method:m,headers:b?{'Content-Type':'application/json'}:{},body:b?JSON.stringify(b):undefined})).json();
export default function App(){
const [user,setUser]=useState(null),[ready,setReady]=useState(false),[v,setV]=useState('login');
const [dash,setDash]=useState(null),[subs,setSubs]=useState([]),[less,setLess]=useState([]),[act,setAct]=useState(null);
const [sum,setSum]=useState(''),[q,setQ]=useState(''),[ans,setAns]=useState('');
const [quiz,setQuiz]=useState([]),[pick,setPick]=useState({}),[res,setRes]=useState(null),[mis,setMis]=useState([]),[busy,setBusy]=useState(false);
const openDash=async()=>{setV('dashboard');setDash(await api('progress/dashboard'));};
useEffect(()=>{api('auth/me').then(async d=>{if(d.user){setUser(d.user);await openDash();}setReady(true);});},[]);
if(!ready)return <div className="p-6 text-center">جارٍ التحميل...</div>;
if(!user)return <div className="p-4"><Auth onDone={async u=>{setUser(u);await openDash();}}/></div>;
const nav=async x=>{setV(x);if(x==='subjects')setSubs(await api('subjects'));if(x==='mistakes')setMis(await api('progress/mistakes'));if(x==='dashboard')await openDash();};
return <div>
<nav className="bg-white border-b px-3 py-2 flex gap-3 text-sm items-center">
<b className="text-blue-700">📚 البكالوريا</b>
<button onClick={()=>nav('dashboard')}>الرئيسية</button>
<button onClick={()=>nav('subjects')}>المواد</button>
<button onClick={()=>nav('mistakes')}>الأخطاء</button><a href='/exam' className='bg-purple-600 text-white px-2 py-1 rounded text-xs'>امتحان AI</a><a href='/admin' className='bg-gray-800 text-white px-2 py-1 rounded text-xs'>أدمن</a>
<div className="flex-1"/>
<span>{user.name}</span>
<button className="text-red-600" onClick={async()=>{await api('auth/logout','POST');setUser(null);setV('login');}}>خروج</button>
</nav>
<main className="max-w-3xl mx-auto p-3">
{v==='dashboard' && (!dash?<p>جارٍ التحميل...</p>:<div>
<h1 className="font-bold text-lg mb-3">لوحة التحكم</h1>
<div className="grid grid-cols-2 gap-2 mb-3">
{[['محاولات',dash.stats.totalAttempts],['متوسط',dash.stats.avgScore+'%'],['أخطاء',dash.stats.mistakesCount],['مراجعة',dash.stats.dueForReview]].map(([k,x])=><div key={k} className="bg-white p-3 rounded-lg shadow-sm"><div className="text-xs text-gray-500">{k}</div><b className="text-xl">{x}</b></div>)}
</div>
<div className="bg-white p-3 rounded-lg shadow-sm"><b>آخر المحاولات</b>
{dash.recentAttempts.map(a=><div key={a._id} className="flex justify-between border-b py-1 text-sm"><span>{a.subject?.name||'—'}</span><span>{a.score}%</span></div>)}
</div>
</div>)}
{v==='subjects' && <div>
<h1 className="font-bold text-lg mb-3">المواد</h1>
<div className="grid sm:grid-cols-2 gap-2">
{subs.map(s=><div key={s._id} className="bg-white p-3 rounded-lg shadow-sm border-r-4" style={{borderColor:s.color}}>
<div>{s.icon} <b>{s.name}</b></div>
<div className="flex gap-2 mt-2 text-sm">
<button className="bg-gray-100 px-2 py-1 rounded" onClick={async()=>{setAct(null);setV('lessons');setLess(await api('subjects/'+s._id+'/lessons'));}}>الدروس</button>
<button className="bg-blue-600 text-white px-2 py-1 rounded" onClick={async()=>{setPick({});setRes(null);setV('quiz');setQuiz(await api('subjects/'+s._id+'/questions?limit=10'));}}>اختبار</button>
</div>
</div>)}
</div>
</div>}
P1
cat >> app/page.jsx << 'P2'
{v==='lessons' && <div className="grid sm:grid-cols-3 gap-3">
<aside className="bg-white p-3 rounded-lg shadow-sm h-fit">
{less.map(l=><button key={l._id} className="block w-full text-right p-2 text-sm rounded hover:bg-blue-50" onClick={async()=>{setSum('');setAns('');setAct(await api('lessons/'+l._id));}}>{l.order}. {l.title}</button>)}
</aside>
<section className="sm:col-span-2 bg-white p-3 rounded-lg shadow-sm">
{!act?<p className="text-gray-500">اختر درسًا</p>:<div>
<h2 className="font-bold text-lg mb-2">{act.title}</h2>
<div className="whitespace-pre-wrap leading-7 mb-3">{act.content}</div>
<button className="bg-blue-600 text-white px-3 py-1 rounded text-sm mb-2" disabled={busy} onClick={async()=>{setBusy(true);const d=await api('ai/summarize/'+act._id,'POST');setSum(d.summary||d.error);setBusy(false);}}>✨ تلخيص AI</button>
{sum && <div className="bg-blue-50 p-2 rounded text-sm whitespace-pre-wrap mb-3">{sum}</div>}
<textarea className="w-full border p-2 rounded text-sm mb-2" rows={2} value={q} onChange={e=>setQ(e.target.value)} placeholder="اسأل المعلم..."/>
<button className="bg-green-600 text-white px-3 py-1 rounded text-sm" disabled={busy} onClick={async()=>{setBusy(true);const d=await api('ai/explain','POST',{question:q,lessonId:act._id});setAns(d.answer||d.error);setBusy(false);}}>{busy?'...':'اسأل'}</button>
{ans && <div className="bg-green-50 p-2 rounded text-sm whitespace-pre-wrap mt-2">{ans}</div>}
</div>}
</section>
</div>}
P2
cat >> app/page.jsx << 'P3'
{v==='quiz' && <div>
<h1 className="font-bold text-lg mb-2">اختبار ({quiz.length})</h1>
{res ? <div>
<div className="bg-white p-4 rounded-lg text-center mb-3"><b className="text-3xl text-blue-600">{res.score}%</b><div>{res.correctCount}/{res.total}</div></div>
{res.detailed.map((d,i)=><div key={i} className="bg-white p-3 rounded-lg mb-2 text-sm">
<b>{i+1}. {d.text}</b>
{d.options.map((o,j)=><div key={j} className={j===d.correctIndex?'text-green-700 font-bold':''}>{j===d.correctIndex?'✅':'○'} {o}</div>)}
<div className="text-xs text-gray-600 mt-1">💡 {d.explanation}</div>
</div>)}
<button className="bg-blue-600 text-white px-3 py-1 rounded" onClick={openDash}>رجوع</button>
</div> : <div>
{quiz.map((x,i)=><div key={x._id} className="bg-white p-3 rounded-lg mb-2 text-sm">
<b>{i+1}. {x.text}</b>
{x.options.map((o,j)=><label key={j} className="flex gap-2 items-center p-1"><input type="radio" name={x._id} checked={pick[x._id]===j} onChange={()=>setPick({...pick,[x._id]:j})}/> {o}</label>)}
</div>)}
{quiz.length>0 && <button className="w-full bg-blue-600 text-white py-2 rounded disabled:opacity-50" disabled={Object.keys(pick).length<quiz.length} onClick={async()=>{setBusy(true);const d=await api('quiz/submit','POST',{subject:quiz[0].subject,answers:quiz.map(x=>({questionId:x._id,selected:pick[x._id]})),durationSeconds:60});setRes(d);setBusy(false);}}>{busy?'...':'إرسال'}</button>}
</div>}
</div>}
P3
cat >> app/page.jsx << 'P4'
{v==='mistakes' && <div>
<h1 className="font-bold text-lg mb-2">دفتر الأخطاء</h1>
{mis.length===0 && <p className="text-gray-500">لا أخطاء مسجلة</p>}
{mis.map(m=><div key={m._id} className="bg-white p-3 rounded-lg mb-2 text-sm">
<b>{m.question?.text}</b>
<div className="text-xs text-gray-500">{m.concept} • أخطأت {m.timesWrong} مرة</div>
{m.question?.options?.map((o,i)=><div key={i} className={i===m.question.correctIndex?'text-green-700 font-bold':''}>{i===m.question.correctIndex?'✅':'○'} {o}</div>)}
</div>)}
</div>}
</main>
</div>;
}
function Auth({onDone}) {
const [reg,setReg]=useState(false),[f,setF]=useState({name:'',email:'',password:'',track:'medicine'}),[err,setErr]=useState('');
const sub=async e=>{e.preventDefault();setErr('');
const r=await fetch('/api/auth/'+(reg?'register':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
const d=await r.json();if(!r.ok)return setErr(d.error||'خطأ');onDone(d.user);};
return <form onSubmit={sub} className="bg-white p-5 rounded-xl shadow max-w-sm mx-auto mt-10">
<h2 className="font-bold text-lg mb-3 text-center">{reg?'إنشاء حساب':'تسجيل الدخول'}</h2>
{err && <p className="text-red-600 text-sm mb-2">{err}</p>}
{reg && <input className="w-full border p-2 rounded mb-2" placeholder="الاسم" onChange={e=>setF({...f,name:e.target.value})} required/>}
<input className="w-full border p-2 rounded mb-2" type="email" placeholder="البريد" onChange={e=>setF({...f,email:e.target.value})} required/>
<input className="w-full border p-2 rounded mb-2" type="password" placeholder="كلمة المرور" onChange={e=>setF({...f,password:e.target.value})} required/>
{reg && <select className="w-full border p-2 rounded mb-2" onChange={e=>setF({...f,track:e.target.value})}>
<option value="medicine">الطب وعلوم الحياة</option>
<option value="engineering">الهندسة وعلوم الحاسب</option>
<option value="business">الأعمال</option>
<option value="arts">الآداب والفنون</option>
</select>}
<button className="w-full bg-blue-600 text-white py-2 rounded">{reg?'تسجيل':'دخول'}</button>
<p className="text-center text-sm mt-3"><button type="button" className="text-blue-600" onClick={()=>setReg(!reg)}>{reg?'لدي حساب':'إنشاء حساب جديد'}</button></p>
</form>;
}
P4