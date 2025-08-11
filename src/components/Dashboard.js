import React, { useState, useEffect, Suspense } from 'react';
import { Row, Col, Card, Statistic, Spin, Alert, Button } from 'antd';
import {
  DollarOutlined,
  TeamOutlined,
  RiseOutlined,
  BankOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import Plot from '../lib/PlotlyLazy';
import { fetchDashboardData } from '../services/api';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchDashboardData();
      setDashboardData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="loading-spinner">
        <Spin size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert
        message="Error Loading Dashboard"
        description={error}
        type="error"
        showIcon
        action={
          <Button size="small" onClick={loadDashboardData}>
            Retry
          </Button>
        }
      />
    );
  }

  const { expenditures, fmap, mco_performance, trends } = dashboardData;

  // Prepare data for visualizations
  const serviceData = expenditures?.service_breakdown ? [{
    x: Object.keys(expenditures.service_breakdown),
    y: Object.values(expenditures.service_breakdown),
    type: 'bar',
    marker: { 
      color: ['#1890ff', '#52c41a', '#722ed1', '#fa8c16', '#eb2f96', '#13c2c2']
    }
  }] : [];

  const fmapPieData = fmap ? [{
    values: [fmap.federal_share, fmap.state_share],
    labels: ['Federal Share', 'State Share'],
    type: 'pie',
    marker: {
      colors: ['#52c41a', '#1890ff']
    }
  }] : [];

  const trendsData = trends?.overall_trends ? [{
    x: trends.overall_trends.map(t => t.period_str),
    y: trends.overall_trends.map(t => t.total_cost),
    type: 'scatter',
    mode: 'lines+markers',
    marker: { color: '#1890ff' },
    line: { width: 3 }
  }] : [];

  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 40 }}><Spin /></div>}>
      <div className="dashboard-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: 600 }}>
            Medicaid Analytics Dashboard
          </h1>
          <Button
            icon={<ReloadOutlined />}
            onClick={loadDashboardData}
            type="primary"
          >
            Refresh Data
          </Button>
        </div>

        {/* Key Metrics */}
        <Row gutter={[24, 24]} className="metrics-row">
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Total Expenditure"
                value={expenditures?.total_expenditure || 0}
                precision={0}
                valueStyle={{ color: '#1890ff' }}
                prefix={<DollarOutlined />}
                formatter={(value) => `$${(value / 1000000).toFixed(1)}M`}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Total Members"
                value={expenditures?.total_members || 0}
                precision={0}
                valueStyle={{ color: '#52c41a' }}
                prefix={<TeamOutlined />}
                formatter={(value) => value.toLocaleString()}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Cost Per Member"
                value={expenditures?.avg_cost_per_member || 0}
                precision={0}
                valueStyle={{ color: '#722ed1' }}
                prefix={<RiseOutlined />}
                formatter={(value) => `$${value.toLocaleString()}`}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Federal Funding"
                value={fmap?.federal_share || 0}
                precision={0}
                valueStyle={{ color: '#fa8c16' }}
                prefix={<BankOutlined />}
                formatter={(value) => `$${(value / 1000000).toFixed(1)}M`}
              />
            </Card>
          </Col>
        </Row>

        {/* Visualizations */}
        <Row gutter={[24, 24]}>
          <Col xs={24} lg={12}>
            <Card title="Expenditure by Service Category" className="chart-container">
              {serviceData.length > 0 ? (
                <Plot
                  data={serviceData}
                  layout={{
                    height: 400,
                    margin: { t: 30, r: 30, b: 100, l: 80 },
                    xaxis: { 
                      title: 'Service Category',
                      tickangle: -45
                    },
                    yaxis: { 
                      title: 'Cost ($)',
                      tickformat: '$.2s'
                    },
                    showlegend: false
                  }}
                  config={{ responsive: true, displayModeBar: false }}
                  style={{ width: '100%' }}
                />
              ) : (
                <div style={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  No data available
                </div>
              )}
            </Card>
          </Col>

          <Col xs={24} lg={12}>
            <Card title="FMAP Funding Breakdown" className="chart-container">
              {fmapPieData.length > 0 ? (
                <Plot
                  data={fmapPieData}
                  layout={{
                    height: 400,
                    margin: { t: 50, r: 50, b: 50, l: 50 },
                    showlegend: true,
                    legend: {
                      orientation: "h",
                      yanchor: "bottom",
                      y: -0.3,
                      xanchor: "center",
                      x: 0.5
                    }
                  }}
                  config={{ responsive: true, displayModeBar: false }}
                  style={{ width: '100%' }}
                />
              ) : (
                <div style={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  No FMAP data available
                </div>
              )}
            </Card>
          </Col>

          <Col xs={24}>
            <Card title="Cost Trends Over Time" className="chart-container">
              {trendsData.length > 0 ? (
                <Plot
                  data={trendsData}
                  layout={{
                    height: 400,
                    margin: { t: 30, r: 30, b: 60, l: 80 },
                    xaxis: { 
                      title: 'Time Period',
                      tickangle: -45
                    },
                    yaxis: { 
                      title: 'Total Cost ($)',
                      tickformat: '$.2s'
                    },
                    showlegend: false
                  }}
                  config={{ responsive: true, displayModeBar: false }}
                  style={{ width: '100%' }}
                />
              ) : (
                <div style={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  No trend data available
                </div>
              )}
            </Card>
          </Col>
        </Row>

        {/* MCO Performance Summary */}
        {mco_performance?.mco_performance && mco_performance.mco_performance.length > 0 && (
          <Row gutter={[24, 24]} style={{ marginTop: '2rem' }}>
            <Col xs={24}>
              <Card title="MCO Performance Summary" className="chart-container">
                <Row gutter={[16, 16]}>
                  {mco_performance.mco_performance.slice(0, 5).map((mco, index) => (
                    <Col xs={24} sm={12} lg={8} xl={4} key={mco.mco_name}>
                      <Card size="small" style={{ textAlign: 'center', height: '100%' }}>
                        <Statistic
                          title={mco.mco_name}
                          value={mco.cost_per_member_per_month}
                          precision={0}
                          prefix="$"
                          suffix="/month"
                          valueStyle={{ 
                            color: index === 0 ? '#52c41a' : index === mco_performance.mco_performance.length - 1 ? '#ff4d4f' : '#1890ff',
                            fontSize: '1.1rem'
                          }}
                        />
                        <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: '#666' }}>
                          {mco.total_members.toLocaleString()} members
                        </div>
                        <div style={{ marginTop: '0.25rem', fontSize: '0.7rem', color: '#999' }}>
                          {mco.region} region
                        </div>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </Card>
            </Col>
          </Row>
        )}

        {/* Summary Insights */}
        <Row gutter={[24, 24]} style={{ marginTop: '2rem' }}>
          <Col xs={24}>
            <Card title="Key Insights" className="chart-container">
              <Row gutter={[16, 16]}>
                <Col xs={24} md={8}>
                  <div style={{ padding: '1rem', background: '#f0f9ff', borderRadius: '6px' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#1890ff' }}>Federal Funding</h4>
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>
                      FMAP rate of {((fmap?.fmap_rate || 0.64) * 100).toFixed(0)}% provides 
                      ${((fmap?.federal_share || 0) / 1000000).toFixed(1)}M in federal funding
                    </p>
                  </div>
                </Col>
                <Col xs={24} md={8}>
                  <div style={{ padding: '1rem', background: '#f6ffed', borderRadius: '6px' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#52c41a' }}>Cost Efficiency</h4>
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>
                      Average cost per member: ${(expenditures?.avg_cost_per_member || 0).toLocaleString()} 
                      across all MCOs and services
                    </p>
                  </div>
                </Col>
                <Col xs={24} md={8}>
                  <div style={{ padding: '1rem', background: '#fff7e6', borderRadius: '6px' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#fa8c16' }}>Trend Analysis</h4>
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>
                      {trends?.summary?.trend_direction === 'increasing' ? 'Increasing' : 'Stable'} cost trends 
                      with {trends?.summary?.avg_growth_rate?.toFixed(1) || 0}% average growth rate
                    </p>
                  </div>
                </Col>
              </Row>
            </Card>
          </Col>
        </Row>
      </div>
    </Suspense>
  );
};

export default Dashboard; 