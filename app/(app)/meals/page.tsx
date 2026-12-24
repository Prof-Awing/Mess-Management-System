import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { tk, label } from "@/lib/time"; import { DayGrid } from "@/components/Meals"; import { toggleFeast } from "../../actions"; import { F, Btn } from "@/components/ui";
export default async function P() {
  const u = await need(); const es = await db.enrollment.findMany({ where: { userId: u.id }, include: { session: true }, orderBy: { session: { startDate: "desc" } } });
  return <><h1>My meals</h1><p className="sub">Cancel any meal until 10 PM (Dhaka) the day before. Same-day cancellation isn't possible. Cancelled meals are credited to your account.</p>
    {!es.length && <div className="card empty">You haven't joined a session yet. Check Home for open enrollment.</div>}
    {await Promise.all(es.map(async e => { const meals = await db.meal.findMany({ where: { userId: u.id, sessionId: e.sessionId }, orderBy: [{ date: "asc" }, { type: "asc" }] });
      return <div className="card" key={e.id}><h2>Session from {label(e.session.startDate)}</h2><DayGrid meals={meals} />
        {e.session.feastPrice > 0 && <p style={{ marginTop: 14 }}>End-of-session feast ({tk(e.session.feastPrice)}): <b>{e.feast ? "you're in" : "you opted out"}</b>{" "}
          <F inline action={toggleFeast}><input type="hidden" name="id" value={e.sessionId} /><Btn className="s ghost">{e.feast ? "Opt out" : "Rejoin"}</Btn></F></p>}</div>; }))}</>;
}
