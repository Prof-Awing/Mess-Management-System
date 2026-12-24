"use client"; import { useEffect, useRef, useState } from "react"; import { verifyToken } from "@/app/actions"; import { toast } from "./ui";
export default function Scanner() {
  const [cam, setCam] = useState(false); const [res, setRes] = useState<{ ok: boolean; msg: string } | null>(null); const last = useRef(""); const [busy, setBusy] = useState(false);
  const check = async (token: string) => { setBusy(true); const fd = new FormData(); fd.set("token", token); const r = await verifyToken(fd); setRes(r); toast(r.msg, r.ok); setBusy(false); };
  useEffect(() => { if (!cam) return; let s: any;
    (async () => { const { Html5Qrcode } = await import("html5-qrcode"); s = new Html5Qrcode("reader");
      await s.start({ facingMode: "environment" }, { fps: 10, qrbox: 240 }, (t: string) => { if (t === last.current) return; last.current = t; setTimeout(() => (last.current = ""), 3000); check(t); }, () => {}); })()
      .catch(() => { setCam(false); toast("Camera unavailable. Allow camera access or paste a token.", false); });
    return () => { s?.stop().then(() => s.clear()).catch(() => {}); }; }, [cam]);
  return <div><button onClick={() => setCam(!cam)} className={cam ? "bad" : ""}>{cam ? "Stop camera" : "Start camera scanner"}</button>{cam && <div id="reader" />}
    <form onSubmit={e => { e.preventDefault(); const i = e.currentTarget.elements.namedItem("token") as HTMLInputElement; check(i.value.trim()); i.value = ""; }} style={{ marginTop: 12 }}>
      <input name="token" placeholder="Or paste a token to test" size={30} required /><button className="ghost" disabled={busy}>Check</button></form>
    {res && <div className={"res " + (res.ok ? "" : "no")}>{res.ok ? "✓ " : "✕ "}{res.msg}</div>}</div>;
}
