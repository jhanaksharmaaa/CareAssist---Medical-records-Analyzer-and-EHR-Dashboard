import { useEffect, useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { ChartLine, TriangleAlert, HeartPulse, Droplet, Heart, Wind, Thermometer } from 'lucide-react';
import api from '../api/client.js';
import { readingMeta } from '../utils/format.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

const PALETTE = {
  blood_pressure: '#8b5cf6',
  blood_sugar: '#14b8a6',
  heart_rate: '#f59e0b',
  oxygen_saturation: '#10b981',
  temperature: '#ef4444',
};

const TYPE_ICONS = {
  blood_pressure: HeartPulse,
  blood_sugar: Droplet,
  heart_rate: Heart,
  oxygen_saturation: Wind,
  temperature: Thermometer,
};

const SERIES_DEFS = {
  blood_pressure: { systolic: 'Systolic', diastolic: 'Diastolic' },
  blood_sugar: { glucose: 'Glucose' },
  heart_rate: { heartRate: 'Heart Rate' },
  oxygen_saturation: { spo2: 'SpO2' },
  temperature: { temperature: 'Temperature' },
};

export default function TrendChart({ patientId }) {
  const [series, setSeries] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setSeries(null);
    setError(null);
    api
      .get(`/readings/trends/${patientId}`)
      .then((res) => setSeries(res.data.series))
      .catch(() => setError('Could not load trend data'));
  }, [patientId]);

  if (error) return <div className="empty"><div className="empty-art"><TriangleAlert /></div><p>{error}</p></div>;
  if (!series) return <div className="empty"><div className="empty-art spin"><ChartLine /></div><p>Loading trends…</p></div>;

  const types = Object.keys(series).filter((t) => series[t].length >= 2);
  if (types.length === 0) {
    return (
      <div className="empty">
        <div className="empty-art"><ChartLine /></div>
        <p>Add at least 2 readings of the same type to see trends.</p>
      </div>
    );
  }

  return (
    <div className="grid" style={{ gap: 18, gridTemplateColumns: types.length > 1 ? '1fr 1fr' : '1fr' }}>
      {types.map((type) => {
        const data = series[type];
        const meta = readingMeta(type);
        const defs = SERIES_DEFS[type];
        const color = PALETTE[type] || '#8b5cf6';
        const Icon = TYPE_ICONS[type] || ChartLine;

        const chartData = {
          labels: data.map((d) =>
            new Date(d.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
          ),
          datasets: Object.entries(defs).map(([key, label], i) => ({
            label,
            data: data.map((d) => d[key]),
            borderColor: i === 0 ? color : '#14b8a6',
            backgroundColor: i === 0 ? `${color}14` : '#14b8a614',
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: i === 0 ? color : '#14b8a6',
            borderWidth: 2,
          })),
        };

        const options = {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: '#64748b', font: { size: 11 } } },
            tooltip: { backgroundColor: '#fff', borderColor: '#e2e8f0', borderWidth: 1, titleColor: '#0f172a', bodyColor: '#334155' },
          },
          scales: {
            x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: '#f1f5f9' } },
            y: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: '#f1f5f9' } },
          },
        };

        return (
          <div className="card card-pad" key={type}>
            <h4 className="fw-700 mb-12" style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon size={16} style={{ color: 'var(--primary)' }} />
              {meta.label} trends
            </h4>
            <div className="chart-wrap">
              <Line data={chartData} options={options} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
