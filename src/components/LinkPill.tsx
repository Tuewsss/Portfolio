/**
 * Texto de link com o efeito do site: ao passar o mouse, uma cápsula aparece em volta e a palavra perde qualidade.
 * Usar dentro de um <a>. O estilo está em globals.css (.pill).
 */
export function LinkPill({ children }: { children: string }) {
  return (
    <span className="pill">
      <span>{children}</span>
    </span>
  );
}

/** Grade com um ponto de 1 px a cada 2 px. */
const GRID = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><pattern id="g" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="1"/></pattern><rect width="100%" height="100%" fill="url(#g)"/></svg>',
)}`;

/**
 * Filtro que troca o texto por quadradinhos de 2 px, usado pelo .pill. Fica uma vez só, no layout.
 * Pega um ponto a cada 2 px e repete a cor dele nos vizinhos.
 */
export function PixelFilter() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
      <filter id="pixelate" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="0.4" result="text" />
        <feImage href={GRID} preserveAspectRatio="none" result="grid" />
        <feComposite in="text" in2="grid" operator="in" result="dot" />
        <feOffset in="dot" dx="1" result="right" />
        <feMerge result="row">
          <feMergeNode in="dot" />
          <feMergeNode in="right" />
        </feMerge>
        <feOffset in="row" dy="1" result="below" />
        <feMerge>
          <feMergeNode in="row" />
          <feMergeNode in="below" />
        </feMerge>
        <feComponentTransfer>
          <feFuncA type="linear" slope="1.8" intercept="-0.2" />
        </feComponentTransfer>
      </filter>
    </svg>
  );
}
