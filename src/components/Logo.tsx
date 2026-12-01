type LogoProps = {
  className?: string;
  strokeWidth?: number;
};

// Logo provisória: "M" dentro de um círculo. Trocar quando a logo oficial estiver pronta.
export function Logo({ className, strokeWidth = 1.1 }: LogoProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path
        d="M7.6 15.6V8.6l4.4 4 4.4-4v7"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
