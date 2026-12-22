"use client"; import { useActionState, useEffect, useRef, useState, startTransition } from "react"; import { verifyToken } from "../actions";
export default function F() {
  const [msg, act, busy] = useActionState(verifyToken, ""); const [cam, setCam] = useState(false); const last = useRef("");
  useEffect(() => {
    if (!cam) return; let s: any;
    (async () => {
      const { Html5Qrcode } = await import("html5-qrcode"); s = new Html5Qrcode("reader");
      await s.start({ facingMode: "environment" }, { fps: 10, qrbox: 240 }, (t: string) => {
        if (t === last.current) return; last.current = t; setTimeout(() => (last.current = ""), 3000);
        const fd = new FormData(); fd.set("token", t); startTransition(() => act(fd));
      }, () => {});
    })().catch(() => setCam(false));
    return () => { s?.stop().then(() => s.clear()).catch(() => {}); };
  }, [cam]);
  return <div><button onClick={() => setCam(!cam)} className={cam ? "bad" : ""}>{cam ? "Stop camera" : "Start camera scanner"}</button>
    {cam && <div id="reader" />}
    <form action={act} style={{ display: "block", marginTop: 12 }}><input name="token" placeholder="Or paste a token" size={30} required /><button className="ghost" disabled={busy}>Check</button></form>
    {msg && <div className={"res " + (msg.startsWith("REJ") ? "no" : "")}>{msg}</div>}</div>;
}
