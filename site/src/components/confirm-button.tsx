"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { btnDangerCls } from "./ui";

/** Ação destrutiva: o primeiro clique pede confirmação, o segundo envia. */
export function ConfirmButton({
  children,
  confirmText = "Confirmar?",
}: {
  children: ReactNode;
  confirmText?: string;
}) {
  const { pending } = useFormStatus();
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <button
      type="submit"
      disabled={pending}
      className={btnDangerCls}
      onClick={(e) => {
        if (!armed) {
          e.preventDefault();
          setArmed(true);
        }
      }}
      onBlur={() => setArmed(false)}
    >
      {pending ? "Aguarde..." : armed ? confirmText : children}
    </button>
  );
}
