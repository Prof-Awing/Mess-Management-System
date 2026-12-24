import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { tk, stamp } from "@/lib/time"; import { reviewPayment } from "../../../actions"; import { F, Btn } from "@/components/ui";
export default async function P() {
  await need("MANAGER"); const all = await db.payment.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 100 }); const pend = all.filter(p => p.status === "PENDING");
  return <><h1>Payments</h1><p className="sub">Only confirmed payments change a balance.</p>
    <div className="card"><h2>Waiting for review ({pend.length})</h2>{!pend.length ? <p className="mute">Nothing pending.</p> : <table><tbody>{pend.map(p => <tr key={p.id}><td>{p.user.name}</td><td>{tk(p.amount)}</td><td className="mute">{p.ref}</td><td style={{ textAlign: "right" }}>
      <F inline action={reviewPayment}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="1" /><Btn className="s">Confirm</Btn></F>{" "}<F inline action={reviewPayment} confirm="Reject this payment?"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="0" /><Btn className="s bad">Reject</Btn></F></td></tr>)}</tbody></table>}</div>
    <div className="card wrap"><h2>History</h2><table><tbody>{all.filter(p => p.status !== "PENDING").map(p => <tr key={p.id}><td>{p.user.name}</td><td>{tk(p.amount)}</td><td className="mute">{p.ref}</td><td className="mute">{stamp(p.createdAt)}</td><td><span className={"pill " + (p.status === "REJECTED" ? "r" : "")}>{p.status.toLowerCase()}</span></td></tr>)}</tbody></table></div></>;
}
