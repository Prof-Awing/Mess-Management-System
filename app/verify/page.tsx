import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import Form from "./form";
export default async function P() {
  await need("MANAGER");
  const a = await db.attempt.findMany({ orderBy: { createdAt: "desc" }, take: 15 });
  const sample = await db.meal.findMany({ where: { status: "ALLOTTED", collectedAt: null }, take: 1, orderBy: { date: "asc" } });
  return <><h1>Verify a meal token</h1><section><p className="mute">Paste a token to test without a scanner. {sample[0] && <>Sample valid token: <code>{sample[0].token}</code></>}</p><Form /></section>
    <h2>Recent attempts</h2><section><table><tbody>{a.map(x => <tr key={x.id}><td>{x.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</td>
      <td className={x.ok ? "" : "bad"}>{x.ok ? "Accepted" : "Rejected"}</td><td>{x.reason}</td></tr>)}</tbody></table></section></>;
}
