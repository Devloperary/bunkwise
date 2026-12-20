export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="8"
        fill="#1A2D26"
        stroke="#6B8077"
        strokeWidth="1.5"
      />
      <path
        d="M6.5 8.5c3.4-1 6.7-.5 9.5 1.6 2.8-2.1 6.1-2.6 9.5-1.6v14c-3.6-1-6.8-.5-9.5 1.6-2.7-2.1-5.9-2.6-9.5-1.6v-14Z"
        fill="#F4F1E6"
      />
      <path d="M16 10v14" stroke="#8FA399" strokeWidth="1.5" />
      <path
        d="m18.9 16.7 2 2 3.6-4"
        stroke="#F2D16B"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
    </svg>
  );
}
