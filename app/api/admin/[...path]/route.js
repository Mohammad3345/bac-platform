import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
let c = global.mongoose;
if (!c) c = global.mongoose = { conn: null, promise: null };
async function db() {
  if (c.conn) return c.conn;
  if (!c.promise) c.promise = mongoose.connect(process.env.MONGODB_URI, { bufferCommands: false });
  c.conn = await c.promise;
  return c.conn;
}
const { Schema, model, models } = mongoose;
const Subject = models.Subject || model('Subject', new Schema({ name: String, code: String, type: String, tracks: [String], icon: String, color: String }));
const Lesson = models.Lesson || model('Lesson', new Schema({ subject: { type: Schema.Types.ObjectId, ref: 'Subject' }, title: String, content: String, summary: String, order: Number, durationMinutes: Number }, { timestamps: true }));
const Question = models.Question || model('Question', new Schema({ subject: { type: Schema.Types.ObjectId, ref: 'Subject' }, lesson: { type: Schema.Types.ObjectId, ref: 'Lesson' }, text: String, options: [String], correctIndex: Number, explanation: String, difficulty: String, concept: String }));
function check(req) {
  const k = req.nextUrl.searchParams.get('key');
  const ak = process.env.ADMIN_KEY || '';
  return ak && k === ak;
}
async function h(req, path) {
  if (!check(req)) return NextResponse.json({ error: 'Forbidden: wrong ADMIN_KEY' }, { status: 403 });
  await db();
  const m = req.method, r = path.join('/');
  if (r === 'list' && m === 'GET') {
    const [subjects, lessons, questions] = await Promise.all([
      Subject.find().lean(),
      Lesson.find().select('title subject order').lean(),
      Question.find().select('text subject lesson concept').limit(100).lean(),
    ]);
    return NextResponse.json({ subjects, lessons, questions });
  }
  if (r === 'subject' && m === 'POST') {
    const b = await req.json();
    if (!b.name) return NextResponse.json({ error: 'name required' }, { status: 400 });
    const tracks = Array.isArray(b.tracks) ? b.tracks : (b.tracks ? String(b.tracks).split(',').map(x => x.trim()).filter(Boolean) : []);
    const s = await Subject.create({ name: b.name, code: b.code || '', type: b.type || 'core', tracks, icon: b.icon || 'book', color: b.color || '#2563eb' });
    return NextResponse.json({ ok: true, id: s._id });
  }
  if (r === 'lesson' && m === 'POST') {
    const b = await req.json();
    if (!b.subjectId || !b.title || !b.content) return NextResponse.json({ error: 'missing' }, { status: 400 });
    const l = await Lesson.create({ subject: b.subjectId, title: b.title, content: b.content, order: Number(b.order) || 1, durationMinutes: Number(b.durationMinutes) || 10 });
    return NextResponse.json({ ok: true, id: l._id });
  }
  if (r === 'question' && m === 'POST') {
    const b = await req.json();
    if (!b.subjectId || !b.text || !Array.isArray(b.options) || b.options.length < 2 || b.correctIndex == null) return NextResponse.json({ error: 'missing' }, { status: 400 });
    const q = await Question.create({ subject: b.subjectId, lesson: b.lessonId || null, text: b.text, options: b.options, correctIndex: Number(b.correctIndex), explanation: b.explanation || '', difficulty: b.difficulty || 'medium', concept: b.concept || '' });
    return NextResponse.json({ ok: true, id: q._id });
  }
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}
export async function GET(req, ctx) { return h(req, ctx?.params?.path || []); }
export async function POST(req, ctx) { return h(req, ctx?.params?.path || []); }
