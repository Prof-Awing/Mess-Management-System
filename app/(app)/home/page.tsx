import QRCode from "qrcode"; import Link from "next/link"; import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { bill } from "@/lib/billing"; import { today, tk, label } from "@/lib/time"; import { join } from "../../actions"; import { F, Btn } from "@/components/ui";
export default async function P() {
  const u = await need(); const sessions = await db.session.findMany({ orderBy: { startDate: "desc" }, include: { enrollments: { where: { userId: u.id } } } });
  const open = sessions.filter(s => s.open && !s.closed && !s.enrollments.length && today() < s.startDate); const cur = sessions.find(s => s.enrollments.length);
  const b = cur && await bill(u.id, cur.id); const meals = cur ? await db.meal.findMany({ where: { userId: u.id, sessionId: cur.id } }) : [];
  const next = meals.filter(m => m.status === "ALLOTTED" && !m.collectedAt && m.date >= today()).sort((a, c) => a.date.localeCompare(c.date)).slice(0, 2);
  const qrs = await Promise.all(next.map(async m => ({ m, url: await QRCode.toDataURL(m.token, { width: 300, margin: 1 }) })));
  const n = (f: (m: (typeof meals)[number]) => boolean) => meals.filter(f).length;
  return <><h1>Hi, {u.name.split(" ")[0]}</h1><p className="sub">{label(today())}</p>
    {open.map(s => <div className="card" key={s.id} style={{ borderColor: "var(--amber)" }}><h2>Enrollment is open</h2><p>Session starting <b>{label(s.startDate)}</b>: {tk(s.mealPrice)} per meal, feast {tk(s.feastPrice)}, fixed fees {tk(s.serviceFee + s.devFee)}.</p>
      <F action={join}><input type="hidden" name="id" value={s.id} /><Btn>Join this session</Btn></F></div>)}
    {cur && b ? <>
      <div className="card hero"><div className="mute">Session from {label(cur.startDate)}{cur.closed && " · ended"}</div><div className="big">{tk(Math.abs(b.balance))}</div><div>{b.balance < 0 ? "credit owed to you" : b.overdue ? "overdue" : "to pay"} · <Link href="/billing" style={{ color: "#fff" }}>see bill</Link></div></div>
      <div className="tiles"><div className="tile"><b>{n(m => m.status === "ALLOTTED")}</b><span>Allotted</span></div><div className="tile"><b>{n(m => m.status === "CANCELLED")}</b><span>Cancelled</span></div>
        <div className="tile"><b>{n(m => !!m.collectedAt)}</b><span>Collected</span></div><div className="tile"><b>{tk(b.credit)}</b><span>Credit earned</span></div></div>
      {qrs.length > 0 ? <div className="card" style={{ background: "var(--ink)", color: "#fff" }}><h2>Show at the counter</h2><div className="row">{qrs.map(({ m, url }) =>
        <div className="qr" key={m.id}><img src={url} alt="Meal QR" /><b>{label(m.date)} · {m.type === "LUNCH" ? "Lunch" : "Dinner"}</b><div className="mute"><code>{m.token}</code></div></div>)}</div></div> : null}
      <Link className="btn ghost" href="/meals">Manage my meals →</Link></> :
      !open.length && <div className="card empty"><h2>No session yet</h2>When your manager opens enrollment, you'll be able to join right here.</div>}</>;
}
