"use server";
import bcrypt from "bcryptjs"; import { revalidatePath } from "next/cache"; import { redirect } from "next/navigation";
import { db } from "@/lib/db"; import { need, setSession, clearSession } from "@/lib/auth"; import { addDays, today, canCancel } from "@/lib/time";
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string) => Math.max(0, Math.floor(Number(f.get(k) ?? 0)) || 0);
const done = () => revalidatePath("/", "layout");

export async function register(f: FormData) {
  const email = str(f, "email").toLowerCase(), pw = str(f, "password");
  if (!email || pw.length < 8) redirect("/login?e=Use a valid email and a password of 8+ characters");
  if (await db.user.findUnique({ where: { email } })) redirect("/login?e=That email is already registered");
    const first = (await db.user.count()) === 0; // the very first account becomes the manager
  const u = await db.user.create({ data: { name: str(f, "name") || email, email, hash: await bcrypt.hash(pw, 10), role: first ? "MANAGER" : "EATER" } });
  await setSession(u.id); redirect("/dashboard");
}
export async function login(f: FormData) {
  const u = await db.user.findUnique({ where: { email: str(f, "email").toLowerCase() } });
  if (!u || !(await bcrypt.compare(str(f, "password"), u.hash))) redirect("/login?e=Wrong email or password");
  await setSession(u.id); redirect("/dashboard");
}
export async function logout() { await clearSession(); redirect("/login"); }

export async function join(f: FormData) {
  const u = await need(); const s = await db.session.findUniqueOrThrow({ where: { id: str(f, "id") } });
  if (!s.open || s.closed || today() >= s.startDate) throw new Error("Enrollment is closed");
  const meals = Array.from({ length: 14 }, (_, i) => addDays(s.startDate, i)).flatMap(date =>
    (["LUNCH", "DINNER"] as const).map(type => ({ sessionId: s.id, userId: u.id, date, type })));
  await db.$transaction([db.enrollment.create({ data: { userId: u.id, sessionId: s.id } }), db.meal.createMany({ data: meals, skipDuplicates: true })]);
  done();
}
export async function cancelMeal(f: FormData) {
  const u = await need(); const m = await db.meal.findUniqueOrThrow({ where: { id: str(f, "id") } });
  if (m.userId !== u.id || m.status !== "ALLOTTED" || m.collectedAt || !canCancel(m.date)) throw new Error("This meal can no longer be cancelled");
  await db.meal.update({ where: { id: m.id }, data: { status: "CANCELLED", cancelledAt: new Date() } }); done();
}
export async function toggleFeast(f: FormData) {
  const u = await need(); const sid = str(f, "id"); const s = await db.session.findUniqueOrThrow({ where: { id: sid } });
  if (!canCancel(addDays(s.startDate, 13))) throw new Error("The feast deadline has passed");
  const e = await db.enrollment.findUniqueOrThrow({ where: { userId_sessionId: { userId: u.id, sessionId: sid } } });
  await db.enrollment.update({ where: { id: e.id }, data: { feast: !e.feast } }); done();
}
export async function submitPayment(f: FormData) {
  const u = await need(); const amount = int(f, "amount"); if (!amount) throw new Error("Enter an amount");
  await db.payment.create({ data: { userId: u.id, sessionId: str(f, "id"), amount, ref: str(f, "ref") } }); done();
}

// ---- Manager-only ----
export async function createSession(f: FormData) {
  await need("MANAGER");
  await db.session.create({ data: { startDate: str(f, "start"), mealPrice: int(f, "meal"), feastPrice: int(f, "feast"), serviceFee: int(f, "service"), devFee: int(f, "dev") } }); done();
}
export async function setOpen(f: FormData) { await need("MANAGER"); await db.session.update({ where: { id: str(f, "id") }, data: { open: str(f, "open") === "1" } }); done(); }
export async function closeSession(f: FormData) { await need("MANAGER"); await db.session.update({ where: { id: str(f, "id") }, data: { open: false, closed: true } }); done(); }
export async function reviewPayment(f: FormData) {
  await need("MANAGER"); const p = await db.payment.findUniqueOrThrow({ where: { id: str(f, "id") } });
  if (p.status === "PENDING") await db.payment.update({ where: { id: p.id }, data: { status: str(f, "ok") === "1" ? "CONFIRMED" : "REJECTED" } }); done();
}
export async function recordRefund(f: FormData) {
  await need("MANAGER"); const amount = int(f, "amount"); if (!amount) return;
  await db.refund.create({ data: { userId: str(f, "user"), sessionId: str(f, "id"), amount } }); done();
}
export async function promote(f: FormData) {
  await need("MANAGER"); await db.user.update({ where: { email: str(f, "email").toLowerCase() }, data: { role: "MANAGER" } }); done();
}
export async function verifyToken(_: string, f: FormData): Promise<string> {
  await need("MANAGER"); const token = str(f, "token");
  const log = async (ok: boolean, reason: string) => { await db.attempt.create({ data: { token, ok, reason } }); return (ok ? "ACCEPTED: " : "REJECTED: ") + reason; };
  const m = await db.meal.findUnique({ where: { token }, include: { user: true } });
  if (!m) return log(false, "Invalid token");
  const who = `${m.user.name}, ${m.type.toLowerCase()} on ${m.date}`;
  if (m.status === "CANCELLED") return log(false, `Meal was cancelled (${who})`);
  if (m.collectedAt) return log(false, `Already collected (${who})`);
  if (process.env.STRICT_DATE && m.date !== today()) return log(false, `Not today's meal (${who})`);
  await db.meal.update({ where: { id: m.id }, data: { collectedAt: new Date() } });
  return log(true, `Meal collected (${who})`);
}
export async function updateSession(f: FormData) {
  await need("MANAGER"); const id = str(f, "id"); const s = await db.session.findUniqueOrThrow({ where: { id }, include: { _count: { select: { enrollments: true } } } });
  if (s.closed) throw new Error("Session is closed");
  const start = str(f, "start"); // dates lock once anyone has enrolled
  await db.session.update({ where: { id }, data: { mealPrice: int(f, "meal"), feastPrice: int(f, "feast"), serviceFee: int(f, "service"), devFee: int(f, "dev"), ...(start && !s._count.enrollments ? { startDate: start } : {}) } }); done();
}
