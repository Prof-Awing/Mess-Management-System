"use server";
import bcrypt from "bcryptjs"; import { revalidatePath } from "next/cache"; import { redirect } from "next/navigation";
import { db } from "@/lib/db"; import { need, setSession, clearSession } from "@/lib/auth"; import { ensureManager } from "@/lib/bootstrap"; import { addDays, today, canCancel, tk } from "@/lib/time";
type R = { ok: boolean; msg: string };
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string) => Math.max(0, Math.floor(Number(f.get(k) ?? 0)) || 0);
async function run(fn: () => Promise<string | void>): Promise<R> {
  try { const m = await fn(); revalidatePath("/", "layout"); return { ok: true, msg: m || "Saved" }; }
  catch (e: any) { if (String(e?.digest).startsWith("NEXT_REDIRECT")) throw e; return { ok: false, msg: e?.message || "Something went wrong" }; }
}
export async function login(f: FormData): Promise<R> {
  await ensureManager(); const u = await db.user.findUnique({ where: { email: str(f, "email").toLowerCase() } });
  if (!u || !(await bcrypt.compare(str(f, "password"), u.hash))) return { ok: false, msg: "Wrong email or password" };
  await setSession(u.id); redirect("/");
}
export async function register(f: FormData): Promise<R> {
  await ensureManager(); const email = str(f, "email").toLowerCase(), pw = str(f, "password");
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, msg: "Enter a valid email" };
  if (pw.length < 8) return { ok: false, msg: "Password needs 8+ characters" };
  if (await db.user.findUnique({ where: { email } })) return { ok: false, msg: "That email is already registered" };
  const u = await db.user.create({ data: { name: str(f, "name") || email, email, hash: await bcrypt.hash(pw, 10) } }); // always an eater
  await setSession(u.id); redirect("/");
}
export async function logout() { await clearSession(); redirect("/login"); }

export const join = async (f: FormData) => run(async () => {
  const u = await need(); const s = await db.session.findUniqueOrThrow({ where: { id: str(f, "id") } });
  if (!s.open || s.closed || today() >= s.startDate) throw new Error("Enrollment is closed");
  const meals = Array.from({ length: 14 }, (_, i) => addDays(s.startDate, i)).flatMap(date => (["LUNCH", "DINNER"] as const).map(type => ({ sessionId: s.id, userId: u.id, date, type })));
  await db.$transaction([db.enrollment.create({ data: { userId: u.id, sessionId: s.id } }), db.meal.createMany({ data: meals, skipDuplicates: true })]); return "You're in. 28 meals allotted.";
});
export const cancelMeal = async (f: FormData) => run(async () => {
  const u = await need(); const m = await db.meal.findUniqueOrThrow({ where: { id: str(f, "id") }, include: { session: true } });
  if (m.userId !== u.id || m.status !== "ALLOTTED" || m.collectedAt || !canCancel(m.date)) throw new Error("The cancellation deadline (10 PM the day before) has passed");
  await db.meal.update({ where: { id: m.id }, data: { status: "CANCELLED", cancelledAt: new Date() } }); return `Meal cancelled. ${tk(m.session.mealPrice)} credited.`;
});
export const toggleFeast = async (f: FormData) => run(async () => {
  const u = await need(); const sid = str(f, "id"); const s = await db.session.findUniqueOrThrow({ where: { id: sid } });
  if (!canCancel(addDays(s.startDate, 13))) throw new Error("The feast deadline has passed");
  const e = await db.enrollment.findUniqueOrThrow({ where: { userId_sessionId: { userId: u.id, sessionId: sid } } });
  await db.enrollment.update({ where: { id: e.id }, data: { feast: !e.feast } }); return e.feast ? "Opted out of the feast" : "You're back in for the feast";
});
export const submitPayment = async (f: FormData) => run(async () => {
  const u = await need(); const amount = int(f, "amount"); if (!amount) throw new Error("Enter an amount");
  await db.payment.create({ data: { userId: u.id, sessionId: str(f, "id"), amount, ref: str(f, "ref") } }); return "Payment submitted. Waiting for manager confirmation.";
});

// ---- Manager only ----
const mk = (f: FormData) => ({ startDate: str(f, "start"), mealPrice: int(f, "meal"), feastPrice: int(f, "feast"), serviceFee: int(f, "service"), devFee: int(f, "dev") });
export const createSession = async (f: FormData) => run(async () => { await need("MANAGER"); if (!str(f, "start")) throw new Error("Pick a start date"); await db.session.create({ data: mk(f) }); return "Session created"; });
export const quickStart = async () => run(async () => { await need("MANAGER");
  await db.session.create({ data: { startDate: addDays(today(), 1), mealPrice: 50, feastPrice: 300, serviceFee: 100, devFee: 50, open: true } }); return "Sample session created and open for enrollment"; });
export const setOpen = async (f: FormData) => run(async () => { await need("MANAGER"); const o = str(f, "open") === "1"; await db.session.update({ where: { id: str(f, "id") }, data: { open: o } }); return o ? "Enrollment opened" : "Enrollment closed"; });
export const closeSession = async (f: FormData) => run(async () => { await need("MANAGER"); await db.session.update({ where: { id: str(f, "id") }, data: { open: false, closed: true } }); return "Session ended. Unpaid balances are now overdue."; });
export const reviewPayment = async (f: FormData) => run(async () => { await need("MANAGER"); const p = await db.payment.findUniqueOrThrow({ where: { id: str(f, "id") } });
  if (p.status !== "PENDING") throw new Error("Already reviewed"); const ok = str(f, "ok") === "1"; await db.payment.update({ where: { id: p.id }, data: { status: ok ? "CONFIRMED" : "REJECTED" } }); return ok ? "Payment confirmed" : "Payment rejected"; });
export const recordRefund = async (f: FormData) => run(async () => { await need("MANAGER"); const amount = int(f, "amount"); if (!amount) throw new Error("Enter an amount");
  await db.refund.create({ data: { userId: str(f, "user"), sessionId: str(f, "id"), amount } }); return "Cash refund recorded"; });
export const setRole = async (f: FormData) => run(async () => { const me = await need("MANAGER"); const id = str(f, "id"); if (id === me.id) throw new Error("You can't change your own role");
  await db.user.update({ where: { id }, data: { role: str(f, "role") === "MANAGER" ? "MANAGER" : "EATER" } }); return "Role updated"; });
export const updateSession = async (f: FormData) => run(async () => { await need("MANAGER"); const id = str(f, "id");
  const s = await db.session.findUniqueOrThrow({ where: { id }, include: { _count: { select: { enrollments: true } } } }); if (s.closed) throw new Error("Session has ended");
  const { startDate, ...prices } = mk(f); await db.session.update({ where: { id }, data: { ...prices, ...(startDate && !s._count.enrollments ? { startDate } : {}) } }); return "Session updated"; });
export async function verifyToken(f: FormData): Promise<R> {
  await need("MANAGER"); const token = str(f, "token");
  const log = async (ok: boolean, msg: string) => { await db.attempt.create({ data: { token, ok, reason: msg } }); revalidatePath("/admin/scan"); return { ok, msg }; };
  const m = await db.meal.findUnique({ where: { token }, include: { user: true } }); if (!m) return log(false, "Invalid token");
  const who = `${m.user.name}, ${m.type.toLowerCase()} ${m.date}`;
  if (m.status === "CANCELLED") return log(false, `Cancelled meal. ${who}`); if (m.collectedAt) return log(false, `Already collected. ${who}`);
  if (process.env.STRICT_DATE && m.date !== today()) return log(false, `Not today's meal. ${who}`);
  await db.meal.update({ where: { id: m.id }, data: { collectedAt: new Date() } }); return log(true, `Collected: ${who}`);
}
