"use client";
import { useState } from "react";
import { btnSmCls } from "./ui";

export function CopiarLink({ caminho, children }: { caminho: string; children: string }) {
  const [aviso, setAviso] = useState("");
  return (
    <button
      type="button"
      className={btnSmCls}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.origin + caminho);
          setAviso("Link copiado");
        } catch {
          setAviso("Não deu para copiar");
        }
        setTimeout(() => setAviso(""), 2500);
      }}
    >
      {aviso || children}
    </button>
  );
}
