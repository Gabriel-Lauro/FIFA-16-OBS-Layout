import Link from "next/link";
import { redirect } from "next/navigation";
import { btnCls, btnGhostCls, h1Cls, inputCls } from "@/components/ui";
import { getAuthUser, loginDeTeste } from "@/lib/player";
import { BASE } from "@/lib/caminho";
import { entrarTeste } from "../actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  if (await getAuthUser()) redirect("/");
  const { erro } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-md px-5 py-16 sm:py-24">
      <h1 className={h1Cls}>Entre para participar</h1>
      <p className="mb-8 mt-2 text-muted">Sua foto do Discord vira o rosto do seu boneco no sorteio.</p>
      {erro && (
        <p role="alert" className="mb-4 text-sm text-danger">
          O login não foi concluído. Tente de novo.
        </p>
      )}
      {loginDeTeste() ? (
        <form action={entrarTeste} className="flex gap-3">
          <input name="n" type="number" min={1} max={999} defaultValue={1} aria-label="Número do usuário de teste" className={inputCls} />
          <button className={`${btnGhostCls} shrink-0`}>Entrar (teste)</button>
        </form>
      ) : (
        <a href={`${BASE}/auth/login`} className={`${btnCls} w-full`}>
          Entrar com o Discord
        </a>
      )}
      <Link href="/" className="mt-6 inline-block text-sm text-muted underline underline-offset-2 hover:text-fg">
        Voltar
      </Link>
    </main>
  );
}
