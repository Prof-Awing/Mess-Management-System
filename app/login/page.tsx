import { login, register } from "../actions";
export default async function P({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return <><h1>Meal Management</h1>{e && <p className="bad">{e}</p>}
    <div className="row"><section style={{ flex: 1 }}><h2>Log in</h2><form action={login}>
      <input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" required /><button>Log in</button></form></section>
    <section style={{ flex: 1 }}><h2>Create an account</h2><form action={register}>
      <input name="name" placeholder="Full name" required /><input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password (8+ characters)" required /><button>Register</button></form></section></div></>;
}
