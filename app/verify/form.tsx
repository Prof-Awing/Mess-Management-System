"use client"; import { useActionState } from "react"; import { verifyToken } from "../actions";
export default function F() {
  const [msg, act, pending] = useActionState(verifyToken, "");
  return <form action={act}><input name="token" placeholder="Token" size={32} required /><button disabled={pending}>Verify</button>
    {msg && <p className={msg.startsWith("REJ") ? "bad" : ""}><b>{msg}</b></p>}</form>;
}
