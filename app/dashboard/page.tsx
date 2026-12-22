import QRCode from "qrcode"; import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { bill } from "@/lib/billing";
import { canCancel, today, tk, label } from "@/lib/time"; import { join, cancelMeal, toggleFeast, submitPayment } from "../actions";
const pill = (s: string) => <span className={"pill " + (s === "PENDING" ? "p" : s === "REJECTED" ? "r" : "")}>{s.toLowerCase()}</span>;

async function Mine({ uid, sid }: { uid: string; sid: string }) {
  const b = await bill(uid, sid); const s = b.s;
  const meals = await db.meal.findMany({ where: { userId: uid, sessionId: sid }, orderBy: [{ date: "asc" }, { type: "asc" }] });
  const e = await db.enrollment.findUniqueOrThrow({ where: { userId_sessionId: { userId: uid, sessionId: sid } } });
  const days = [...new Set(meals.map(m => m.date))]; const n = (f: (m: (typeof meals)[number]) => boolean) => meals.filter(f).length;
  const chip = (m?: (typeof meals)[number]) => {
    if (!m) return null; const t = m.type === "LUNCH" ? "Lunch" : "Dinner";
    if (m.status === "CANCELLED") return <div className="chip x">{t}<span>Cancelled</span></div>;
    if (m.collectedAt) return <div className="chip ok">{t}<span>Collected ✓</span></div>;
    if (canCancel(m.date)) return <div className="chip">{t}<form action={cancelMeal}><input type="hidden" name="id" value={m.id} /><button className="s bad">Cancel</button></form></div>;
    return <div className="chip lock">{t}<span>Locked</span></div>;
  };
  const next = meals.filter(m => m.status === "ALLOTTED" && !m.collectedAt && m.date >= today()).slice(0, 2);
  const qrs = await Promise.all(next.map(async m => ({ m, url: await QRCode.toDataURL(m.token, { width: 300, margin: 1 }) })));
  const rows: [string, number][] = [["Lunches", b.lunch], ["Dinners", b.dinner], ["Feast", b.feast], ["Service charge", s.serviceFee], ["Development fee", s.devFee], ["Cancellation credit", -b.credit], ["Confirmed payments", -b.paid], ["Cash refunds paid out", b.refunded]];
  return <>
    <div className="card hero"><div className="mute">Session from {label(s.startDate)}{s.closed && " · ended"}</div>
      <div className="big">{tk(Math.abs(b.balance))}</div><div>{b.balance < 0 ? "credit owed to you" : b.overdue ? "overdue, please pay" : "to pay"}</div></div>
    <div className="tiles"><div className="tile"><b>{n(m => m.status === "ALLOTTED")}</b><span>Allotted</span></div><div className="tile"><b>{n(m => m.status === "CANCELLED")}</b><span>Cancelled</span></div>
      <div className="tile"><b>{n(m => !!m.collectedAt)}</b><span>Collected</span></div><div className="tile"><b>{tk(b.credit)}</b><span>Credit earned</span></div></div>
    {qrs.length > 0 && <div className="card" style={{ background: "var(--ink)", color: "#fff" }}><h2>Show this at the counter</h2><div className="row">{qrs.map(({ m, url }) =>
      <div className="qr" key={m.id}><img src={url} alt="Meal QR code" /><b>{label(m.date)} · {m.type === "LUNCH" ? "Lunch" : "Dinner"}</b><div className="mute"><code>{m.token}</code></div></div>)}</div></div>}
    <div className="card"><h2>Your meals</h2><p className="mute">Cancel any meal until 10 PM (Dhaka) the day before. Same-day cancellation is not possible.</p>
      <div className="days">{days.map(d => <div className="day" key={d}><h4>{label(d)}</h4>{chip(meals.find(m => m.date === d && m.type === "LUNCH"))}{chip(meals.find(m => m.date === d && m.type === "DINNER"))}</div>)}</div>
      {s.feastPrice > 0 && <p style={{ marginTop: 14 }}>End-of-session feast ({tk(s.feastPrice)}): <b>{e.feast ? "you're in" : "you opted out"}</b> <form action={toggleFeast}><input type="hidden" name="id" value={sid} /><button className="s ghost">{e.feast ? "Opt out" : "Rejoin"}</button></form></p>}</div>
    <div className="row"><div className="card"><h2>Bill</h2><table><tbody>{rows.map(([k, v]) => <tr key={k}><td>{k}</td><td style={{ textAlign: "right" }}>{tk(v)}</td></tr>)}
      <tr><th>{b.balance < 0 ? "Credit" : "Balance"}</th><th style={{ textAlign: "right" }}>{tk(b.balance)}</th></tr></tbody></table></div>
    <div className="card"><h2>Payments</h2><form action={submitPayment}><input type="hidden" name="id" value={sid} /><input name="amount" type="number" min="1" placeholder="Amount (Tk)" required style={{ width: 130 }} />
      <input name="ref" placeholder="bKash TrxID or note" required /><button>Submit</button></form>
      <p className="mute">Your manager confirms it, then your balance updates.</p>
      <table><tbody>{b.pays.map(p => <tr key={p.id}><td>{tk(p.amount)}</td><td>{p.ref}</td><td>{pill(p.status)}</td></tr>)}
        {b.refs.map(r => <tr key={r.id}><td>{tk(r.amount)}</td><td>Cash refund</td><td><span className="pill">paid out</span></td></tr>)}</tbody></table></div></div></>;
}

export default async function P() {
  const u = await need();
  const sessions = await db.session.findMany({ orderBy: { startDate: "desc" }, include: { enrollments: { where: { userId: u.id } } } });
  const open = sessions.filter(s => s.open && !s.closed && !s.enrollments.length && today() < s.startDate);
  const mine = sessions.filter(s => s.enrollments.length);
  return <><h1>Hi, {u.name.split(" ")[0]}</h1>
    {open.map(s => <div className="card" key={s.id} style={{ borderColor: "var(--amber)" }}><h2>Enrollment is open</h2><p>Session starting <b>{label(s.startDate)}</b>: {tk(s.mealPrice)} per meal, feast {tk(s.feastPrice)}, fixed fees {tk(s.serviceFee + s.devFee)}.</p>
      <form action={join}><input type="hidden" name="id" value={s.id} /><button>Join this session</button></form></div>)}
    {mine.map(s => <Mine key={s.id} uid={u.id} sid={s.id} />)}
    {!mine.length && !open.length && <div className="card mute">No session is open right now. You'll see it here as soon as your manager opens enrollment.</div>}</>;
}
