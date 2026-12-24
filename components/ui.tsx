"use client";
import { useActionState, useEffect, useState } from "react"; import { useFormStatus } from "react-dom"; import Link from "next/link"; import { usePathname } from "next/navigation";
export const toast = (msg: string, ok = true) => window.dispatchEvent(new CustomEvent("toast", { detail: { msg, ok } }));
export function Toaster() {
  const [t, setT] = useState<{ id: number; msg: string; ok: boolean }[]>([]);
  useEffect(() => { const h = (e: any) => { const id = Math.random(); setT(x => [...x, { id, ...e.detail }]); setTimeout(() => setT(x => x.filter(y => y.id !== id)), 4500); };
    window.addEventListener("toast", h); return () => window.removeEventListener("toast", h); }, []);
  return <div className="toasts" aria-live="polite">{t.map(x => <div key={x.id} className={"toast " + (x.ok ? "" : "no")}>{x.msg}</div>)}</div>;
}
export function Btn({ children, className, ...p }: any) { const { pending } = useFormStatus(); return <button {...p} className={className} disabled={pending || p.disabled}>{pending ? "Working…" : children}</button>; }
export function F({ action, children, confirm, className, inline }: { action: (f: FormData) => Promise<any>; children: React.ReactNode; confirm?: string; className?: string; inline?: boolean }) {
  const [st, act] = useActionState(async (_: any, fd: FormData) => { const r = await action(fd); return r ? { ...r, k: Math.random() } : null; }, null as any);
  useEffect(() => { if (st) toast(st.msg, st.ok); }, [st]);
  return <form className={className} style={inline ? { display: "inline" } : undefined} action={(fd: FormData) => { if (confirm && !window.confirm(confirm)) return; act(fd); }}>{children}</form>;
}
export function Nav({ items, pending }: { items: { href: string; label: string; icon: string; section?: string }[]; pending: number }) {
  const path = usePathname(); let sec = "";
  return <nav className="nav">{items.map(i => { const on = path === i.href || (i.href !== "/home" && i.href !== "/admin" && path.startsWith(i.href));
    const h = i.section && i.section !== sec ? (sec = i.section, <div className="sec" key={"s" + i.section}>{i.section}</div>) : null;
    return <span key={i.href} style={{ display: "contents" }}>{h}<Link href={i.href} className={"nl" + (on ? " on" : "")}><span className="ic">{i.icon}</span><span>{i.label}</span>
      {i.href === "/admin/payments" && pending > 0 && <em className="badge">{pending}</em>}</Link></span>; })}</nav>;
}
