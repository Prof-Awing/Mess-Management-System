import { db } from "@/lib/db"; import { login, register } from "../actions";
export default async function P({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams; const setup = (await db.user.count()) === 0;
  return <div style={{ maxWidth: 820, margin: "6vh auto" }}><h1>Mess<span style={{ color: "var(--amber)" }}>.</span>Meals</h1>
    <p className="mute" style={{ marginTop: -10 }}>{setup ? "Welcome. Create the manager account to get started." : "Meal sessions, cancellations and billing in one place."}</p>
    {e && <div className="err">{e}</div>}
    <div className="row">{!setup && <div className="card"><h2>Log in</h2><form action={login}><input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" required /><button>Log in</button></form></div>}
      <div className="card"><h2>{setup ? "Manager account" : "New here? Register"}</h2><form action={register}><input name="name" placeholder="Full name" required /><input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Password (8+ characters)" required /><button>{setup ? "Create manager account" : "Create account"}</button></form></div></div></div>;
}
