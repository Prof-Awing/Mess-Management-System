import { db } from "./db";
export async function bill(userId: string, sessionId: string) {
  const s = await db.session.findUniqueOrThrow({ where: { id: sessionId } });
  const e = await db.enrollment.findUnique({ where: { userId_sessionId: { userId, sessionId } } });
  const meals = await db.meal.findMany({ where: { userId, sessionId } });
  const pays = await db.payment.findMany({ where: { userId, sessionId } });
  const refs = await db.refund.findMany({ where: { userId, sessionId } });
  const sum = (a: { amount: number }[]) => a.reduce((x, y) => x + y.amount, 0);
  const lunch = meals.filter(m => m.type === "LUNCH").length * s.mealPrice;
  const dinner = meals.filter(m => m.type === "DINNER").length * s.mealPrice;
  const credit = meals.filter(m => m.status === "CANCELLED").length * s.mealPrice;
  const feast = e?.feast ? s.feastPrice : 0;
  const paid = sum(pays.filter(p => p.status === "CONFIRMED")), refunded = sum(refs);
  const total = lunch + dinner + feast + s.serviceFee + s.devFee;
  const balance = total - credit - paid + refunded; // negative = credit owed to eater
  return { s, lunch, dinner, feast, credit, paid, refunded, total, balance, overdue: s.closed && balance > 0, pays, refs };
}
