import React, { useState, useEffect, Suspense } from 'react';
import { Card, Row, Col, Select, DatePicker, Button, Spin, Alert, Typography } from 'antd';
import { BarChartOutlined, LineChartOutlined, PieChartOutlined } from '@ant-design/icons';
import Plot from '../lib/PlotlyLazy';
import { 
  fetchAnalytics, 
  fetchMCOPerformance, 
  fetchCostTrends,
  submitNaturalQuery 
} from '../services/api';

const { Title, Paragraph } = Typography;
const { RangePicker } = DatePicker;

const Analytics = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expenditureData, setExpenditureData] = useState(null);
  const [mcoData, setMCOData] = useState(null);
  const [costTrends, setCostTrends] = useState(null);
  const [dateRange, setDateRange] = useState(null);
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [selectedService, setSelectedService] = useState('all');

  useEffect(() => {
    loadAnalytics();
  }, [dateRange, selectedRegion, selectedService]);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch expenditure analysis
      const params = {
        ...(dateRange?.length === 2 && {
          start_date: dateRange[0].format('YYYY-MM-DD'),
          end_date: dateRange[1].format('YYYY-MM-DD')
        }),
        ...(selectedRegion !== 'all' && { region: selectedRegion }),
        ...(selectedService !== 'all' && { service: selectedService })
      };

      const [expenditures, mcoPerf, trends] = await Promise.all([
        fetchAnalytics(params),
        fetchMCOPerformance(),
        fetchCostTrends(params)
      ]);

      setExpenditureData(expenditures);
      setMCOData(mcoPerf);
      setCostTrends(trends);
    } catch (err) {
      setError(err.message || 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const renderExpenditureCharts = () => {
    if (!expenditureData) return null;

    return (
      <Row gutter={[16, 16]}>
        <Col span={12}>
          <Card title={<><BarChartOutlined /> Service Breakdown</> }>
            <Plot
              data={[{
                type: 'bar',
                x: Object.keys(expenditureData.service_breakdown),
                y: Object.values(expenditureData.service_breakdown),
                marker: { color: '#1890ff' }
              }]}
              layout={{
                height: 400,
                margin: { t: 30 },
                xaxis: { title: 'Service Category' },
                yaxis: { title: 'Total Cost ($)' }
              }}
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card title={<><PieChartOutlined /> Regional Distribution</> }>
            <Plot
              data={[{
                type: 'pie',
                labels: Object.keys(expenditureData.regional_breakdown),
                values: Object.values(expenditureData.regional_breakdown),
                hole: 0.4
              }]}
              layout={{
                height: 400,
                margin: { t: 30 }
              }}
            />
          </Card>
        </Col>
      </Row>
    );
  };

  const renderMCOPerformance = () => {
    if (!mcoData) return null;

    return (
      <Card title={<><BarChartOutlined /> MCO Performance</>} style={{ marginTop: 16 }}>
        <Plot
          data={[{
            type: 'bar',
            x: mcoData.map(mco => mco.name),
            y: mcoData.map(mco => mco.cost_per_member),
            marker: { color: '#52c41a' }
          }]}
          layout={{
            height: 400,
            margin: { t: 30 },
            xaxis: { title: 'MCO' },
            yaxis: { title: 'Cost per Member ($)' }
          }}
        />
      </Card>
    );
  };

  const renderCostTrends = () => {
    if (!costTrends) return null;

    return (
      <Card title={<><LineChartOutlined /> Cost Trends</>} style={{ marginTop: 16 }}>
        <Plot
          data={[{
            type: 'scatter',
            mode: 'lines+markers',
            x: costTrends.dates,
            y: costTrends.values,
            marker: { color: '#722ed1' }
          }]}
          layout={{
            height: 400,
            margin: { t: 30 },
            xaxis: { title: 'Date' },
            yaxis: { title: 'Total Cost ($)' }
          }}
        />
      </Card>
    );
  };

  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 40 }}><Spin /></div>}>
      <div style={{ padding: 24 }}>
        <Title level={2}><BarChartOutlined /> Analytics Dashboard</Title>
        <Paragraph>
          Analyze Medicaid expenditure patterns, MCO performance, and cost trends.
        </Paragraph>

        <Card style={{ marginBottom: 16 }}>
          <Row gutter={16} align="middle">
            <Col>
              <RangePicker
                onChange={setDateRange}
                style={{ marginRight: 16 }}
              />
            </Col>
            <Col>
              <Select
                value={selectedRegion}
                onChange={setSelectedRegion}
                style={{ width: 120, marginRight: 16 }}
                options={[
                  { value: 'all', label: 'All Regions' },
                  { value: 'North', label: 'North' },
                  { value: 'South', label: 'South' },
                  { value: 'East', label: 'East' },
                  { value: 'West', label: 'West' }
                ]}
              />
            </Col>
            <Col>
              <Select
                value={selectedService}
                onChange={setSelectedService}
                style={{ width: 150, marginRight: 16 }}
                options={[
                  { value: 'all', label: 'All Services' },
                  { value: 'Hospital', label: 'Hospital' },
                  { value: 'Pharmacy', label: 'Pharmacy' },
                  { value: 'Outpatient', label: 'Outpatient' },
                  { value: 'Emergency', label: 'Emergency' }
                ]}
              />
            </Col>
            <Col>
              <Button type="primary" onClick={loadAnalytics}>
                Refresh
              </Button>
            </Col>
          </Row>
        </Card>

        {error && (
          <Alert
            message="Error"
            description={error}
            type="error"
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '50px 0' }}>
            <Spin size="large" />
            <p>Loading analytics data...</p>
          </div>
        ) : (
          <>
            {renderExpenditureCharts()}
            {renderMCOPerformance()}
            {renderCostTrends()}
          </>
        )}
      </div>
    </Suspense>
  );
};

export default Analytics; 