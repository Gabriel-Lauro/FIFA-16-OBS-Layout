import { BASE } from "@/lib/caminho";

export function Bandeira({ arq, className = "h-6 w-9" }: { arq: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${BASE}/bandeiras/${arq}.png`} alt="" className={`${className} shrink-0 rounded-sm object-cover`} />;
}
