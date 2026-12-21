import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { bill } from "@/lib/billing"; import { tk } from "@/lib/time";
import { createSession, setOpen, closeSession, reviewPayment, recordRefund, promote } from "../actions";

async function Sess({ id }: { id: string }) {
  const s = await db.session.findUniqueOrThrow({ where: { id }, include: { enrollments: { include: { user: true } } } });
  const meals = await db.meal.findMany({ where: { sessionId: id } });
  const pending = await db.payment.findMany({ where: { sessionId: id, status: "PENDING" }, include: { user: true } });
  const rows = await Promise.all(s.enrollments.map(async e => ({ e, b: await bill(e.userId, id) })));
  const c = (f: (m: (typeof meals)[number]) => boolean) => meals.filter(f).length;
  const hid = <input type="hidden" name="id" value={id} />;
  return <section><h2 style={{ marginTop: 0 }}>Session {s.startDate} {s.closed ? "(closed)" : s.open ? "(enrollment open)" : "(enrollment closed)"}</h2>
    <p>Enrolled {s.enrollments.length} · Allotted {c(m => m.status === "ALLOTTED")} · Cancelled {c(m => m.status === "CANCELLED")} · Consumed {c(m => !!m.collectedAt)} · Remaining {c(m => m.status === "ALLOTTED" && !m.collectedAt)}</p>
    <p>Prices: meal {tk(s.mealPrice)}, feast {tk(s.feastPrice)}, service {tk(s.serviceFee)}, development {tk(s.devFee)}</p>
    {!s.closed && <><form action={setOpen}>{hid}<input type="hidden" name="open" value={s.open ? "0" : "1"} /><button className="ghost">{s.open ? "Close enrollment" : "Open enrollment"}</button></form>{" "}
      <form action={closeSession}>{hid}<button className="bad">End session</button></form></>}
    <h2>Pending payments</h2>{!pending.length && <p className="mute">None.</p>}
    <table><tbody>{pending.map(p => <tr key={p.id}><td>{p.user.name}</td><td>{tk(p.amount)}</td><td>{p.ref}</td><td>
      <form action={reviewPayment}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="1" /><button>Confirm</button></form>{" "}
      <form action={reviewPayment}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="0" /><button className="bad">Reject</button></form></td></tr>)}</tbody></table>
    <h2>Eaters</h2><table><thead><tr><th>Name</th><th>Balance</th><th>Status</th><th>Cash refund</th></tr></thead><tbody>{rows.map(({ e, b }) => <tr key={e.id}>
      <td>{e.user.name}</td><td>{tk(Math.abs(b.balance))} {b.balance < 0 ? "credit" : "due"}</td><td className={b.overdue ? "bad" : ""}>{b.overdue ? "Overdue" : ""}</td>
      <td>{b.balance < 0 && <form action={recordRefund}>{hid}<input type="hidden" name="user" value={e.userId} /><input name="amount" type="number" min={1} max={-b.balance} defaultValue={-b.balance} style={{ width: 90 }} /><button className="ghost">Record refund</button></form>}</td></tr>)}</tbody></table></section>;
}

export default async function P() {
  await need("MANAGER");
  const sessions = await db.session.findMany({ orderBy: { startDate: "desc" } });
  return <><h1>Manage sessions</h1>
    <section><h2 style={{ marginTop: 0 }}>New 14-day session</h2><form action={createSession}>
      <input name="start" type="date" required /><input name="meal" type="number" defaultValue={50} placeholder="Meal price" /><input name="feast" type="number" defaultValue={0} placeholder="Feast price" />
      <input name="service" type="number" defaultValue={0} placeholder="Service charge" /><input name="dev" type="number" defaultValue={0} placeholder="Development fee" /><button>Create session</button></form>
      <p className="mute">Prices are saved with the session, so later price changes never alter past bills. Meal price applies to both lunch and dinner.</p></section>
    {sessions.map(s => <Sess key={s.id} id={s.id} />)}
    <section><h2 style={{ marginTop: 0 }}>Add a manager</h2><form action={promote}><input name="email" type="email" placeholder="Registered user's email" required /><button className="ghost">Make manager</button></form></section></>;
}
