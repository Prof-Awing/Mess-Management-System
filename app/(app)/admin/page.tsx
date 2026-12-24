import Link from "next/link"; import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { tk, label } from "@/lib/time"; import { quickStart, reviewPayment } from "../../actions"; import { F, Btn } from "@/components/ui";
export default async function P() {
  await need("MANAGER"); const sessions = await db.session.findMany({ orderBy: { startDate: "desc" }, include: { _count: { select: { enrollments: true } } } });
  const pending = await db.payment.findMany({ where: { status: "PENDING" }, include: { user: true }, orderBy: { createdAt: "asc" }, take: 8 });
  const cur = sessions.find(s => !s.closed); const meals = cur ? await db.meal.findMany({ where: { sessionId: cur.id } }) : [];
  const c = (f: (m: (typeof meals)[number]) => boolean) => meals.filter(f).length; const paid = await db.payment.count({ where: { status: "CONFIRMED" } });
  const steps = [["Create a session", sessions.length > 0, "/admin/sessions"], ["Open enrollment", sessions.some(s => s.open || s._count.enrollments > 0), cur ? `/admin/sessions/${cur.id}` : "/admin/sessions"],
    ["Eaters join (share this site's link with them)", sessions.some(s => s._count.enrollments > 0), "/admin/people"], ["Confirm a payment", paid > 0, "/admin/payments"]] as [string, boolean, string][];
  return <><h1>Overview</h1><p className="sub">{cur ? `Current session from ${label(cur.startDate)}` : "Let's get your first session running."}</p>
    {steps.some(s => !s[1]) && <div className="card"><h2>Get started</h2>{steps.map(([t, d, h], i) => <div className="step" key={t}><span className={"dot " + (d ? "d" : "")}>{d ? "✓" : i + 1}</span><span style={{ flex: 1 }}>{t}</span>{!d && <Link className="btn s ghost" href={h}>Go</Link>}</div>)}
      {!sessions.length && <F action={quickStart}><p className="mute">Want to try it out first? Create a sample session (starts tomorrow, enrollment open).</p><Btn className="ghost">Create sample session</Btn></F>}</div>}
    {cur && <div className="tiles">{([["Enrolled", cur._count.enrollments], ["Allotted", c(m => m.status === "ALLOTTED")], ["Cancelled", c(m => m.status === "CANCELLED")], ["Consumed", c(m => !!m.collectedAt)], ["Remaining", c(m => m.status === "ALLOTTED" && !m.collectedAt)]] as [string, number][]).map(([k, v]) => <div className="tile" key={k}><b>{v}</b><span>{k}</span></div>)}</div>}
    <div className="card"><h2>Payments waiting for you</h2>{!pending.length ? <p className="mute">All caught up.</p> : <table><tbody>{pending.map(p => <tr key={p.id}><td>{p.user.name}</td><td>{tk(p.amount)}</td><td className="mute">{p.ref}</td><td style={{ textAlign: "right" }}>
      <F inline action={reviewPayment}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="1" /><Btn className="s">Confirm</Btn></F>{" "}
      <F inline action={reviewPayment} confirm="Reject this payment?"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="0" /><Btn className="s bad">Reject</Btn></F></td></tr>)}</tbody></table>}</div></>;
}
