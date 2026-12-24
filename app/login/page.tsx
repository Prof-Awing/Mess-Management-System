import { db } from "@/lib/db"; import { ensureManager } from "@/lib/bootstrap"; import { login, register } from "../actions"; import { F, Btn } from "@/components/ui";
export default async function P() {
  const ready = await ensureManager(); const hasMgr = (await db.user.count({ where: { role: "MANAGER" } })) > 0;
  return <div className="auth"><h1 style={{ fontSize: 34 }}>Mess<span style={{ color: "var(--amber)" }}>.</span>Meals</h1><p className="sub">Meal sessions, cancellations and billing for your mess.</p>
    {!ready && !hasMgr && <div className="card" style={{ borderColor: "var(--bad)" }}>Administrator not configured. Set <b>MANAGER_EMAIL</b> and <b>MANAGER_PASSWORD</b> in the hosting environment variables, then redeploy.</div>}
    <div className="card"><h2>Log in</h2><F action={login}><input name="email" type="email" placeholder="Email" required style={{ width: "100%" }} /><input name="password" type="password" placeholder="Password" required style={{ width: "100%" }} /><Btn>Log in</Btn></F></div>
    <div className="card"><h2>New eater? Create an account</h2><F action={register}><input name="name" placeholder="Full name" required style={{ width: "100%" }} /><input name="email" type="email" placeholder="Email" required style={{ width: "100%" }} />
      <input name="password" type="password" placeholder="Password (8+ characters)" required style={{ width: "100%" }} /><Btn className="ghost">Create account</Btn></F></div></div>;
}
