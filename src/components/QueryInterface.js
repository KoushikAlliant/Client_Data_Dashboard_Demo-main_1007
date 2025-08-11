import React, { useState, Suspense } from 'react';
import { Card, Input, Button, Alert, Spin, Typography, Row, Col, Tag } from 'antd';
import { SendOutlined, QuestionCircleOutlined, BulbOutlined } from '@ant-design/icons';
import Plot from '../lib/PlotlyLazy';
import { submitNaturalQuery } from '../services/api';

const { TextArea } = Input;
const { Title, Paragraph } = Typography;

const QueryInterface = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const demoQueries = [
    "Show me FMAP trends for Q1 2025",
    "Which MCO had the highest cost per member last year?",
    "Forecast next quarter's Medicaid expenditures",
    "What are the total expenditures by service category?",
    "How much federal funding did we receive this year?",
    "Compare MCO performance across regions"
  ];

  const handleSubmit = async () => {
    if (!query.trim()) return;

    try {
      setLoading(true);
      setError(null);
      const response = await submitNaturalQuery(query);
      setResult(response);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoQuery = (demoQuery) => {
    setQuery(demoQuery);
  };

  const renderResult = () => {
    if (!result) return null;

    const { query_type, result: data, interpretation } = result;

    return (
      <Card title="Query Results" style={{ marginTop: '1rem' }}>
        <Alert
          message="Query Interpretation"
          description={interpretation}
          type="info"
          showIcon
          style={{ marginBottom: '1rem' }}
        />

        {query_type === 'fmap_analysis' && data && (
          <div>
            <Row gutter={[16, 16]}>
              <Col xs={24} md={8}>
                <Card size="small">
                  <Title level={4} style={{ margin: 0 }}>
                    ${(data.total_expenditure / 1000000).toFixed(1)}M
                  </Title>
                  <Paragraph style={{ margin: 0, color: '#666' }}>
                    Total Expenditure
                  </Paragraph>
                </Card>
              </Col>
              <Col xs={24} md={8}>
                <Card size="small">
                  <Title level={4} style={{ margin: 0, color: '#52c41a' }}>
                    ${(data.federal_share / 1000000).toFixed(1)}M
                  </Title>
                  <Paragraph style={{ margin: 0, color: '#666' }}>
                    Federal Share ({(data.fmap_rate * 100).toFixed(0)}%)
                  </Paragraph>
                </Card>
              </Col>
              <Col xs={24} md={8}>
                <Card size="small">
                  <Title level={4} style={{ margin: 0, color: '#1890ff' }}>
                    ${(data.state_share / 1000000).toFixed(1)}M
                  </Title>
                  <Paragraph style={{ margin: 0, color: '#666' }}>
                    State Share
                  </Paragraph>
                </Card>
              </Col>
            </Row>

            {data.monthly_breakdown && (
              <div style={{ marginTop: '2rem' }}>
                <Title level={5}>Monthly FMAP Breakdown</Title>
                <Plot
                  data={[
                    {
                      x: Object.keys(data.monthly_breakdown),
                      y: Object.values(data.monthly_breakdown).map(m => m.federal),
                      name: 'Federal Share',
                      type: 'bar',
                      marker: { color: '#52c41a' }
                    },
                    {
                      x: Object.keys(data.monthly_breakdown),
                      y: Object.values(data.monthly_breakdown).map(m => m.state),
                      name: 'State Share',
                      type: 'bar',
                      marker: { color: '#1890ff' }
                    }
                  ]}
                  layout={{
                    height: 400,
                    barmode: 'stack',
                    title: 'Monthly FMAP Distribution',
                    xaxis: { title: 'Month' },
                    yaxis: { title: 'Cost ($)' }
                  }}
                  config={{ responsive: true, displayModeBar: false }}
                  style={{ width: '100%' }}
                />
              </div>
            )}
          </div>
        )}

        {query_type === 'mco_performance' && data?.mco_performance && (
          <div>
            {query_type === 'mco_highest_cost' ? (
              <Card size="small" style={{ backgroundColor: '#fff2f0' }}>
                <Title level={4} style={{ margin: 0, color: '#ff4d4f' }}>
                  {data.mco_name}
                </Title>
                <Paragraph style={{ margin: '0.5rem 0 0 0' }}>
                  Highest cost per member: ${data.cost_per_member_per_month.toFixed(0)}/month
                </Paragraph>
                <Paragraph style={{ margin: 0, color: '#666' }}>
                  Region: {data.region} | Members: {data.total_members.toLocaleString()}
                </Paragraph>
              </Card>
            ) : (
              <Row gutter={[16, 16]}>
                {data.mco_performance.slice(0, 6).map((mco, index) => (
                  <Col xs={24} sm={12} lg={8} key={mco.mco_name}>
                    <Card 
                      size="small" 
                      style={{ 
                        backgroundColor: index === 0 ? '#f6ffed' : 
                                       index === data.mco_performance.length - 1 ? '#fff2f0' : 'white'
                      }}
                    >
                      <Title level={5} style={{ margin: 0 }}>
                        {mco.mco_name}
                        {index === 0 && <Tag color="green" style={{ marginLeft: '0.5rem' }}>Best</Tag>}
                        {index === data.mco_performance.length - 1 && <Tag color="red" style={{ marginLeft: '0.5rem' }}>Highest Cost</Tag>}
                      </Title>
                      <Paragraph style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600 }}>
                        ${mco.cost_per_member_per_month.toFixed(0)}/member/month
                      </Paragraph>
                      <Paragraph style={{ margin: 0, color: '#666' }}>
                        {mco.region} | {mco.total_members.toLocaleString()} members
                      </Paragraph>
                    </Card>
                  </Col>
                ))}
              </Row>
            )}
          </div>
        )}

        {query_type === 'forecast' && data?.forecasts && (
          <div>
            <Row gutter={[16, 16]} style={{ marginBottom: '1rem' }}>
              <Col xs={24} md={12}>
                <Card size="small">
                  <Title level={5} style={{ margin: 0 }}>Model Type</Title>
                  <Paragraph style={{ margin: 0 }}>{data.model_type}</Paragraph>
                </Card>
              </Col>
              <Col xs={24} md={12}>
                <Card size="small">
                  <Title level={5} style={{ margin: 0 }}>Trend Direction</Title>
                  <Paragraph style={{ margin: 0, color: data.model_accuracy?.trend === 'increasing' ? '#ff4d4f' : '#52c41a' }}>
                    {data.model_accuracy?.trend || 'stable'}
                  </Paragraph>
                </Card>
              </Col>
            </Row>

            <Plot
              data={[
                {
                  x: data.forecasts.map(f => f.period),
                  y: data.forecasts.map(f => f.forecasted_cost),
                  type: 'scatter',
                  mode: 'lines+markers',
                  name: 'Forecast',
                  marker: { color: '#1890ff' },
                  line: { width: 3 }
                },
                {
                  x: data.forecasts.map(f => f.period),
                  y: data.forecasts.map(f => f.upper_bound),
                  type: 'scatter',
                  mode: 'lines',
                  name: 'Upper Bound',
                  line: { dash: 'dash', color: '#ff7875' },
                  showlegend: false
                },
                {
                  x: data.forecasts.map(f => f.period),
                  y: data.forecasts.map(f => f.lower_bound),
                  type: 'scatter',
                  mode: 'lines',
                  name: 'Lower Bound',
                  line: { dash: 'dash', color: '#ff7875' },
                  fill: 'tonexty',
                  fillcolor: 'rgba(255, 120, 117, 0.2)'
                }
              ]}
              layout={{
                height: 400,
                title: 'Expenditure Forecast',
                xaxis: { title: 'Period' },
                yaxis: { title: 'Forecasted Cost ($)' }
              }}
              config={{ responsive: true, displayModeBar: false }}
              style={{ width: '100%' }}
            />
          </div>
        )}

        {query_type === 'expenditure_analysis' && data && (
          <div>
            <Row gutter={[16, 16]} style={{ marginBottom: '1rem' }}>
              <Col xs={24} sm={8}>
                <Card size="small">
                  <Title level={5} style={{ margin: 0 }}>
                    ${(data.total_expenditure / 1000000).toFixed(1)}M
                  </Title>
                  <Paragraph style={{ margin: 0, color: '#666' }}>
                    Total Expenditure
                  </Paragraph>
                </Card>
              </Col>
              <Col xs={24} sm={8}>
                <Card size="small">
                  <Title level={5} style={{ margin: 0 }}>
                    {data.total_members?.toLocaleString() || 0}
                  </Title>
                  <Paragraph style={{ margin: 0, color: '#666' }}>
                    Total Members
                  </Paragraph>
                </Card>
              </Col>
              <Col xs={24} sm={8}>
                <Card size="small">
                  <Title level={5} style={{ margin: 0 }}>
                    ${data.avg_cost_per_member?.toFixed(0) || 0}
                  </Title>
                  <Paragraph style={{ margin: 0, color: '#666' }}>
                    Cost Per Member
                  </Paragraph>
                </Card>
              </Col>
            </Row>

            {data.service_breakdown && (
              <Plot
                data={[{
                  x: Object.keys(data.service_breakdown),
                  y: Object.values(data.service_breakdown),
                  type: 'bar',
                  marker: { color: '#1890ff' }
                }]}
                layout={{
                  height: 400,
                  title: 'Expenditure by Service',
                  xaxis: { title: 'Service Category' },
                  yaxis: { title: 'Cost ($)' }
                }}
                config={{ responsive: true, displayModeBar: false }}
                style={{ width: '100%' }}
              />
            )}
          </div>
        )}
      </Card>
    );
  };

  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 40 }}><Spin /></div>}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ marginBottom: '2rem' }}>
          <Title level={2}>
            <QuestionCircleOutlined style={{ marginRight: '0.5rem' }} />
            AI Query Interface
          </Title>
          <Paragraph>
            Ask questions about your Medicaid data in natural language. The AI will analyze your query and provide relevant insights and visualizations.
          </Paragraph>
        </div>

        <Card title="Demo Scenarios" className="demo-scenarios" style={{ marginBottom: '2rem' }}>
          <Paragraph style={{ marginBottom: '1rem' }}>
            <BulbOutlined style={{ marginRight: '0.5rem' }} />
            Try these sample queries to see the AI in action:
          </Paragraph>
          <Row gutter={[8, 8]}>
            {demoQueries.map((demoQuery, index) => (
              <Col key={index}>
                <Button
                  size="small"
                  onClick={() => handleDemoQuery(demoQuery)}
                  className="demo-button"
                >
                  {demoQuery}
                </Button>
              </Col>
            ))}
          </Row>
        </Card>

        <Card title="Ask a Question" className="query-section">
          <TextArea
            rows={4}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={"Ask a question about your Medicaid data... \n\nExamples:\n• Show me FMAP trends for Q1 2025\n• Which MCO had the highest cost per member last year?\n• Forecast next quarter's Medicaid expenditures\n• What are the total expenditures by service category?"}
            style={{ marginBottom: '1rem' }}
          />
          
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={handleSubmit}
            loading={loading}
            disabled={!query.trim()}
            size="large"
          >
            Submit Query
          </Button>
        </Card>

        {error && (
          <Alert
            message="Query Error"
            description={error}
            type="error"
            showIcon
            style={{ marginTop: '1rem' }}
          />
        )}

        {loading && (
          <Card style={{ marginTop: '1rem', textAlign: 'center' }}>
            <Spin size="large" />
            <div style={{ marginTop: '1rem' }}>Processing your query...</div>
          </Card>
        )}

        {renderResult()}
      </div>
    </Suspense>
  );
};

export default QueryInterface; 