import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import PortalLayout, { AuthLayout } from './PortalLayout.jsx';
import EmployeeDashboard from '../dashboards/EmployeeDashboard.jsx';
import ManagerDashboard from '../dashboards/ManagerDashboard.jsx';
import HRDashboard from '../dashboards/HRDashboard.jsx';
import ReportChart from './ReportChart.jsx';

let root, revision = 0;
const chartRoots = [];
const dashboards = { Employee: EmployeeDashboard, Manager: ManagerDashboard, HR: HRDashboard };

export function unmountReportCharts() {
  for (const [root, element] of chartRoots.splice(0)) {
    root.unmount();
    element.closest('.report-donut')?.classList.remove('recharts-enabled');
  }
}
export function mountReportCharts() {
  for (const element of document.querySelectorAll('[data-chart-distribution]')) {
    try {
      const data = JSON.parse(element.dataset.chartDistribution);
      if (!data.some(item => item.value > 0)) continue;
      const chartRoot = createRoot(element);
      chartRoots.push([chartRoot, element]);
      element.closest('.report-donut')?.classList.add('recharts-enabled');
      flushSync(() => chartRoot.render(<ReportChart data={data}/>));
    } catch (error) {
      console.warn('Chart rendering was skipped; existing distribution stays available.', error);
      element.closest('.report-donut')?.classList.remove('recharts-enabled');
    }
  }
}
export function renderPortal({ authHtml, dashboardModel, ...props }) {
  unmountReportCharts();
  root ||= createRoot(document.getElementById('app'));
  const Dashboard = dashboards[props.role] || EmployeeDashboard;
  // Force a fresh view after actions, retaining v28's expected DOM lifecycle.
  // Camera is stopped by the workflow controller before each render.
  flushSync(() => root.render(authHtml !== undefined
    ? <AuthLayout key={++revision} html={authHtml}/>
    : <PortalLayout key={++revision} {...props}
        dashboard={dashboardModel ? <Dashboard model={dashboardModel}/> : null} />));
  mountReportCharts();
}
