import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import OpenAI from 'openai';
const SECRET = process.env.JWT_SECRET || 'dev-secret';
const client = process.env.AI_API_KEY ? new OpenAI({ apiKey: process.env.AI_API_KEY, baseURL: process.env.AI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai/' }) : null;
let c = global.mongoose;
if (!c) c = global.mongoose = { conn: null, promise: null };
async function db() {
  if (c.conn) return c.conn;
  if (!c.promise) c.promise = mongoose.connect(process.env.MONGODB_URI, { bufferCommands: false });
  c.conn = await c.promise;
  return c.conn;
}
const { Schema, model, models } = mongoose;
const Lesson = models.Lesson || model('Lesson', new Schema({ subject: Schema.Types.ObjectId, title: String, content: String, summary: String, order: Number, durationMinutes: Number }, { timestamps: true }));
const Question = models.Question || model('Question', new Schema({ subject: Schema.Types.ObjectId, lesson: Schema.Types.ObjectId, text: String, options: [String], correctIndex: Number, explanation: String, difficulty: String, concept: String }));
function auth(req) {
  const t = req.cookies.get('token')?.value;
  if (!t) return null;
  try { return jwt.verify(t, SECRET); } catch { return null; }
}
export async function POST(req) {
  await db();
  const u = auth(req);
  if (!u) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  if (!client) return NextResponse.json({ error: 'AI_API_KEY غير مضاف في Vercel' }, { status: 500 });
  const b = await req.json();
  if (!b.subjectId) return NextResponse.json({ error: 'اختر مادة أولاً' }, { status: 400 });
  const count = Math.min(Math.max(Number(b.count) || 5, 1), 15);
  const diff = b.difficulty || 'medium';
  const filter = { subject: b.subjectId };
  if (b.lessonId) filter._id = b.lessonId;
  const lessons = await Lesson.find(filter).select('title content').lean();
  if (!lessons.length) return NextResponse.json({ error: 'لا توجد دروس لهذه المادة. أضف دروسًا من لوحة الأدمن أولاً.' }, { status: 404 });
  let text = '';
  for (const l of lessons) {
    const add = '## ' + l.title + '\n' + (l.content || '') + '\n\n';
    if (text.length + add.length > 8000) break;
    text += add;
  }
  const sys = 'أنت مولّد أسئلة امتحانية لطلاب الصف الثاني الثانوي (نظام البكالوريا). ولّد ' + count + ' أسئلة اختيار من متعدد من المحتوى المعطى فقط. أجب بـ JSON array فقط بالشكل: [{"text":"...","options":["أ","ب","ج","د"],"correctIndex":0,"explanation":"...","concept":"...","difficulty":"medium"}]. شروط: 4 خيارات، correctIndex من 0 إلى 3، مع شرح لكل إجابة.';
  try {
    const r = await client.chat.completions.create({
      model: process.env.AI_MODEL || 'gemini-1.5-flash',
      messages: [{ role: 'system', content: sys }, { role: 'user', content: 'المستوى: ' + diff + '\nعدد الأسئلة: ' + count + '\n\nالمحتوى:\n' + text }],
      temperature: 0.6,
    });
    let raw = r.choices[0].message.content || '';
    const m = raw.match(/\[[\s\S]*\]/);
    if (m) raw = m[0];
    let arr;
    try { arr = JSON.parse(raw); } catch { return NextResponse.json({ error: 'AI returned invalid JSON', raw: raw.slice(0, 200) }, { status: 500 }); }
    if (!Array.isArray(arr)) return NextResponse.json({ error: 'AI non-array' }, { status: 500 });
    const valid = arr.filter(q => q && q.text && Array.isArray(q.options) && q.options.length >= 2 && typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < q.options.length).slice(0, count).map(q => ({
      text: String(q.text).trim(),
      options: q.options.slice(0, 4).map(o => String(o).trim()),
      correctIndex: Number(q.correctIndex),
      explanation: q.explanation ? String(q.explanation).trim() : '',
      concept: q.concept ? String(q.concept).trim() : '',
      difficulty: ['easy', 'medium', 'hard'].indexOf(q.difficulty) >= 0 ? q.difficulty : diff,
    }));
    if (!valid.length) return NextResponse.json({ error: 'no valid questions' }, { status: 500 });
    const docs = await Question.insertMany(valid.map(q => ({ subject: b.subjectId, lesson: b.lessonId || (lessons.length === 1 ? lessons[0]._id : null), ...q })));
    return NextResponse.json({ questions: docs.map((d, i) => ({ _id: d._id.toString(), text: valid[i].text, options: valid[i].options, subject: b.subjectId })), count: docs.length });
  } catch (e) {
    return NextResponse.json({ error: 'AI error: ' + e.message }, { status: 500 });
  }
}
