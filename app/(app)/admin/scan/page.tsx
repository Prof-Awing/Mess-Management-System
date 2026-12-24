import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { stamp } from "@/lib/time"; import Scanner from "@/components/Scanner";
export default async function P() {
  await need("MANAGER"); const a = await db.attempt.findMany({ orderBy: { createdAt: "desc" }, take: 20 }); const sample = await db.meal.findFirst({ where: { status: "ALLOTTED", collectedAt: null }, orderBy: { date: "asc" } });
  return <><h1>Scan meals</h1><p className="sub">Scan an eater's QR code with this device's camera, or paste a token to test without any equipment.</p>
    <div className="card"><Scanner />{sample && <p className="mute">A valid test token right now: <code>{sample.token}</code></p>}</div>
    <div className="card wrap"><h2>Recent attempts</h2>{!a.length ? <p className="mute">None yet.</p> : <table><tbody>{a.map(x => <tr key={x.id}><td className="mute">{stamp(x.createdAt)}</td><td><span className={"pill " + (x.ok ? "" : "r")}>{x.ok ? "accepted" : "rejected"}</span></td><td>{x.reason}</td></tr>)}</tbody></table>}</div></>;
}
