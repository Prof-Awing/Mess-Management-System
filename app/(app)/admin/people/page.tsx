import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { setRole } from "../../../actions"; import { F, Btn } from "@/components/ui";
export default async function P() {
  const me = await need("MANAGER"); const us = await db.user.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }], include: { _count: { select: { enrollments: true } } } });
  return <><h1>People</h1><p className="sub">Eaters register themselves on the login page. Only a manager can make someone else a manager.</p>
    <div className="card wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Sessions</th><th></th></tr></thead><tbody>{us.map(u => <tr key={u.id}><td>{u.name}</td><td className="mute">{u.email}</td>
      <td><span className={"pill " + (u.role === "MANAGER" ? "" : "p")}>{u.role.toLowerCase()}</span></td><td>{u._count.enrollments}</td><td style={{ textAlign: "right" }}>{u.id !== me.id &&
        <F inline action={setRole} confirm={u.role === "MANAGER" ? "Remove manager access?" : "Give this person full manager access?"}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="role" value={u.role === "MANAGER" ? "EATER" : "MANAGER"} />
        <Btn className="s ghost">{u.role === "MANAGER" ? "Remove manager" : "Make manager"}</Btn></F>}</td></tr>)}</tbody></table></div></>;
}
