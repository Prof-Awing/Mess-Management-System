import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { bill } from "@/lib/billing"; import { tk, label } from "@/lib/time"; import { submitPayment } from "../../actions"; import { F, Btn } from "@/components/ui";
const pill = (s: string) => <span className={"pill " + (s === "PENDING" ? "p" : s === "REJECTED" ? "r" : "")}>{s.toLowerCase()}</span>;
export default async function P() {
  const u = await need(); const es = await db.enrollment.findMany({ where: { userId: u.id }, include: { session: true }, orderBy: { session: { startDate: "desc" } } });
  return <><h1>Billing</h1><p className="sub">Payments are manual: pay your manager, submit the reference here, and your balance updates once it's confirmed.</p>
    {!es.length && <div className="card empty">Nothing to bill yet.</div>}
    {await Promise.all(es.map(async e => { const b = await bill(u.id, e.sessionId); const s = b.s;
      const rows: [string, number][] = [["Lunches", b.lunch], ["Dinners", b.dinner], ["Feast", b.feast], ["Service charge", s.serviceFee], ["Development fee", s.devFee], ["Cancellation credit", -b.credit], ["Confirmed payments", -b.paid], ["Cash refunds paid out", b.refunded]];
      return <div className="row" key={e.id}><div className="card"><h2>Session from {label(s.startDate)}</h2><table><tbody>{rows.map(([k, v]) => <tr key={k}><td>{k}</td><td style={{ textAlign: "right" }}>{tk(v)}</td></tr>)}
        <tr><th>{b.balance < 0 ? "Credit owed to you" : b.overdue ? "Overdue" : "Balance due"}</th><th style={{ textAlign: "right" }}>{tk(Math.abs(b.balance))}</th></tr></tbody></table></div>
        <div className="card"><h2>Pay</h2><F action={submitPayment}><input type="hidden" name="id" value={s.id} /><input name="amount" type="number" min="1" placeholder="Amount (Tk)" required style={{ width: 140 }} /><input name="ref" placeholder="bKash TrxID or note" required /><Btn>Submit payment</Btn></F>
          <table style={{ marginTop: 10 }}><tbody>{b.pays.map(p => <tr key={p.id}><td>{tk(p.amount)}</td><td>{p.ref}</td><td>{pill(p.status)}</td></tr>)}{b.refs.map(r => <tr key={r.id}><td>{tk(r.amount)}</td><td>Cash refund</td><td><span className="pill">paid out</span></td></tr>)}</tbody></table></div></div>; }))}</>;
}
