import Link from "next/link"; import { notFound } from "next/navigation"; import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { bill } from "@/lib/billing"; import { tk, label, stamp } from "@/lib/time";
import { setOpen, closeSession, reviewPayment, recordRefund, updateSession } from "../../../../actions"; import { F, Btn } from "@/components/ui";
export default async function P({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  await need("MANAGER"); const { id } = await params; const tab = (await searchParams).tab || "eaters";
  const s = await db.session.findUnique({ where: { id }, include: { enrollments: { include: { user: true } } } }); if (!s) notFound();
  const meals = await db.meal.findMany({ where: { sessionId: id }, include: { user: true } }); const pays = await db.payment.findMany({ where: { sessionId: id }, include: { user: true }, orderBy: { createdAt: "desc" } });
  const rows = await Promise.all(s.enrollments.map(async e => ({ e, b: await bill(e.userId, id) }))); const c = (f: (m: (typeof meals)[number]) => boolean) => meals.filter(f).length;
  const hid = <input type="hidden" name="id" value={id} />; const cancels = meals.filter(m => m.status === "CANCELLED").sort((a, b) => +(b.cancelledAt ?? 0) - +(a.cancelledAt ?? 0));
  const owed = rows.reduce((a, r) => a + Math.max(0, r.b.balance), 0);
  return <><Link href="/admin/sessions" className="mute">← Sessions</Link>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 6 }}><h1>Session from {label(s.startDate)}</h1>
      {!s.closed && <div><F inline action={setOpen}>{hid}<input type="hidden" name="open" value={s.open ? "0" : "1"} /><Btn className="ghost">{s.open ? "Close enrollment" : "Open enrollment"}</Btn></F>{" "}
        <F inline action={closeSession} confirm="End this session? Unpaid balances become overdue."><input type="hidden" name="id" value={id} /><Btn className="bad">End session</Btn></F></div>}</div>
    <span className={"pill " + (s.closed ? "r" : s.open ? "" : "p")}>{s.closed ? "ended" : s.open ? "enrollment open" : "enrollment closed"}</span>
    <div className="tiles">{([["Enrolled", s.enrollments.length], ["Allotted", c(m => m.status === "ALLOTTED")], ["Cancelled", c(m => m.status === "CANCELLED")], ["Consumed", c(m => !!m.collectedAt)], ["Remaining", c(m => m.status === "ALLOTTED" && !m.collectedAt)], ["Outstanding", tk(owed)]] as [string, string | number][]).map(([k, v]) => <div className="tile" key={k}><b>{v}</b><span>{k}</span></div>)}</div>
    <div className="tabs">{[["eaters", "Eaters"], ["cancellations", "Cancellations"], ["payments", "Payments"], ["settings", "Settings"]].map(([k, l]) => <Link key={k} href={`?tab=${k}`} className={tab === k ? "on" : ""}>{l}</Link>)}</div>
    <div className="card wrap">
    {tab === "eaters" && (!rows.length ? <p className="empty">Nobody has joined yet.</p> : <table><thead><tr><th>Eater</th><th>Balance</th><th>Cancelled</th><th>Collected</th><th>Cash refund</th></tr></thead><tbody>{rows.map(({ e, b }) => <tr key={e.id}>
      <td>{e.user.name}</td><td className={b.overdue ? "txtbad" : ""}>{tk(Math.abs(b.balance))} {b.balance < 0 ? "credit" : b.overdue ? "overdue" : "due"}</td>
      <td>{meals.filter(m => m.userId === e.userId && m.status === "CANCELLED").length}</td><td>{meals.filter(m => m.userId === e.userId && m.collectedAt).length}</td>
      <td>{b.balance < 0 && <F action={recordRefund}>{hid}<input type="hidden" name="user" value={e.userId} /><input name="amount" type="number" max={-b.balance} defaultValue={-b.balance} style={{ width: 90, margin: 0 }} /> <Btn className="s ghost">Record refund</Btn></F>}</td></tr>)}</tbody></table>)}
    {tab === "cancellations" && (!cancels.length ? <p className="empty">No cancellations.</p> : <table><tbody>{cancels.map(m => <tr key={m.id}><td>{m.user.name}</td><td>{label(m.date)} {m.type.toLowerCase()}</td><td className="mute">cancelled {m.cancelledAt && stamp(m.cancelledAt)}</td></tr>)}</tbody></table>)}
    {tab === "payments" && (!pays.length ? <p className="empty">No payments yet.</p> : <table><tbody>{pays.map(p => <tr key={p.id}><td>{p.user.name}</td><td>{tk(p.amount)}</td><td className="mute">{p.ref}</td><td><span className={"pill " + (p.status === "PENDING" ? "p" : p.status === "REJECTED" ? "r" : "")}>{p.status.toLowerCase()}</span></td>
      <td style={{ textAlign: "right" }}>{p.status === "PENDING" && <><F inline action={reviewPayment}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="1" /><Btn className="s">Confirm</Btn></F>{" "}<F inline action={reviewPayment}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="0" /><Btn className="s bad">Reject</Btn></F></>}</td></tr>)}</tbody></table>)}
    {tab === "settings" && (s.closed ? <p className="empty">This session has ended.</p> : <F action={updateSession}>{hid}<h2>Corrections</h2>
      {!s.enrollments.length ? <label className="mute">Start date <input name="start" type="date" defaultValue={s.startDate} /></label> : <p className="mute">Dates are locked because enrollment has begun. Prices can still be corrected.</p>}
      <div><label className="mute">Meal <input name="meal" type="number" defaultValue={s.mealPrice} style={{ width: 100 }} /></label><label className="mute">Feast <input name="feast" type="number" defaultValue={s.feastPrice} style={{ width: 100 }} /></label>
        <label className="mute">Service <input name="service" type="number" defaultValue={s.serviceFee} style={{ width: 100 }} /></label><label className="mute">Dev fee <input name="dev" type="number" defaultValue={s.devFee} style={{ width: 100 }} /></label></div><Btn>Save changes</Btn></F>)}
    </div></>;
}
