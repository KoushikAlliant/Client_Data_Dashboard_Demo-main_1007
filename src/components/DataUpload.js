import React, { useState, useEffect, useRef } from 'react';
import { Upload, Select, Button, Card, Alert, Spin, Typography, Divider, Statistic, Row, Col, Space, message } from 'antd';
import { 
  InboxOutlined, 
  BarChartOutlined, 
  RiseOutlined, 
  DollarOutlined, 
  TeamOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  PieChartOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import { uploadFile } from '../services/api';
import Plot from 'react-plotly.js';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import Papa from 'papaparse';
import 'jspdf-autotable';

const { Dragger } = Upload;
const { Title, Text, Paragraph } = Typography;

const SAMPLE_DATA = {
  expenditures: `date,service,region,mco,members,total_cost
2024-01-15,Hospital,North,HealthyPlan,1200,340000
2024-01-15,Pharmacy,North,HealthyPlan,1200,78000
2024-02-10,Hospital,South,WellCare,950,290000
2024-02-10,Pharmacy,South,WellCare,950,65000
2024-03-05,Hospital,East,CareFirst,1100,310000
2024-03-05,Pharmacy,East,CareFirst,1100,72000`,

  fmap_rates: `year,fmap_rate
2024,0.62
2025,0.64
2026,0.65`,

  mco_info: `name,region,members
HealthyPlan,North,1200
WellCare,South,950
CareFirst,East,1100`
};

const DataUpload = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [dataType, setDataType] = useState('expenditures');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [key, setKey] = useState(0); // Add key for forcing re-render
  const reportRef = useRef(null);

  // Debug effect to log state changes
  useEffect(() => {
    console.log('State updated:', {
      uploadResult,
      analysis,
      hasMetadata: analysis?.metadata ? 'yes' : 'no',
      hasInsights: analysis?.insights ? 'yes' : 'no',
      hasVisualizations: analysis?.visualizations ? 'yes' : 'no'
    });
  }, [uploadResult, analysis]);

  const handleFileSelect = (file) => {
    console.log('File selected:', file);
    setSelectedFile(file);
    setError(null);
    setUploadResult(null);
    setAnalysis(null);
    return false; // Prevent automatic upload
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setError(null);
    setUploadResult(null);
    setAnalysis(null);
    setKey(k => k + 1); // Force re-render
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file first');
      return;
    }

    setUploading(true);
    setError(null);
    setAnalysis(null); // Clear previous analysis
    try {
      console.log('Starting upload with analysis...');
      // Upload and analyze the file
      const result = await uploadFile(selectedFile, dataType, true);
      console.log('Upload result:', result);
      
      // Update states in sequence
      setUploadResult(result.file_info);
      
      // Merge analysis and visualizations so the UI can render both from a single state
      const analysisPayload = result?.analysis ? { ...result.analysis } : {};
      if (result?.visualizations) {
        analysisPayload.visualizations = result.visualizations;
      }

      console.log('Setting analysis:', analysisPayload);
      // Small delay to ensure state updates are processed
      setTimeout(() => {
        setAnalysis(analysisPayload);
        setKey(k => k + 1); // Force re-render after analysis is set
      }, 100);
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.message || 'Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadSample = () => {
    const data = SAMPLE_DATA[dataType];
    const blob = new Blob([data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sample_${dataType}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  // --- FMAP mock data (claim-level) generation and download ---
  const generateMockFMAPClaims = () => {
    const states = ['California', 'Texas', 'Florida', 'New York', 'Pennsylvania', 'Illinois', 'Ohio', 'Georgia', 'North Carolina', 'Michigan'];
    const regions = ['West', 'South', 'Northeast', 'Midwest'];
    const stateToRegion = {
      'California': 'West', 'Texas': 'South', 'Florida': 'South', 'New York': 'Northeast',
      'Pennsylvania': 'Northeast', 'Illinois': 'Midwest', 'Ohio': 'Midwest',
      'Georgia': 'South', 'North Carolina': 'South', 'Michigan': 'Midwest'
    };
    
    const services = ['Hospital', 'Pharmacy', 'Primary Care', 'Specialist', 'Mental Health', 'Emergency', 'Lab Tests', 'Surgery'];
    const mcos = ['HealthyPlan', 'WellCare', 'MediChoice', 'CareFirst', 'UnitedHealth'];
    
    // FMAP rates by state (realistic federal matching percentages)
    const fmapRates = {
      'California': 0.50, 'Texas': 0.58, 'Florida': 0.61, 'New York': 0.50,
      'Pennsylvania': 0.52, 'Illinois': 0.50, 'Ohio': 0.64, 'Georgia': 0.67,
      'North Carolina': 0.67, 'Michigan': 0.66
    };

    const data = [];
    const startDate = new Date('2023-01-01');
    
    for (let i = 0; i < 50; i++) {
      // Random date in last 18 months
      const daysOffset = Math.floor(Math.random() * 545);
      const claimDate = new Date(startDate.getTime() + (daysOffset * 24 * 60 * 60 * 1000));
      
      // Select state and derive region
      const state = states[Math.floor(Math.random() * states.length)];
      const region = stateToRegion[state];
      const service = services[Math.floor(Math.random() * services.length)];
      const mco = mcos[Math.floor(Math.random() * mcos.length)];
      
      // Generate realistic costs based on service type
      let baseCost;
      if (service === 'Hospital') {
        baseCost = Math.random() * 45000 + 5000; // $5K-$50K
      } else if (service === 'Surgery') {
        baseCost = Math.random() * 32000 + 8000; // $8K-$40K
      } else if (service === 'Emergency') {
        baseCost = Math.random() * 13500 + 1500; // $1.5K-$15K
      } else if (service === 'Pharmacy') {
        baseCost = Math.random() * 1950 + 50; // $50-$2K
      } else if (service === 'Specialist') {
        baseCost = Math.random() * 1300 + 200; // $200-$1.5K
      } else if (service === 'Primary Care') {
        baseCost = Math.random() * 700 + 100; // $100-$800
      } else if (service === 'Mental Health') {
        baseCost = Math.random() * 1050 + 150; // $150-$1.2K
      } else { // Lab Tests
        baseCost = Math.random() * 525 + 75; // $75-$600
      }
      
      // Add variation and calculate amounts
      const billedAmount = baseCost * (0.9 + Math.random() * 0.4); // 90%-130% of base
      const allowedAmount = billedAmount * (0.7 + Math.random() * 0.25); // 70%-95% of billed
      
      // FMAP rate with small variation
      const fmapRate = fmapRates[state] + (Math.random() - 0.5) * 0.04; // ±2% variation
      
      // Calculate shares
      let federalShare = allowedAmount * fmapRate;
      let stateShare = allowedAmount * (1 - fmapRate);
      
      // Patient cost sharing based on service type
      let copay, deductible, coinsuranceRate;
      if (['Primary Care', 'Pharmacy'].includes(service)) {
        copay = Math.random() * 40 + 10; // $10-$50
        deductible = Math.random() * 200; // $0-$200
        coinsuranceRate = Math.random() * 0.15 + 0.05; // 5%-20%
      } else if (['Hospital', 'Surgery'].includes(service)) {
        copay = Math.random() * 400 + 100; // $100-$500
        deductible = Math.random() * 1500 + 500; // $500-$2000
        coinsuranceRate = Math.random() * 0.20 + 0.10; // 10%-30%
      } else {
        copay = Math.random() * 125 + 25; // $25-$150
        deductible = Math.random() * 400 + 100; // $100-$500
        coinsuranceRate = Math.random() * 0.15 + 0.10; // 10%-25%
      }
      
      let coinsurance = Math.max(0, (allowedAmount - copay - deductible) * coinsuranceRate);
      let patientTotal = copay + deductible + coinsurance;
      
      // Cap patient responsibility at 40% of allowed amount
      patientTotal = Math.min(patientTotal, allowedAmount * 0.4);
      
      // Recalculate government shares after patient responsibility
      const governmentTotal = allowedAmount - patientTotal;
      federalShare = governmentTotal * fmapRate;
      stateShare = governmentTotal * (1 - fmapRate);
      
      // Adjust patient components proportionally if needed
      if (patientTotal > 0) {
        const ratio = patientTotal / (copay + deductible + coinsurance);
        copay *= ratio;
        deductible *= ratio;
        coinsurance *= ratio;
      }
      
      const payableAmount = federalShare + stateShare;
      const reimbursedAmount = payableAmount * (0.95 + Math.random() * 0.05); // 95%-100%

      data.push({
        patient_id: `PAT_${String(i + 1).padStart(6, '0')}`,
        claim_id: `CLM_${String(i + 1).padStart(8, '0')}`,
        date: claimDate.toISOString().split('T')[0],
        year: claimDate.getFullYear(),
        month: claimDate.getMonth() + 1,
        service,
        region,
        state,
        mco,
        members: 1,
        billed_amount: Math.round(billedAmount * 100) / 100,
        allowed_amount: Math.round(allowedAmount * 100) / 100,
        fmap_rate: Math.round(fmapRate * 1000) / 1000,
        federal_share: Math.round(federalShare * 100) / 100,
        state_share: Math.round(stateShare * 100) / 100,
        copay: Math.round(copay * 100) / 100,
        deductible: Math.round(deductible * 100) / 100,
        coinsurance: Math.round(coinsurance * 100) / 100,
        patient_total: Math.round(patientTotal * 100) / 100,
        payable_amount: Math.round(payableAmount * 100) / 100,
        reimbursed_amount: Math.round(reimbursedAmount * 100) / 100,
        total_cost: Math.round(allowedAmount * 100) / 100
      });
    }

    return data;
  };

  const handleDownloadMockFMAPCsv = () => {
    const data = generateMockFMAPClaims();
    
    // Create CSV content with proper headers
    const headers = [
      'patient_id', 'claim_id', 'date', 'year', 'month', 'service', 'region', 'state', 'mco', 'members',
      'billed_amount', 'allowed_amount', 'fmap_rate', 'federal_share', 'state_share', 
      'copay', 'deductible', 'coinsurance', 'patient_total', 'payable_amount', 'reimbursed_amount', 'total_cost'
    ];
    
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => row[header]).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'fmap_claims_mock_50_rows.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    message.success('Downloaded FMAP Claims Mock Data (50 rows) - Ready for upload!');
  };

  const handleDownloadMockFMAPPdf = () => {
    const data = generateMockFMAPClaims();
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(16);
    doc.text('FMAP Claims Mock Data (50 Rows)', 14, 22);
    
    // Subtitle with explanation
    doc.setFontSize(10);
    doc.text('Realistic healthcare claims data with government and patient cost sharing', 14, 30);
    doc.text('Shows: Federal Medical Assistance Percentage (FMAP) distribution patterns', 14, 36);
    
    // Prepare table data with better formatting
    const tableData = data.map(row => [
      row.patient_id,
      row.service,
      row.region,
      row.state,
      `$${row.total_cost.toLocaleString()}`,
      `$${row.federal_share.toLocaleString()}`,
      `$${row.state_share.toLocaleString()}`,
      `$${row.patient_total.toLocaleString()}`,
      `${(row.fmap_rate * 100).toFixed(1)}%`
    ]);

    // Create table with autoTable
    doc.autoTable({
      head: [['Patient ID', 'Service', 'Region', 'State', 'Total Cost', 'Federal Share', 'State Share', 'Patient Pays', 'FMAP Rate']],
      body: tableData,
      startY: 45,
      styles: { 
        fontSize: 8,
        cellPadding: 2
      },
      headStyles: { 
        fillColor: [41, 128, 185],
        textColor: 255,
        fontSize: 9
      },
      columnStyles: {
        4: { halign: 'right' }, // Total Cost
        5: { halign: 'right' }, // Federal Share
        6: { halign: 'right' }, // State Share
        7: { halign: 'right' }, // Patient Pays
        8: { halign: 'right' }  // FMAP Rate
      }
    });

    // Add summary statistics at the bottom
    const totalCost = data.reduce((sum, row) => sum + row.total_cost, 0);
    const totalFederal = data.reduce((sum, row) => sum + row.federal_share, 0);
    const totalState = data.reduce((sum, row) => sum + row.state_share, 0);
    const totalPatient = data.reduce((sum, row) => sum + row.patient_total, 0);
    
    const finalY = doc.lastAutoTable.finalY + 10;
    
    doc.setFontSize(12);
    doc.text('Summary Statistics:', 14, finalY);
    
    doc.setFontSize(10);
    doc.text(`Total Healthcare Costs: $${totalCost.toLocaleString()}`, 14, finalY + 8);
    doc.text(`Federal Government Pays: $${totalFederal.toLocaleString()} (${((totalFederal/totalCost)*100).toFixed(1)}%)`, 14, finalY + 16);
    doc.text(`State Government Pays: $${totalState.toLocaleString()} (${((totalState/totalCost)*100).toFixed(1)}%)`, 14, finalY + 24);
    doc.text(`Patients Pay: $${totalPatient.toLocaleString()} (${((totalPatient/totalCost)*100).toFixed(1)}%)`, 14, finalY + 32);
    doc.text(`Average Cost Per Claim: $${(totalCost/data.length).toLocaleString()}`, 14, finalY + 40);

    // Save the PDF
    doc.save('fmap_claims_mock_data.pdf');
    message.success('Downloaded FMAP Claims Mock Data PDF with realistic cost distributions!');
  };

  const handleExportPDF = async () => {
    try {
      if (!reportRef.current) {
        message.warning('Nothing to export yet. Upload a file and run analysis first.');
        return;
      }
      const element = reportRef.current;
      const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF('p', 'pt', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const imgWidth = pageWidth - 40; // margins
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;

      pdf.text('Medicaid Analytics - Upload Analysis', 20, 20);
      pdf.addImage(imgData, 'PNG', 20, 40, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= (pageHeight - 40);

      while (heightLeft > 0) {
        pdf.addPage();
        const y = heightLeft - imgHeight + 40;
        pdf.addImage(imgData, 'PNG', 20, y, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      pdf.save(`medicaid-analysis-${ts}.pdf`);
    } catch (e) {
      console.error('PDF export failed:', e);
      message.error('Failed to export PDF');
    }
  };

  const handleExportGuidePDF = () => {
    try {
      const pdf = new jsPDF('p', 'pt', 'a4');
      let y = 40;
      const left = 40;
      const addLine = (text, opts = {}) => { pdf.text(text, left, y, opts); y += 18; };
      const addHeading = (text) => { pdf.setFontSize(16); addLine(text); pdf.setFontSize(12); y += 6; };

      addHeading('Medicaid Data Upload - Quality & Schema Guide');
      addLine('Use this checklist to ensure accurate AI analysis and chart generation.'); y += 6;
      addHeading('Required Columns (Expenditures)');
      [
        'date: ISO date (YYYY-MM-DD)',
        'service: e.g., Hospital, Pharmacy, Outpatient, Mental Health, Dental, Vision',
        'region: e.g., North, South, East, West, Central',
        'mco: MCO name (e.g., HealthyPlan, WellCare)',
        'members: integer (>= 0)',
        'total_cost: number (>= 0)'
      ].forEach(t => addLine(`• ${t}`)); y += 6;

      addHeading('Data Quality Checklist');
      [
        'No empty rows; no NaN/Infinity values',
        'Dates valid and within expected range',
        'Numeric columns are numbers; no currency symbols or commas',
        'Members are integers; total_cost is numeric',
        'Consistent service and region names (avoid typos)',
        'At least 3 months of data for trend analysis',
        'Include FMAP rates (year,fmap_rate) for reimbursement insights',
      ].forEach(t => addLine(`• ${t}`)); y += 6;

      addHeading('Sample CSV (Expenditures)');
      [
        'date,service,region,mco,members,total_cost',
        '2024-01-15,Hospital,North,HealthyPlan,1200,340000',
        '2024-01-15,Pharmacy,North,HealthyPlan,1200,78000'
      ].forEach(t => addLine(t)); y += 6;

      addHeading('Tips for Better Analysis');
      [
        'Provide continuous monthly data to improve growth metrics',
        'Separate one-time anomalies or outliers into notes',
        'Ensure FMAP rates cover the years present in expenditures',
        'Group rarely-used service names into standard categories'
      ].forEach(t => addLine(`• ${t}`));

      const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      pdf.save(`data-quality-guide-${ts}.pdf`);
    } catch (e) {
      console.error('Guide PDF generation failed:', e);
      message.error('Failed to create guide PDF');
    }
  };

  const handleDownloadMockDataPDF = () => {
    try {
      const doc = new jsPDF('p', 'pt', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 40;

      const addHeading = (text) => { doc.setFontSize(16); doc.text(text, 40, y); y += 10; doc.setFontSize(12); };
      const addSubtitle = (text) => { doc.setFontSize(12); y += 18; doc.text(text, 40, y); };

      addHeading('Mock Data for Upload');
      y += 18;
      doc.setFontSize(11);
      doc.text('Use these tables as a template for your CSV/Excel uploads.', 40, y);
      y += 12;

      const datasets = [
        { title: 'Expenditures (sample_expenditures.csv)', csv: SAMPLE_DATA.expenditures },
        { title: 'FMAP Rates (sample_fmap_rates.csv)', csv: SAMPLE_DATA.fmap_rates },
        { title: 'MCO Info (sample_mco_info.csv)', csv: SAMPLE_DATA.mco_info }
      ];

      datasets.forEach((ds, idx) => {
        const parsed = Papa.parse(ds.csv.trim(), { header: true });
        const fields = parsed.meta.fields || [];
        const rows = parsed.data.filter(r => Object.keys(r).length > 0);

        if (idx > 0) {
          doc.addPage();
          y = 40;
        }

        addHeading(ds.title);
        y += 10;
        doc.autoTable({
          startY: y,
          head: [fields],
          body: rows.map(r => fields.map(f => String(r[f] ?? ''))),
          styles: { fontSize: 10, cellPadding: 4 },
          headStyles: { fillColor: [24, 144, 255] },
          margin: { left: 40, right: 40 }
        });
        y = doc.lastAutoTable.finalY + 10;

        addSubtitle('Notes:');
        y += 10;
        const notes = idx === 0
          ? ['Required columns: date, service, region, mco, members, total_cost', 'Dates in YYYY-MM-DD, numeric fields without commas']
          : idx === 1
            ? ['Required columns: year, fmap_rate', 'Rates as decimals (e.g., 0.64)']
            : ['Required columns: name, region, members', 'Members as integers'];
        notes.forEach(n => { doc.text(`• ${n}`, 40, y); y += 14; });
      });

      const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      doc.save(`mock-data-upload-${ts}.pdf`);
    } catch (e) {
      console.error('Mock data PDF error:', e);
      message.error('Failed to create mock data PDF');
    }
  };

  const renderSampleDataSection = () => {
    return (
      <Card 
        title={<><FileExcelOutlined /> Sample Data</>}
        style={{ marginTop: 16, marginBottom: 16 }}
        size="small"
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Paragraph>
            Download sample data files to test the analysis functionality:
          </Paragraph>
          <div>
            <Space wrap>
              <Button 
                icon={<DownloadOutlined />}
                onClick={handleDownloadSample}
                type="primary"
                ghost
              >
                Download Sample {dataType === 'expenditures' ? 'Expenditure Data' : 
                              dataType === 'fmap_rates' ? 'FMAP Rates' : 
                              'MCO Information'} (CSV)
              </Button>
              <Button onClick={() => handleDownloadMockFMAPCsv()}>
                Download FMAP Claims Mock (50 rows CSV)
              </Button>
              <Button onClick={() => handleDownloadMockFMAPPdf()}>
                Download FMAP Claims Mock (PDF)
              </Button>
            </Space>
          </div>
          <Text type="secondary">
            Note: FMAP Claims mock includes patient/claim-level fields (allowed, federal/state shares, copay, deductible, coinsurance, payable).
          </Text>
        </Space>
      </Card>
    );
  };

  const renderKeyMetrics = () => {
    if (!analysis?.metadata) {
      console.log('No metadata available for key metrics');
      return null;
    }

    console.log('Rendering key metrics with:', analysis.metadata);
    return (
      <Card style={{ marginTop: 20 }}>
        <Row gutter={[16, 16]}>
          <Col span={6}>
            <Statistic
              title="Total Cost"
              value={analysis.metadata.total_cost}
              prefix={<DollarOutlined />}
              precision={2}
              formatter={(value) => `$${(value / 1000000).toFixed(2)}M`}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="Total Members"
              value={analysis.metadata.total_members}
              prefix={<TeamOutlined />}
              formatter={(value) => value.toLocaleString()}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="Cost per Member"
              value={analysis.metadata.total_cost / analysis.metadata.total_members}
              prefix={<DollarOutlined />}
              precision={2}
              formatter={(value) => `$${value.toFixed(2)}`}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="Monthly Growth"
              value={analysis.trends.monthly_growth * 100}
              prefix={<RiseOutlined />}
              suffix="%"
              precision={1}
              valueStyle={{ color: analysis.trends.monthly_growth > 0 ? '#cf1322' : '#3f8600' }}
            />
          </Col>
        </Row>
      </Card>
    );
  };

  const renderPerformanceAnalysis = (analysis) => {
    if (!analysis) {
      return <Paragraph type="secondary">No performance analysis available.</Paragraph>;
    }
    if (typeof analysis === 'string') {
      return <Paragraph>{analysis}</Paragraph>;
    }
    if (Array.isArray(analysis)) {
      return (
        <ul>
          {analysis.map((item, idx) => (
            <li key={idx}>{String(item)}</li>
          ))}
        </ul>
      );
    }
    if (typeof analysis === 'object') {
      return (
        <div>
          {Object.entries(analysis).map(([category, details], idx) => (
            <div key={idx}>
              <Title level={5}>{category}</Title>
              <Paragraph>{String(details)}</Paragraph>
            </div>
          ))}
        </div>
      );
    }
    return <Paragraph type="secondary">No performance analysis available.</Paragraph>;
  };

  const renderInsights = () => {
    if (!analysis?.insights) {
      console.log('No insights available');
      return null;
    }

    console.log('Rendering insights with:', analysis.insights);
    const insights = analysis.insights || {};
    const keyFindings = Array.isArray(insights.key_findings) ? insights.key_findings : [];
    const optimizationOpps = Array.isArray(insights.optimization_opportunities) ? insights.optimization_opportunities : [];
    const anomalies = Array.isArray(insights.anomalies) ? insights.anomalies : [];
    const recommendations = Array.isArray(insights.recommendations) ? insights.recommendations : [];
    const riskFactors = Array.isArray(insights.risk_factors) ? insights.risk_factors : [];

    return (
      <Card title={<><BarChartOutlined /> AI Analysis Insights</>} style={{ marginTop: 20 }}>
        {keyFindings.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <Title level={4}>Key Findings</Title>
            <ul>
              {keyFindings.map((finding, idx) => (
                <li key={idx}>{finding}</li>
              ))}
            </ul>
          </div>
        )}

        {optimizationOpps.length > 0 && <Divider />}

        {optimizationOpps.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <Title level={4}>Optimization Opportunities</Title>
            <ul>
              {optimizationOpps.map((opp, idx) => (
                <li key={idx}>{opp}</li>
              ))}
            </ul>
          </div>
        )}

        <Divider />

        <div style={{ marginBottom: 20 }}>
          <Title level={4}>Performance Analysis</Title>
          {renderPerformanceAnalysis(insights.performance_analysis)}
        </div>

        {anomalies.length > 0 && <Divider />}

        {anomalies.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <Title level={4}>Anomalies Detected</Title>
            <ul>
              {anomalies.map((anomaly, idx) => (
                <li key={idx}>{anomaly}</li>
              ))}
            </ul>
          </div>
        )}

        {recommendations.length > 0 && <Divider />}

        {recommendations.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <Title level={4}>Recommendations</Title>
            <ul>
              {recommendations.map((rec, idx) => (
                <li key={idx}>{rec}</li>
              ))}
            </ul>
          </div>
        )}

        {riskFactors.length > 0 && <Divider />}

        {riskFactors.length > 0 && (
          <div>
            <Title level={4}>Risk Factors</Title>
            <ul>
              {riskFactors.map((risk, idx) => (
                <li key={idx}>{risk}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    );
  };

  const renderVisualizations = () => {
    if (!analysis?.visualizations) {
      console.log('No visualizations available');
      return null;
    }

    const allVisuals = Array.isArray(analysis.visualizations)
      ? analysis.visualizations
      : [];

    console.log('Rendering visualizations with:', allVisuals);

    // Group visualizations by type with safe guards
    const toTitle = (viz) => (viz?.title ? String(viz.title).toLowerCase() : '');
    const visualizationGroups = {
      fmap: allVisuals.filter(viz =>
        toTitle(viz).includes('government') ||
        toTitle(viz).includes('federal') ||
        toTitle(viz).includes('patient') ||
        toTitle(viz).includes('fmap') ||
        toTitle(viz).includes('main:')
      ),
      trends: allVisuals.filter(viz =>
        toTitle(viz).includes('trend') ||
        toTitle(viz).includes('growth')
      ),
      distribution: allVisuals.filter(viz =>
        viz?.type === 'pie' ||
        toTitle(viz).includes('distribution')
      ),
      comparison: allVisuals.filter(viz =>
        toTitle(viz).includes('comparison') ||
        toTitle(viz).includes('analysis') ||
        toTitle(viz).includes('matrix')
      ),
      regional: allVisuals.filter(viz =>
        toTitle(viz).includes('region') ||
        toTitle(viz).includes('mix')
      )
    };

    // Helper function to explain what each chart means
    const getChartExplanation = (title) => {
      const lowerTitle = title.toLowerCase();
      if (lowerTitle.includes('government vs patient')) {
        return "Shows who pays for healthcare costs: Federal government (blue), State government (orange), and Patients (red). Larger slices mean higher costs.";
      }
      if (lowerTitle.includes('federal vs state')) {
        return "Shows how government healthcare spending is split between federal and state funding. Federal typically pays 50-90% depending on FMAP rate.";
      }
      if (lowerTitle.includes('patient out-of-pocket')) {
        return "Shows what patients pay directly: Copayments (fixed fees), Deductibles (before insurance kicks in), and Coinsurance (percentage of costs).";
      }
      if (lowerTitle.includes('fmap rate')) {
        return "Shows federal reimbursement percentage by service type. Higher bars mean federal government pays more of the costs.";
      }
      if (lowerTitle.includes('government spending by region')) {
        return "Shows total government healthcare spending by geographic area. Taller bars indicate regions with higher healthcare costs.";
      }
      if (lowerTitle.includes('cost sharing trends')) {
        return "Shows how healthcare costs have changed over time for federal, state, and patient payments.";
      }
      if (lowerTitle.includes('service')) {
        return "Shows healthcare spending by service type (Hospital, Pharmacy, etc.). Helps identify which services cost the most.";
      }
      if (lowerTitle.includes('region')) {
        return "Shows healthcare costs by geographic area. Helps identify high-cost regions that may need attention.";
      }
      return "This chart shows important patterns in your healthcare data.";
    };

    const allGroupsEmpty = Object.values(visualizationGroups).every(arr => arr.length === 0);

    // If nothing matched but visuals exist, render simplified view
    if (allGroupsEmpty && allVisuals.length > 0) {
      return (
        <Card title={<><BarChartOutlined /> Healthcare Cost Analysis</>} style={{ marginTop: 20 }}>
          <Alert
            message="📊 Your Data Insights"
            description="Here are the key patterns and trends found in your healthcare data. Each chart tells part of the story about costs, payments, and utilization."
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
          />
          <Row gutter={[16, 16]}>
            {allVisuals.slice(0, 6).map((viz, idx) => (
              <Col span={24} key={`chart-${idx}`}>
                <Card 
                  title={viz.title?.replace(/🏛️|💰|🏥|📊|🗺️|📈/g, '') || 'Healthcare Chart'}
                  size="small"
                  extra={<Text type="secondary">Chart {idx + 1}</Text>}
                >
                  <div style={{ marginBottom: 8 }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {getChartExplanation(viz.title || '')}
                    </Text>
                  </div>
                  <Plot
                    data={Array.isArray(viz.data) ? viz.data : [viz.data || {}]}
                    layout={{
                      height: 400,
                      margin: { t: 30, r: 60, b: 60, l: 80 },
                      font: { size: 12 },
                      ...viz.layout
                    }}
                    config={{ responsive: true, displayModeBar: false }}
                    style={{ width: '100%' }}
                  />
                </Card>
              </Col>
            ))}
          </Row>
        </Card>
      );
    }

    return (
      <>
        {/* FMAP DISTRIBUTION SECTION - MAIN HIGHLIGHT */}
        {visualizationGroups.fmap.length > 0 && (
          <Card 
            title={<><DollarOutlined /> 💰 Who Pays for Healthcare?</>} 
            style={{ marginTop: 20, border: '2px solid #1890ff' }}
          >
            <Alert
              message="💡 Key Question: Who pays for healthcare costs?"
              description="These charts show how healthcare costs are divided between government (federal + state) and patients. This helps understand financial responsibility and burden."
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />
            <Row gutter={[16, 16]}>
              {visualizationGroups.fmap.map((viz, idx) => (
                <Col span={24} key={`fmap-${idx}`}>
                  <Card 
                    title={viz.title?.replace(/🏛️|💰|🏥|📊|🗺️|📈|MAIN:/g, '').trim() || 'Payment Distribution'}
                    size="small"
                    extra={<Text type="secondary">💰</Text>}
                  >
                    <div style={{ marginBottom: 12, padding: '8px', backgroundColor: '#f6ffed', borderRadius: 4 }}>
                      <Text style={{ fontSize: 12, color: '#52c41a' }}>
                        <strong>What this shows:</strong> {getChartExplanation(viz.title || '')}
                      </Text>
                    </div>
                    <Plot
                      data={Array.isArray(viz.data) ? viz.data : [viz.data || {}]}
                      layout={{
                        height: 400,
                        margin: { t: 30, r: 60, b: 60, l: 80 },
                        font: { size: 12 },
                        showlegend: true,
                        ...viz.layout
                      }}
                      config={{ responsive: true, displayModeBar: false }}
                      style={{ width: '100%' }}
                    />
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        )}

        {/* SERVICE COSTS SECTION */}
        {visualizationGroups.distribution.length > 0 && (
          <Card title={<><PieChartOutlined /> 🏥 What Services Cost the Most?</>} style={{ marginTop: 20 }}>
            <Alert
              message="💡 Key Question: Which healthcare services are most expensive?"
              description="These charts break down costs by service type (Hospital, Pharmacy, etc.) to show where most money is spent."
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />
            <Row gutter={[16, 16]}>
              {visualizationGroups.distribution.slice(0, 4).map((viz, idx) => (
                <Col span={24} key={`service-${idx}`}>
                  <Card 
                    title={viz.title?.replace(/Cost Distribution by|Category/g, '').trim() || 'Service Costs'}
                    size="small"
                    extra={<Text type="secondary">🏥</Text>}
                  >
                    <div style={{ marginBottom: 12, padding: '8px', backgroundColor: '#fff7e6', borderRadius: 4 }}>
                      <Text style={{ fontSize: 12, color: '#d46b08' }}>
                        <strong>What this shows:</strong> {getChartExplanation(viz.title || '')}
                      </Text>
                    </div>
                    <Plot
                      data={Array.isArray(viz.data) ? viz.data : [viz.data || {}]}
                      layout={{
                        height: 400,
                        margin: { t: 30, r: 60, b: 60, l: 80 },
                        font: { size: 12 },
                        showlegend: true,
                        ...viz.layout
                      }}
                      config={{ responsive: true, displayModeBar: false }}
                      style={{ width: '100%' }}
                    />
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        )}

        {/* GEOGRAPHIC PATTERNS SECTION */}
        {visualizationGroups.regional.length > 0 && (
          <Card title={<><BarChartOutlined /> 🗺️ Which Areas Have Highest Costs?</>} style={{ marginTop: 20 }}>
            <Alert
              message="💡 Key Question: Which geographic areas have the highest healthcare costs?"
              description="These charts show healthcare spending patterns by region to identify high-cost areas that may need attention."
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />
            <Row gutter={[16, 16]}>
              {visualizationGroups.regional.slice(0, 4).map((viz, idx) => (
                <Col span={24} key={`region-${idx}`}>
                  <Card 
                    title={viz.title?.replace(/Regional|by Region|Analysis/g, '').trim() || 'Regional Costs'}
                    size="small"
                    extra={<Text type="secondary">🗺️</Text>}
                  >
                    <div style={{ marginBottom: 12, padding: '8px', backgroundColor: '#f0f5ff', borderRadius: 4 }}>
                      <Text style={{ fontSize: 12, color: '#1890ff' }}>
                        <strong>What this shows:</strong> {getChartExplanation(viz.title || '')}
                      </Text>
                    </div>
                    <Plot
                      data={Array.isArray(viz.data) ? viz.data : [viz.data || {}]}
                      layout={{
                        height: 400,
                        margin: { t: 30, r: 60, b: 60, l: 80 },
                        font: { size: 12 },
                        showlegend: true,
                        ...viz.layout
                      }}
                      config={{ responsive: true, displayModeBar: false }}
                      style={{ width: '100%' }}
                    />
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        )}

        {/* TRENDS SECTION */}
        {visualizationGroups.trends.length > 0 && (
          <Card title={<><BarChartOutlined /> 📈 How Are Costs Changing Over Time?</>} style={{ marginTop: 20 }}>
            <Alert
              message="💡 Key Question: Are healthcare costs going up or down?"
              description="These charts show cost trends over time to identify whether spending is increasing, decreasing, or staying stable."
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />
            <Row gutter={[16, 16]}>
              {visualizationGroups.trends.slice(0, 4).map((viz, idx) => (
                <Col span={24} key={`trend-${idx}`}>
                  <Card 
                    title={viz.title?.replace(/Monthly|Trends|Analysis/g, '').trim() || 'Cost Trends'}
                    size="small"
                    extra={<Text type="secondary">📈</Text>}
                  >
                    <div style={{ marginBottom: 12, padding: '8px', backgroundColor: '#f6ffed', borderRadius: 4 }}>
                      <Text style={{ fontSize: 12, color: '#52c41a' }}>
                        <strong>What this shows:</strong> {getChartExplanation(viz.title || '')}
                      </Text>
                    </div>
                    <Plot
                      data={Array.isArray(viz.data) ? viz.data : [viz.data || {}]}
                      layout={{
                        height: 400,
                        margin: { t: 30, r: 60, b: 60, l: 80 },
                        font: { size: 12 },
                        showlegend: true,
                        ...viz.layout
                      }}
                      config={{ responsive: true, displayModeBar: false }}
                      style={{ width: '100%' }}
                    />
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        )}
      </>
    );
  };

  const renderAnalysisSummary = () => {
    if (!analysis?.insights?.key_findings) {
      return null;
    }

    return (
      <Card 
        title={<><FileTextOutlined /> 📋 Simple Summary</>} 
        style={{ marginTop: 20, backgroundColor: '#fafafa' }}
      >
        <Row gutter={[16, 16]}>
          <Col span={16}>
            <Title level={4}>What We Found In Your Data:</Title>
            <div style={{ fontSize: 14, lineHeight: 1.8 }}>
              {analysis.insights.key_findings.slice(0, 3).map((finding, idx) => (
                <div key={idx} style={{ marginBottom: 8 }}>
                  <Text>• {finding}</Text>
                </div>
              ))}
            </div>
            
            {analysis.insights.recommendations && analysis.insights.recommendations.length > 0 && (
              <>
                <Title level={4} style={{ marginTop: 16 }}>What You Should Do:</Title>
                <div style={{ fontSize: 14, lineHeight: 1.8 }}>
                  {analysis.insights.recommendations.slice(0, 2).map((rec, idx) => (
                    <div key={idx} style={{ marginBottom: 8 }}>
                      <Text>• {rec}</Text>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Col>
          <Col span={8}>
            <Card size="small" style={{ backgroundColor: '#e6f7ff' }}>
              <Statistic
                title="Total Healthcare Cost"
                value={analysis.metadata?.total_cost || 0}
                prefix="$"
                formatter={(value) => `${(value / 1000000).toFixed(1)}M`}
              />
              <Statistic
                title="People Covered"
                value={analysis.metadata?.total_members || 0}
                style={{ marginTop: 16 }}
              />
              <Statistic
                title="Cost Per Person"
                value={analysis.metadata?.total_cost && analysis.metadata?.total_members 
                  ? (analysis.metadata.total_cost / analysis.metadata.total_members) 
                  : 0}
                prefix="$"
                formatter={(value) => value.toLocaleString()}
                style={{ marginTop: 16 }}
              />
            </Card>
          </Col>
        </Row>
      </Card>
    );
  };

  return (
    <div style={{ padding: 24 }} key={key}>
      <Title level={2}>
        <BarChartOutlined /> Data Upload & Analysis
      </Title>
      <Paragraph>
        Upload Medicaid expenditure data for AI-powered analysis and insights.
        Supported formats: CSV, Excel (.xlsx, .xls)
      </Paragraph>

      <div style={{ marginBottom: 16 }}>
        <Select
          value={dataType}
          onChange={setDataType}
          style={{ width: 200 }}
          options={[
            { value: 'expenditures', label: 'Expenditure Data' },
            { value: 'fmap_rates', label: 'FMAP Rates' },
            { value: 'mco_info', label: 'MCO Information' }
          ]}
        />
      </div>

      {renderSampleDataSection()}

      <Dragger
        name="file"
        multiple={false}
        beforeUpload={handleFileSelect}
        onRemove={handleRemoveFile}
        accept=".csv,.xlsx,.xls"
        fileList={selectedFile ? [{
          uid: selectedFile.uid || '-1',
          name: selectedFile.name,
          status: 'done',
          size: selectedFile.size,
          type: selectedFile.type
        }] : []}
        className="upload-area"
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">Click or drag file to this area to upload</p>
        <p className="ant-upload-hint">
          Support for CSV and Excel files. Strict validation of data format will be applied.
        </p>
      </Dragger>

      <div style={{ marginTop: 16, textAlign: 'center' }}>
        <Button
          type="primary"
          onClick={handleUpload}
          loading={uploading}
          disabled={!selectedFile}
          size="large"
        >
          Upload & Analyze
        </Button>
      </div>

      {error && (
        <Alert
          message="Error"
          description={error}
          type="error"
          showIcon
          style={{ marginTop: 16 }}
        />
      )}

      {uploading && (
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <Spin size="large" />
          <p>Analyzing your data with AI...</p>
        </div>
      )}

      {uploadResult && (
        <Alert
          message="Upload Successful"
          description={`File "${uploadResult.filename}" processed successfully. ${uploadResult.rows} records analyzed.`}
          type="success"
          showIcon
          style={{ marginTop: 16 }}
        />
      )}

      {analysis && (
        <div>
          <div style={{ marginTop: 16, textAlign: 'right' }}>
            <Space>
              <Button onClick={handleExportGuidePDF}>Download Data Quality Guide (PDF)</Button>
              <Button type="primary" onClick={handleExportPDF}>Export Analysis as PDF</Button>
            </Space>
          </div>
          <div ref={reportRef} id="analysis-report">
            {renderAnalysisSummary()}
            {renderKeyMetrics()}
            {renderInsights()}
            {renderVisualizations()}
          </div>
        </div>
      )}
    </div>
  );
};

export default DataUpload; 