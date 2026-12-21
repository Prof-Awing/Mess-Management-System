import QRCode from "qrcode"; import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { bill } from "@/lib/billing";
import { canCancel, today, tk } from "@/lib/time"; import { join, cancelMeal, toggleFeast, submitPayment } from "../actions";

async function Mine({ uid, sid }: { uid: string; sid: string }) {
  const b = await bill(uid, sid); const s = b.s;
  const meals = await db.meal.findMany({ where: { userId: uid, sessionId: sid }, orderBy: [{ date: "asc" }, { type: "asc" }] });
  const e = await db.enrollment.findUniqueOrThrow({ where: { userId_sessionId: { userId: uid, sessionId: sid } } });
  const days = [...new Set(meals.map(m => m.date))];
  const cell = (m?: (typeof meals)[number]) => !m ? "-" : m.status === "CANCELLED" ? <span className="mute">Cancelled</span> : m.collectedAt ? "Collected" :
    canCancel(m.date) ? <form action={cancelMeal}><input type="hidden" name="id" value={m.id} /><button className="bad">Cancel</button></form> : "Allotted";
  const next = meals.filter(m => m.status === "ALLOTTED" && !m.collectedAt && m.date >= today()).slice(0, 2);
  const qrs = await Promise.all(next.map(async m => ({ m, url: await QRCode.toDataURL(m.token, { width: 260 }) })));
  const count = (f: (m: (typeof meals)[number]) => boolean) => meals.filter(f).length;
  return <section><h2 style={{ marginTop: 0 }}>Session starting {s.startDate}{s.closed && " (closed)"}</h2>
    <p>Allotted {count(m => m.status === "ALLOTTED")} · Cancelled {count(m => m.status === "CANCELLED")} · Collected {count(m => !!m.collectedAt)}. Cancel by 10 PM (Dhaka) the day before.</p>
    {qrs.length > 0 && <div className="row">{qrs.map(({ m, url }) => <div className="qr" key={m.id}><img src={url} alt="Meal QR" />{m.date} {m.type.toLowerCase()}<br /><code>{m.token}</code></div>)}</div>}
    <table><thead><tr><th>Date</th><th>Lunch</th><th>Dinner</th></tr></thead><tbody>{days.map(d => <tr key={d}><td>{d}</td>
      <td>{cell(meals.find(m => m.date === d && m.type === "LUNCH"))}</td><td>{cell(meals.find(m => m.date === d && m.type === "DINNER"))}</td></tr>)}</tbody></table>
    {s.feastPrice > 0 && <div style={{ margin: "1em 0" }}>Feast ({tk(s.feastPrice)}): <b>{e.feast ? "Joining" : "Opted out"}</b> <form action={toggleFeast}><input type="hidden" name="id" value={sid} /><button className="ghost">{e.feast ? "Opt out" : "Rejoin"}</button></form></div>}
    <h2>Bill</h2><table><tbody>
      {[["Lunch", b.lunch], ["Dinner", b.dinner], ["Feast", b.feast], ["Service charge", s.serviceFee], ["Development fee", s.devFee], ["Cancellation credit", -b.credit], ["Confirmed payments", -b.paid], ["Cash refunds", b.refunded]]
        .map(([k, v]) => <tr key={k as string}><td>{k}</td><td>{tk(v as number)}</td></tr>)}
      <tr><th>{b.balance < 0 ? "Credit owed to you" : b.overdue ? "Overdue" : "Outstanding"}</th><th className={b.overdue ? "bad" : ""}>{tk(Math.abs(b.balance))}</th></tr></tbody></table>
    <h2>Payments</h2><form action={submitPayment}><input type="hidden" name="id" value={sid} /><input name="amount" type="number" min="1" placeholder="Amount (Tk)" required />
      <input name="ref" placeholder="Reference (bKash TrxID, cash...)" required /><button>Submit payment</button></form>
    <table><tbody>{b.pays.map(p => <tr key={p.id}><td>{tk(p.amount)}</td><td>{p.ref}</td><td>{p.status.toLowerCase()}</td></tr>)}</tbody></table></section>;
}

export default async function P() {
  const u = await need();
  const sessions = await db.session.findMany({ orderBy: { startDate: "desc" }, include: { enrollments: { where: { userId: u.id } } } });
  const open = sessions.filter(s => s.open && !s.closed && !s.enrollments.length && today() < s.startDate);
  return <><h1>Hello, {u.name}</h1>
    {open.map(s => <section key={s.id}>Session starting {s.startDate} is open. Meals {tk(s.mealPrice)} each, feast {tk(s.feastPrice)}, fees {tk(s.serviceFee + s.devFee)}.
      <form action={join}> <input type="hidden" name="id" value={s.id} /><button>Join session</button></form></section>)}
    {sessions.filter(s => s.enrollments.length).map(s => <Mine key={s.id} uid={u.id} sid={s.id} />)}
    {!sessions.some(s => s.enrollments.length) && !open.length && <p className="mute">No open sessions yet. Check back when your manager opens enrollment.</p>}</>;
}
