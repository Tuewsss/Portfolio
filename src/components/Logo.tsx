import { CUBE, WORDMARK } from "./brandPaths";

type LogoProps = {
  className?: string;
};

/**
 * Logo: cubo com um "M" em cada face. Cada face tem data-part (top, left, right)
 * para quem quiser animar uma por uma pelo CSS. A cor vem do currentColor.
 */
export function Logo({ className }: LogoProps) {
  return (
    <svg
      className={className}
      viewBox={`${CUBE.x} ${CUBE.y} ${CUBE.width} ${CUBE.height}`}
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
    >
      <path data-part="top" d={CUBE.top} />
      <path data-part="left" d={CUBE.left} />
      <path data-part="right" d={CUBE.right} />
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
