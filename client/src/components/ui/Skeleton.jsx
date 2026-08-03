export function SkeletonLine({ width = '100%', style }) {
  return <div className="skeleton skel-line" style={{ width, ...style }} />;
}

export function SkeletonBlock({ height = 120, style }) {
  return <div className="skeleton skel-block" style={{ height, ...style }} />;
}

export function SkeletonCard({ lines = 4 }) {
  return (
    <div className="card card-pad">
      <SkeletonLine width="40%" />
      <div style={{ marginTop: 18 }}>
        {Array.from({ length: lines }).map((_, i) => (
          <SkeletonLine key={i} width={`${Math.max(50, 95 - i * 12)}%`} />
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div>
      <div className="stat-grid">
        {[0, 1, 2, 3].map((i) => (
          <div className="card card-pad" key={i}>
            <SkeletonLine width="30%" />
            <div style={{ marginTop: 14 }}><SkeletonLine width="55%" /></div>
          </div>
        ))}
      </div>
      <div className="grid grid-2 gap-16" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
        <SkeletonCard lines={5} />
        <SkeletonCard lines={4} />
      </div>
      <div style={{ marginTop: 20 }}>
        <SkeletonBlock height={220} />
      </div>
    </div>
  );
}
