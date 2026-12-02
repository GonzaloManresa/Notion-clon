"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { hasSupabase } from "@/lib/data/source";
import { getSupabase } from "@/lib/data/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!hasSupabase) {
      router.replace("/");
      return;
    }
    const sb = getSupabase();
    sb.auth.getSession().then(({ data }) => data.session && router.replace("/"));
    const { data } = sb.auth.onAuthStateChange((_e, session) => session && router.replace("/"));
    return () => data.subscription.unsubscribe();
  }, [router]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    const { error } = await getSupabase().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/login` },
    });
    if (error) {
      setError(error.message);
      setState("error");
    } else setState("sent");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-side p-6">
      <div className="w-full max-w-[380px] rounded-2xl border border-line bg-white p-8 shadow-[0_8px_40px_rgba(0,0,0,0.05)]">
        <div className="mb-6 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-[13px] font-bold text-white">E</span>
          <span className="text-[16px] font-semibold">Espacio</span>
        </div>

        {state === "sent" ? (
          <>
            <h1 className="text-[20px] font-semibold tracking-[-0.01em]">Revisá tu mail</h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              Te mandamos un link a <b className="text-ink">{email}</b>. Abrilo en este mismo navegador para entrar.
            </p>
            <button onClick={() => setState("idle")} className="mt-6 text-[13px] text-muted hover:text-ink">
              ← Usar otro email
            </button>
          </>
        ) : (
          <form onSubmit={send}>
            <h1 className="text-[20px] font-semibold tracking-[-0.01em]">Entrar al espacio</h1>
            <p className="mt-1 text-[13.5px] text-muted">Te mandamos un link mágico, sin contraseña.</p>
            <label className="label mt-6 block">Email</label>
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vos@mendodata.com"
              className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-[14px] outline-none focus:border-accent"
            />
            {state === "error" && <p className="mt-2 text-[12.5px] text-red-600">{error}</p>}
            <button
              disabled={state === "sending"}
              className="mt-4 h-10 w-full rounded-lg bg-ink text-[14px] font-medium text-white hover:bg-black disabled:opacity-60"
            >
              {state === "sending" ? "Enviando…" : "Mandarme el link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
