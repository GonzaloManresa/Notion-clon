"use client";

import { useEffect, useRef, useState } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** Cierra al hacer click afuera o apretar Escape. */
export function useDismiss<T extends HTMLElement>(open: boolean, onClose: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  return ref;
}

export type MenuItem = { label: string; icon?: React.ReactNode; onClick: () => void; danger?: boolean };

export function Menu({
  trigger,
  items,
  align = "left",
}: {
  trigger: (toggle: () => void) => React.ReactNode;
  items: MenuItem[];
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss<HTMLDivElement>(open, () => setOpen(false));
  return (
    <div ref={ref} className="relative">
      {trigger(() => setOpen((o) => !o))}
      {open && (
        <div
          className={cx(
            "absolute z-50 mt-1 min-w-[190px] rounded-lg border border-line bg-white p-1 shadow-[0_8px_30px_rgba(0,0,0,0.08)]",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {items.map((it) => (
            <button
              key={it.label}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                it.onClick();
              }}
              className={cx(
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-hover",
                it.danger ? "text-red-600" : "text-ink",
              )}
            >
              <span className="flex w-4 justify-center text-muted">{it.icon}</span>
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Modal({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const ref = useDismiss<HTMLDivElement>(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/20 pt-[14vh] backdrop-blur-[1px]">
      <div
        ref={ref}
        className="w-full max-w-[560px] overflow-hidden rounded-xl border border-line bg-white shadow-[0_20px_60px_rgba(0,0,0,0.15)]"
      >
        {children}
      </div>
    </div>
  );
}

export const EMOJIS =
  "📄 📝 📌 📎 📁 🗂️ 📊 📈 📉 🧮 💡 🎯 🚀 ✅ 🔥 ⭐ 💬 📣 🤝 💼 🏢 🏭 🧾 💰 💳 🛒 📦 🚚 🗓️ ⏰ 🧠 🛠️ ⚙️ 🔧 🧪 🔒 🌐 💻 📱 🖥️ 🎨 ✏️ 📚 🎓 🏆 ❤️ 🌱 ☕ 🍷 🍇 ❄️ ☀️ 🌎 🧭 ✈️ 🏖️ 🏠 👋 👥 🙌".split(
    " ",
  );

export function EmojiPicker({ onPick, onClear }: { onPick: (e: string) => void; onClear?: () => void }) {
  return (
    <div className="w-[292px] rounded-lg border border-line bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
      <div className="mb-1 flex items-center justify-between px-1">
        <span className="label">Ícono</span>
        {onClear && (
          <button onClick={onClear} className="text-[12px] text-muted hover:text-ink">
            Quitar
          </button>
        )}
      </div>
      <div className="grid grid-cols-8 gap-0.5">
        {EMOJIS.map((e) => (
          <button key={e} onClick={() => onPick(e)} className="rounded-md p-1 text-[20px] leading-none hover:bg-hover">
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Avatar({ name, size = 20 }: { name?: string; size?: number }) {
  const initial = (name ?? "?").trim().charAt(0).toUpperCase();
  const palette = ["#f5e6cc", "#e3ecf7", "#e6f1e4", "#f3e3ef", "#ece7f8"];
  const bg = palette[(name ?? "").length % palette.length];
  return (
    <span
      title={name}
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-ink/70"
      style={{ width: size, height: size, fontSize: size * 0.48, background: bg }}
    >
      {initial}
    </span>
  );
}
