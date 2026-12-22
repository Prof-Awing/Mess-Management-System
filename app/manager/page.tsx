import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { bill } from "@/lib/billing"; import { tk, label, stamp } from "@/lib/time";
import { createSession, setOpen, closeSession, reviewPayment, recordRefund, promote, updateSession } from "../actions";

async function Sess({ id }: { id: string }) {
  const s = await db.session.findUniqueOrThrow({ where: { id }, include: { enrollments: { include: { user: true } } } });
  const meals = await db.meal.findMany({ where: { sessionId: id } });
  const pays = await db.payment.findMany({ where: { sessionId: id }, include: { user: true }, orderBy: { createdAt: "desc" } });
  const cancels = await db.meal.findMany({ where: { sessionId: id, status: "CANCELLED" }, include: { user: true }, orderBy: { cancelledAt: "desc" }, take: 100 });
  const rows = await Promise.all(s.enrollments.map(async e => ({ e, b: await bill(e.userId, id) })));
  const c = (f: (m: (typeof meals)[number]) => boolean) => meals.filter(f).length;
  const hid = <input type="hidden" name="id" value={id} />; const pending = pays.filter(p => p.status === "PENDING");
  const owed = rows.reduce((a, r) => a + Math.max(0, r.b.balance), 0);
  return <div className="card"><div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
    <h2 style={{ margin: 0 }}>Session from {label(s.startDate)} <span className={"pill " + (s.closed ? "r" : s.open ? "" : "p")}>{s.closed ? "ended" : s.open ? "enrollment open" : "enrollment closed"}</span></h2>
    {!s.closed && <div><form action={setOpen}>{hid}<input type="hidden" name="open" value={s.open ? "0" : "1"} /><button className="s ghost">{s.open ? "Close enrollment" : "Open enrollment"}</button></form>{" "}
      <form action={closeSession}>{hid}<button className="s bad">End session</button></form></div>}</div>
    <div className="tiles">{([["Enrolled", s.enrollments.length], ["Allotted", c(m => m.status === "ALLOTTED")], ["Cancelled", c(m => m.status === "CANCELLED")], ["Consumed", c(m => !!m.collectedAt)],
      ["Remaining", c(m => m.status === "ALLOTTED" && !m.collectedAt)], ["Pending payments", pending.length], ["Outstanding", tk(owed)]] as [string, string | number][]).map(([k, v]) => <div className="tile" key={k}><b>{v}</b><span>{k}</span></div>)}</div>
    <details open={pending.length > 0}><summary>Pending payments ({pending.length})</summary><div className="wrap"><table><tbody>{pending.map(p => <tr key={p.id}><td>{p.user.name}</td><td>{tk(p.amount)}</td><td>{p.ref}</td><td>
      <form action={reviewPayment}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="1" /><button className="s">Confirm</button></form>{" "}
      <form action={reviewPayment}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="0" /><button className="s bad">Reject</button></form></td></tr>)}</tbody></table></div></details>
    <details open><summary>Eaters and balances</summary><div className="wrap"><table><thead><tr><th>Eater</th><th>Balance</th><th>Cancelled</th><th>Collected</th><th>Cash refund</th></tr></thead><tbody>{rows.map(({ e, b }) => <tr key={e.id}>
      <td>{e.user.name}</td><td className={b.overdue ? "bad" : ""}>{tk(Math.abs(b.balance))} {b.balance < 0 ? "credit" : b.overdue ? "overdue" : "due"}</td>
      <td>{meals.filter(m => m.userId === e.userId && m.status === "CANCELLED").length}</td><td>{meals.filter(m => m.userId === e.userId && m.collectedAt).length}</td>
      <td>{b.balance < 0 && <form action={recordRefund}>{hid}<input type="hidden" name="user" value={e.userId} /><input name="amount" type="number" max={-b.balance} defaultValue={-b.balance} style={{ width: 90, margin: 0 }} /> <button className="s ghost">Record refund</button></form>}</td></tr>)}</tbody></table></div></details>
    <details><summary>Cancellations ({cancels.length})</summary><div className="wrap"><table><tbody>{cancels.map(m => <tr key={m.id}><td>{m.user.name}</td><td>{label(m.date)} {m.type.toLowerCase()}</td><td className="mute">cancelled {m.cancelledAt && stamp(m.cancelledAt)}</td></tr>)}</tbody></table></div></details>
    <details><summary>Payment history</summary><div className="wrap"><table><tbody>{pays.filter(p => p.status !== "PENDING").map(p => <tr key={p.id}><td>{p.user.name}</td><td>{tk(p.amount)}</td><td>{p.ref}</td><td><span className={"pill " + (p.status === "REJECTED" ? "r" : "")}>{p.status.toLowerCase()}</span></td></tr>)}</tbody></table></div></details>
    {!s.closed && <details><summary>Correct prices{!s.enrollments.length && " and start date"}</summary><form action={updateSession} style={{ marginTop: 10 }}>{hid}
      {!s.enrollments.length ? <input name="start" type="date" defaultValue={s.startDate} /> : <span className="mute">Dates are locked once enrollment has begun. </span>}
      <input name="meal" type="number" defaultValue={s.mealPrice} title="Meal price" /><input name="feast" type="number" defaultValue={s.feastPrice} title="Feast" />
      <input name="service" type="number" defaultValue={s.serviceFee} title="Service" /><input name="dev" type="number" defaultValue={s.devFee} title="Development" /><button className="s">Save</button></form></details>}</div>;
}

export default async function P() {
  await need("MANAGER");
  const sessions = await db.session.findMany({ orderBy: { startDate: "desc" } });
  return <><h1>Manage</h1>
    <div className="card"><h2>Start a new 14-day session</h2><form action={createSession}>
      <label className="mute">Starts <input name="start" type="date" required /></label><input name="meal" type="number" defaultValue={50} placeholder="Meal Tk" title="Price for each lunch and dinner" />
      <input name="feast" type="number" defaultValue={0} placeholder="Feast Tk" title="Feast" /><input name="service" type="number" defaultValue={0} placeholder="Service Tk" title="Service charge" />
      <input name="dev" type="number" defaultValue={0} placeholder="Dev fee Tk" title="Development fee" /><button>Create</button></form>
      <p className="mute">Fields: meal price (lunch and dinner), feast, service charge, development fee. Create it, then open enrollment.</p></div>
    {sessions.map(s => <Sess key={s.id} id={s.id} />)}
    <div className="card"><h2>Add another manager</h2><form action={promote}><input name="email" type="email" placeholder="Email of a registered user" required /><button className="ghost">Make manager</button></form></div></>;
}
