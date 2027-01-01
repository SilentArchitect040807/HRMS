import React from 'react';
import { PieChart, Pie, Cell } from 'recharts';

export default function ReportChart({ data }) {
  const positive = data.filter(x => x.value > 0);
  return <PieChart width={138} height={138} margin={{top:0,right:0,bottom:0,left:0}} accessibilityLayer>
    <Pie data={positive} dataKey="value" nameKey="name" cx={69} cy={69}
      innerRadius={51} outerRadius={69} startAngle={90} endAngle={-270}
      isAnimationActive={false} stroke="none">
      {positive.map(x => <Cell key={x.name} fill={x.color}/>)}
    </Pie>
  </PieChart>;
}
