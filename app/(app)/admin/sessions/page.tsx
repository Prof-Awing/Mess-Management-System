import Link from "next/link"; import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { tk, label } from "@/lib/time"; import { createSession } from "../../../actions"; import { F, Btn } from "@/components/ui";
export default async function P() {
  await need("MANAGER"); const ss = await db.session.findMany({ orderBy: { startDate: "desc" }, include: { _count: { select: { enrollments: true } } } });
  return <><h1>Sessions</h1><p className="sub">Each session runs for 14 days with lunch and dinner.</p>
    <div className="card"><h2>New session</h2><F action={createSession}><label className="mute">Starts <input name="start" type="date" required /></label>
      <input name="meal" type="number" defaultValue={50} title="Price per lunch and dinner (Tk)" placeholder="Meal Tk" style={{ width: 100 }} /><input name="feast" type="number" defaultValue={0} title="Feast (Tk)" placeholder="Feast Tk" style={{ width: 100 }} />
      <input name="service" type="number" defaultValue={0} title="Service charge (Tk)" placeholder="Service Tk" style={{ width: 100 }} /><input name="dev" type="number" defaultValue={0} title="Development fee (Tk)" placeholder="Dev fee Tk" style={{ width: 100 }} /><Btn>Create</Btn></F>
      <p className="mute">Meal price (lunch and dinner), feast, service charge, development fee. You can open enrollment after creating it.</p></div>
    {!ss.length && <div className="card empty">No sessions yet.</div>}
    {ss.map(s => <Link key={s.id} href={`/admin/sessions/${s.id}`} style={{ textDecoration: "none", color: "inherit" }}><div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <div><b>Session from {label(s.startDate)}</b><div className="mute">{tk(s.mealPrice)} per meal · {s._count.enrollments} enrolled</div></div>
      <span className={"pill " + (s.closed ? "r" : s.open ? "" : "p")}>{s.closed ? "ended" : s.open ? "enrollment open" : "enrollment closed"}</span></div></Link>)}</>;
}
