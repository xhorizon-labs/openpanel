import { describe, expect, it } from 'bun:test';
import { toStatement } from '@openpanel/db/src/clickhouse/sql';
import {
  projectCardChartQuery,
  projectCardMetricsQuery,
  projectCardRevenueChartQuery,
  projectCardRevenueMetricsQuery,
} from './sql';

describe('projectCard revenue queries', () => {
  const projectId = 'aigreetingvideo';

  it('zeros out session-table revenue in chart and metrics queries', () => {
    const chart = toStatement(projectCardChartQuery(projectId));
    const metrics = toStatement(projectCardMetricsQuery(projectId));

    expect(chart.query).toContain('toFloat64(0) as revenue');
    expect(chart.query).not.toContain('sum(revenue * sign)');
    expect(metrics.query).toContain('toFloat64(0) as revenue');
    expect(metrics.query).not.toContain('sum(revenue * sign)');
  });

  it('reads daily and rolling revenue from events matching Overview', () => {
    const chart = toStatement(projectCardRevenueChartQuery(projectId));
    const metrics = toStatement(projectCardRevenueMetricsQuery(projectId));

    for (const rendered of [chart, metrics]) {
      expect(rendered.query).toContain('FROM events');
      expect(rendered.query).toContain("name = 'revenue'");
      expect(rendered.query).toContain('revenue > 0');
      expect(rendered.query).toContain('sum(revenue) as total_revenue');
      expect(Object.values(rendered.query_params)).toContain(projectId);
    }
    expect(chart.query).toContain('toStartOfDay(created_at) as date');
    expect(chart.query).toContain("interval '3 month'");
    expect(metrics.query).toContain('toIntervalMonth(6)');
  });
});
