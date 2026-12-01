import { MONO, WORDMARK } from "./brandPaths";

type LogoProps = {
  className?: string;
};

// "MM" centralizado no círculo: 50 de largura num quadro de 100.
const S = 50 / MONO.width;
const MONO_TRANSFORM = `translate(${50 - 25 - MONO.x * S} ${50 - (MONO.height * S) / 2}) scale(${S})`;

/**
 * Logo: "MM" dentro de um anel, com um arco azul.
 * As partes têm data-part (ring, arc, mono) para quem quiser animar cada uma pelo CSS.
 */
export function Logo({ className }: LogoProps) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <circle data-part="ring" cx="50" cy="50" r="46" stroke="currentColor" strokeOpacity={0.3} strokeWidth={2.4} />
      <circle
        data-part="arc"
        cx="50"
        cy="50"
        r="46"
        stroke="var(--logo-arc, #3d7bff)"
        strokeWidth={3.4}
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="17 83"
      />
      {/* O contorno engrossa um pouco a letra, que é fina demais em tamanho pequeno. */}
      <path
        data-part="mono"
        d={MONO.d}
        transform={MONO_TRANSFORM}
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={24}
        strokeLinejoin="miter"
      />
    </svg>
  );
}

/** "MATEUS MENDES" na fonte da logo. A altura vem do CSS; a largura acompanha. */
export function Wordmark({ className }: LogoProps) {
  return (
    <svg
      className={className}
      viewBox={`${WORDMARK.x} 0 ${WORDMARK.width} ${WORDMARK.height}`}
      fill="currentColor"
      role="img"
      aria-label="Mateus Mendes"
    >
      <path d={WORDMARK.d} />
    </svg>
  );
}
