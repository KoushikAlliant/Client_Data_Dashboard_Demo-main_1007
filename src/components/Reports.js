import React, { useState } from 'react';
import { Card, Form, Select, DatePicker, Button, Alert, Typography, Space, List } from 'antd';
import { FileTextOutlined, DownloadOutlined } from '@ant-design/icons';
import { generateReport, downloadReport } from '../services/api';

const { Title, Paragraph } = Typography;
const { RangePicker } = DatePicker;

const Reports = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [generatedReport, setGeneratedReport] = useState(null);
  const [form] = Form.useForm();

  const handleGenerateReport = async (values) => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateReport(values.report_type, {
        start_date: values.date_range[0].format('YYYY-MM-DD'),
        end_date: values.date_range[1].format('YYYY-MM-DD'),
        regions: values.regions,
        format: values.format
      });
      setGeneratedReport(result);
    } catch (err) {
      setError(err.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!generatedReport?.report_id) return;
    
    try {
      const blob = await downloadReport(generatedReport.report_id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report_${generatedReport.report_id}.${generatedReport.parameters.format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError(err.message || 'Failed to download report');
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <Title level={2}>
        <FileTextOutlined /> Report Generation
      </Title>
      <Paragraph>
        Generate CMS-compliant reports for Medicaid expenditure analysis.
      </Paragraph>

      <Card style={{ marginBottom: 16 }}>
        <Form
          form={form}
          onFinish={handleGenerateReport}
          layout="vertical"
        >
          <Form.Item
            name="report_type"
            label="Report Type"
            rules={[{ required: true, message: 'Please select report type' }]}
          >
            <Select>
              <Select.Option value="cms_quarterly">CMS Quarterly Report</Select.Option>
              <Select.Option value="expenditure_summary">Expenditure Summary</Select.Option>
              <Select.Option value="mco_performance">MCO Performance Report</Select.Option>
              <Select.Option value="fmap_analysis">FMAP Analysis Report</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="date_range"
            label="Date Range"
            rules={[{ required: true, message: 'Please select date range' }]}
          >
            <RangePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="regions"
            label="Regions"
            rules={[{ required: true, message: 'Please select at least one region' }]}
          >
            <Select mode="multiple">
              <Select.Option value="North">North</Select.Option>
              <Select.Option value="South">South</Select.Option>
              <Select.Option value="East">East</Select.Option>
              <Select.Option value="West">West</Select.Option>
              <Select.Option value="Central">Central</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="format"
            label="Format"
            rules={[{ required: true, message: 'Please select format' }]}
          >
            <Select>
              <Select.Option value="pdf">PDF</Select.Option>
              <Select.Option value="xlsx">Excel</Select.Option>
              <Select.Option value="csv">CSV</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading}>
              Generate Report
            </Button>
          </Form.Item>
        </Form>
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

      {generatedReport && (
        <Card title="Generated Report">
          <List>
            <List.Item>
              <List.Item.Meta
                title="Report Type"
                description={generatedReport.parameters.report_type}
              />
            </List.Item>
            <List.Item>
              <List.Item.Meta
                title="Date Range"
                description={`${generatedReport.parameters.start_date} to ${generatedReport.parameters.end_date}`}
              />
            </List.Item>
            <List.Item>
              <List.Item.Meta
                title="Regions"
                description={generatedReport.parameters.regions.join(', ')}
              />
            </List.Item>
            <List.Item>
              <List.Item.Meta
                title="Format"
                description={generatedReport.parameters.format.toUpperCase()}
              />
            </List.Item>
          </List>
          <div style={{ marginTop: 16, textAlign: 'right' }}>
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={handleDownload}
            >
              Download Report
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};

export default Reports; 