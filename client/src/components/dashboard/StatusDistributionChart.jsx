import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { APPLICATION_STATUSES, STATUS_CHART_COLORS } from '../../utils/constants';

export default function StatusDistributionChart({ stats }) {
  const data = APPLICATION_STATUSES.map((status) => ({
    name: status,
    value: stats[status.toLowerCase()] ?? 0,
  })).filter((item) => item.value > 0);

  const summary = data.map((item) => `${item.name}: ${item.value}`).join(', ');

  return (
    <div role="img" aria-label={`Applications by status. ${summary}`} className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={2}>
            {data.map((item) => (
              <Cell key={item.name} fill={STATUS_CHART_COLORS[item.name]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend verticalAlign="bottom" iconType="circle" />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
