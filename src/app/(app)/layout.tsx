"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu as MenuIcon } from "lucide-react";
import { StoreProvider, useStore } from "@/lib/store";
import { hasSupabase } from "@/lib/data/source";
import { getSupabase, isMember } from "@/lib/data/supabase";
import { Sidebar } from "@/components/Sidebar";
import { CommandMenu } from "@/components/CommandMenu";
import { cx } from "@/components/ui";

type Gate = "checking" | "ok" | "no-access";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [gate, setGate] = useState<Gate>(hasSupabase ? "checking" : "ok");

  useEffect(() => {
    if (!hasSupabase) return;
    (async () => {
      const { data } = await getSupabase().auth.getSession();
      if (!data.session) return router.replace("/login");
      setGate((await isMember()) ? "ok" : "no-access");
    })();
  }, [router]);

  if (gate === "checking") return <div className="p-8 text-[13px] text-faint">Cargando…</div>;
  if (gate === "no-access") return <NoAccess />;

  return (
    <StoreProvider>
      <Shell>{children}</Shell>
    </StoreProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const store = useStore();
  const pathname = usePathname();
  const [search, setSearch] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => setMobileNav(false), [pathname]);

  if (!store.ready) {
    return (
      <div className="flex h-screen">
        <div className="hidden w-[248px] border-r border-line bg-side md:block" />
        <div className="p-8 text-[13px] text-faint">Cargando espacio…</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <div
        className={cx(
          "fixed inset-y-0 left-0 z-40 transition-transform md:static md:translate-x-0",
          mobileNav ? "translate-x-0 shadow-xl" : "-translate-x-full",
        )}
      >
        <Sidebar onSearch={() => setSearch(true)} />
      </div>
      {mobileNav && <div className="fixed inset-0 z-30 bg-black/20 md:hidden" onClick={() => setMobileNav(false)} />}
      <main className="relative min-w-0 flex-1">
        <button
          aria-label="Abrir menú"
          onClick={() => setMobileNav(true)}
          className="absolute left-2 top-2 z-20 rounded-md p-1.5 text-muted hover:bg-hover md:hidden"
        >
          <MenuIcon size={18} />
        </button>
        {children}
      </main>
      <CommandMenu open={search} setOpen={setSearch} />
    </div>
  );
}

function NoAccess() {
  return (
    <div className="flex h-screen items-center justify-center p-6">
      <div className="max-w-sm text-center">
        <div className="mb-3 text-[32px]">🔒</div>
        <h1 className="text-[18px] font-semibold">No tenés acceso a este espacio</h1>
        <p className="mt-2 text-[13.5px] text-muted">
          Pedile al administrador que agregue tu email a la lista de miembros.
        </p>
        <button
          onClick={async () => {
            await getSupabase().auth.signOut();
            window.location.href = "/login";
          }}
          className="mt-5 rounded-md border border-line px-3 py-1.5 text-[13px] hover:bg-hover"
        >
          Usar otro email
        </button>
      </div>
    </div>
  );
}
