import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { btnCls, h1Cls, inputCls } from "@/components/ui";
import { isAdmin } from "@/lib/sessao";
import { adminLogin } from "../actions";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ para?: string }> }) {
  const cerimonia = (await searchParams).para === "cerimonia";
  if (await isAdmin()) redirect(cerimonia ? "/cerimonia" : "/admin");
  return (
    <main className="mx-auto w-full max-w-md px-5 py-16 sm:py-24">
      <h1 className={`${h1Cls} mb-6`}>{cerimonia ? "Entrar na cerimônia" : "Admin da Copa"}</h1>
      <ActionForm action={adminLogin}>
        {cerimonia && <input type="hidden" name="para" value="cerimonia" />}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="senha" className="text-sm font-medium">
            Senha do admin
          </label>
          <input id="senha" name="password" type="password" className={inputCls} autoComplete="current-password" autoFocus required />
        </div>
        <button className={btnCls}>Entrar</button>
      </ActionForm>
    </main>
  );
}
