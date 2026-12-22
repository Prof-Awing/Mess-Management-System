import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { stamp } from "@/lib/time"; import Form from "./form";
export default async function P() {
  await need("MANAGER");
  const a = await db.attempt.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
  const sample = await db.meal.findFirst({ where: { status: "ALLOTTED", collectedAt: null }, orderBy: { date: "asc" } });
  return <><h1>Scan meals</h1><div className="card"><Form />
    <p className="mute">No scanner? Paste a token to test.{sample && <> A valid one right now: <code>{sample.token}</code></>}</p></div>
    <div className="card"><h2>Recent attempts</h2><div className="wrap"><table><tbody>{a.map(x => <tr key={x.id}><td className="mute">{stamp(x.createdAt)}</td>
      <td><span className={"pill " + (x.ok ? "" : "r")}>{x.ok ? "accepted" : "rejected"}</span></td><td>{x.reason}</td></tr>)}</tbody></table></div></div></>;
}
