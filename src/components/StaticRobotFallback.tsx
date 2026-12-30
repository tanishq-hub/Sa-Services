export function StaticRobotFallback({ portrait = false }: { portrait?: boolean }) {
  return (
    <svg
      viewBox={portrait ? '48 10 144 144' : '0 0 240 260'}
      className={portrait ? 'w-full h-full' : 'w-full h-full p-4'}
      role="img"
      aria-label="SA Services Financial Assistant Robot"
    >
      <ellipse cx="120" cy="236" rx="56" ry="12" fill="rgba(33,33,33,0.1)" />
      <rect x="76" y="136" width="88" height="72" rx="22" fill="#F5F5F5" stroke="#E1E1E1" strokeWidth="2" />
      <rect x="98" y="156" width="44" height="22" rx="8" fill="#212121" />
      <rect x="108" y="164" width="24" height="5" rx="2.5" fill="#6CE3A3" />
      <rect x="52" y="144" width="18" height="46" rx="9" fill="#E8ECEA" stroke="#E1E1E1" strokeWidth="1.5" />
      <rect x="170" y="144" width="18" height="46" rx="9" fill="#E8ECEA" stroke="#E1E1E1" strokeWidth="1.5" />
      <rect x="108" y="118" width="24" height="22" rx="6" fill="#212121" />
      <rect x="64" y="42" width="112" height="82" rx="30" fill="#F5F5F5" stroke="#E1E1E1" strokeWidth="2" />
      <rect x="76" y="58" width="88" height="50" rx="18" fill="#141816" />
      <rect x="94" y="72" width="14" height="22" rx="7" fill="#6CE3A3" />
      <rect x="132" y="72" width="14" height="22" rx="7" fill="#6CE3A3" />
    </svg>
  );
}
