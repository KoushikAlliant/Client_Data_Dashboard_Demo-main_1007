import React, { useState, Suspense } from 'react';
import { Layout, Menu, Typography, Alert } from 'antd';
import {
  DashboardOutlined,
  UploadOutlined,
  FileTextOutlined,
  QuestionCircleOutlined,
  SafetyOutlined,
  BarChartOutlined,
  CopyrightOutlined
} from '@ant-design/icons';

const Dashboard = React.lazy(() => import('./components/Dashboard'));
const DataUpload = React.lazy(() => import('./components/DataUpload'));
const Reports = React.lazy(() => import('./components/Reports'));
const QueryInterface = React.lazy(() => import('./components/QueryInterface'));
const Analytics = React.lazy(() => import('./components/Analytics'));

const { Header, Sider, Content, Footer } = Layout;
const { Title } = Typography;

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  const menuItems = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
    },
    {
      key: 'analytics',
      icon: <BarChartOutlined />,
      label: 'Analytics',
    },
    {
      key: 'query',
      icon: <QuestionCircleOutlined />,
      label: 'AI Query',
    },
    {
      key: 'upload',
      icon: <UploadOutlined />,
      label: 'Data Upload',
    },
    {
      key: 'reports',
      icon: <FileTextOutlined />,
      label: 'CMS Reports',
    },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'analytics':
        return <Analytics />;
      case 'query':
        return <QueryInterface />;
      case 'upload':
        return <DataUpload />;
      case 'reports':
        return <Reports />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header className="app-header" style={{ background: 'linear-gradient(90deg, #1890ff 0%, #096dd9 100%)', padding: '0 24px', height: '80px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <img 
              src="/logo.jpeg" 
              alt="Maryland Department of Health Logo" 
              style={{ 
                height: '50px', 
                width: 'auto', 
                borderRadius: '6px',
                border: '2px solid rgba(255,255,255,0.2)',
                objectFit: 'contain',
                backgroundColor: 'rgba(255,255,255,0.1)'
              }} 
            />
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <Title level={2} style={{ color: 'white', margin: 0, fontWeight: '600', lineHeight: '1.2' }}>
                Medicaid Analytics Agent
              </Title>
              <p style={{ margin: 0, opacity: 0.9, color: '#e6f7ff', fontSize: '13px', lineHeight: '1.3' }}>
                AI-powered Cost Reporting and Analytics Platform
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px',
              padding: '10px 18px',
              background: 'rgba(255,255,255,0.15)',
              borderRadius: '25px',
              border: '1px solid rgba(255,255,255,0.3)'
            }}>
              <SafetyOutlined style={{ fontSize: '16px', color: '#52c41a' }} />
              <span style={{ fontSize: '14px', color: 'white', fontWeight: '500' }}>HIPAA Compliant</span>
            </div>
          </div>
        </div>
      </Header>
      
      <Layout>
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          theme="light"
          width={250}
          style={{
            boxShadow: '2px 0 8px rgba(0,0,0,0.1)',
            zIndex: 1,
            background: '#fafafa'
          }}
        >
          <div style={{ 
            padding: '16px 12px', 
            textAlign: 'center', 
            borderBottom: '1px solid #e8e8e8',
            background: 'linear-gradient(135deg, #f0f9ff 0%, #e6f7ff 100%)',
            minHeight: '80px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center'
          }}>
            {!collapsed && (
              <>
                <img 
                  src="/logo.jpeg" 
                  alt="Maryland Department of Health Logo" 
                  style={{ 
                    height: '36px', 
                    width: 'auto', 
                    borderRadius: '4px',
                    marginBottom: '8px',
                    objectFit: 'contain'
                  }} 
                />
                <div style={{ 
                  fontSize: '11px', 
                  color: '#666', 
                  fontWeight: '500',
                  lineHeight: '1.2',
                  textAlign: 'center'
                }}>
                  Healthcare Analytics
                </div>
              </>
            )}
            {collapsed && (
              <img 
                src="/logo.jpeg" 
                alt="Maryland Department of Health Logo" 
                style={{ 
                  height: '24px', 
                  width: 'auto', 
                  borderRadius: '3px',
                  objectFit: 'contain'
                }} 
              />
            )}
          </div>
          <Menu
            mode="inline"
            selectedKeys={[activeTab]}
            onClick={({ key }) => setActiveTab(key)}
            items={menuItems}
            style={{ 
              borderRight: 0, 
              paddingTop: '1rem',
              background: 'transparent'
            }}
          />
        </Sider>
        
        <Content style={{ padding: '2rem', backgroundColor: '#f5f5f5' }}>
          <Alert
            message="Demo Environment"
            description="This is a demonstration of the Medicaid Analytics Agent with simulated data. All PHI is masked for compliance."
            type="info"
            showIcon
            style={{ marginBottom: '2rem' }}
          />
          
          <Suspense fallback={<div style={{ textAlign: 'center', padding: '40px 0' }}>Loading...</div>}>
            {renderContent()}
          </Suspense>
        </Content>
      </Layout>

      <Footer style={{ textAlign: 'center', padding: '1rem', background: '#f0f0f0' }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <CopyrightOutlined />
          <span>Medicaid Analytics Agent {new Date().getFullYear()}. All rights reserved.</span>
        </div>
        <p style={{ margin: 0, fontSize: '0.9rem', color: '#666' }}>
          HIPAA Compliant AI-powered Cost Reporting and Analytics Platform
        </p>
      </Footer>
    </Layout>
  );
}

export default App; 