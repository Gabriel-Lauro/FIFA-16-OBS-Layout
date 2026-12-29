import { BASE } from "@/lib/caminho";

/** Foto do Discord de quem é gente; carinha de robô para os bots. */
export function Avatar({ playerId, className = "h-9 w-9" }: { playerId: string | null; className?: string }) {
  if (!playerId)
    return (
      <span aria-hidden className={`${className} grid shrink-0 place-items-center rounded-full bg-line`}>
        <svg viewBox="0 0 24 24" className="h-3/5 w-3/5 fill-none stroke-muted" strokeWidth="2">
          <rect x="3" y="8" width="18" height="11" rx="3" />
          <path d="M12 8V4M8.5 12v3M15.5 12v3" />
        </svg>
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${BASE}/api/avatar/${playerId}`} alt="" loading="lazy" className={`${className} shrink-0 rounded-full bg-line object-cover`} />;
}
