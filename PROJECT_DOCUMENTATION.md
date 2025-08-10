# Medicaid Cost Reporting and Analytics Dashboard - Complete Documentation

## 📋 Project Overview

The Medicaid Cost Reporting and Analytics Dashboard is an AI-powered analytics platform designed to automate Medicaid financial analytics, FMAP calculations, MCO performance assessment, and CMS reporting. This comprehensive system provides healthcare administrators with powerful tools for data-driven decision making while maintaining HIPAA compliance.

## 🏗️ System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   React/Ant     │◄──►│   FastAPI       │◄──►│   SQLite        │
│   Design        │    │   Python        │    │   (Dev)         │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐              │
         │              │   AI/ML Layer   │              │
         └──────────────►│   LLM APIs      │◄─────────────┘
                        │   Predictions   │
                        └─────────────────┘
```

### Core Components
- **Frontend**: React 18 with Ant Design UI framework
- **Backend**: FastAPI with SQLAlchemy ORM
- **Database**: SQLite (development), PostgreSQL (production)
- **AI Integration**: Multi-LLM support (OpenAI, Claude, Azure)
- **Analytics**: Pandas, NumPy, Scikit-learn
- **Visualization**: Plotly.js for interactive charts
- **Security**: HIPAA-compliant audit logging and PHI protection

## 🚀 Features

### Core Analytics
- **Expenditure Analysis**: Cost breakdowns by service, region, MCO
- **FMAP Calculations**: Automated federal/state funding splits
- **MCO Performance**: Cost per member per month analysis
- **Trend Analysis**: Historical patterns and forecasting
- **Cost Optimization**: Efficiency recommendations

### AI-Powered Capabilities
- **Natural Language Queries**: Ask questions in plain English
- **Predictive Analytics**: ML-based cost forecasting
- **Anomaly Detection**: Unusual spending pattern identification
- **Smart Insights**: AI-generated recommendations

### User Interface
- **Interactive Dashboard**: Real-time metrics and visualizations
- **Data Upload**: CSV/Excel file processing
- **Report Generation**: CMS-compliant report creation
- **Query Interface**: Advanced filtering and search
- **Export Options**: PDF, Excel, CSV downloads

### Security & Compliance
- **HIPAA Compliance**: Audit trails and data protection
- **User Authentication**: Secure access control
- **Data Encryption**: At rest and in transit
- **PHI Masking**: Protected health information filtering

## 📁 Project Structure

```
Client_Requirement_Dashboard/
├── backend/                    # FastAPI backend
│   ├── main.py                # Main application entry
│   ├── models.py              # Database models
│   ├── database.py            # Database configuration
│   ├── analytics.py           # Core analytics logic
│   ├── security.py            # Security utilities
│   ├── data_loader.py         # Sample data generator
│   ├── requirements.txt       # Python dependencies
│   └── medicaid_analytics.db  # SQLite database
├── src/                       # React frontend
│   ├── App.js                 # Main application component
│   ├── components/            # React components
│   │   ├── Dashboard.js       # Main dashboard
│   │   ├── Analytics.js       # Analytics views
│   │   ├── DataUpload.js      # File upload interface
│   │   ├── QueryInterface.js  # Natural language queries
│   │   └── Reports.js         # Report generation
│   ├── services/              # API services
│   │   └── api.js            # Backend communication
│   ├── index.js              # React entry point
│   └── index.css             # Global styles
├── sample_data/               # Demo data files
│   ├── expenditures.csv      # Sample expenditure data
│   ├── fmap_rates.csv        # FMAP rate data
│   └── mco_info.csv          # MCO information
├── public/                    # Static assets
├── build/                     # Production build
├── docs/                      # Documentation
├── docker-compose.yml         # Container orchestration
├── Dockerfile.frontend        # Frontend container
├── package.json              # Node.js dependencies
└── README.md                 # Project overview
```

## 🛠️ Technology Stack

### Frontend Technologies
- **React 18**: Modern JavaScript framework
- **Ant Design 5**: Enterprise UI components
- **Plotly.js**: Interactive data visualizations
- **Axios**: HTTP client for API calls
- **React Hooks**: Modern state management

### Backend Technologies
- **FastAPI**: High-performance Python web framework
- **SQLAlchemy**: Object-relational mapping
- **Pandas**: Data manipulation and analysis
- **NumPy**: Numerical computing
- **Scikit-learn**: Machine learning algorithms
- **Uvicorn**: ASGI server implementation

### Database & Storage
- **SQLite**: Development database
- **PostgreSQL**: Production database (recommended)
- **Redis**: Caching layer (optional)
- **File Storage**: CSV/Excel processing

### AI/ML Integration
- **OpenAI GPT-4**: Advanced language model
- **Anthropic Claude**: Safety-focused AI
- **Azure OpenAI**: Enterprise AI services
- **Groq**: High-speed inference

### DevOps & Deployment
- **Docker**: Containerization
- **Docker Compose**: Multi-service orchestration
- **Netlify**: Frontend deployment
- **Railway/Heroku**: Backend deployment
- **GitHub**: Version control and CI/CD

## 📊 Database Schema

### Tables Overview
1. **expenditures** (526 records): Core Medicaid cost data
2. **mcos** (5 records): Managed Care Organization profiles
3. **fmap_rates** (3 records): Federal assistance percentages
4. **audit_logs**: HIPAA compliance tracking
5. **reports**: Generated report storage

### Key Relationships
```sql
expenditures.mco → mcos.name
expenditures.year → fmap_rates.year
```

### Sample Data Range
- **Time Period**: January 2023 - February 2025
- **Regions**: North, South, East, West, Central
- **Services**: Hospital, Pharmacy, Outpatient, Emergency, Mental Health
- **MCOs**: HealthyPlan, WellCare, CareFirst, RegionalHealth, StateCare

## 🔧 Installation & Setup

### Prerequisites
- **Node.js** 18+ and npm 9+
- **Python** 3.9+ with pip
- **Git** for version control
- **SQLite** (included with Python)

### Local Development Setup

#### 1. Clone Repository
```bash
git clone https://github.com/haradeep123/Client_Data_Dashboard_Demo.git
cd Client_Data_Dashboard_Demo
```

#### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt
python main.py  # Starts on http://localhost:8000
```

#### 3. Frontend Setup
```bash
npm install
npm start  # Starts on http://localhost:3000
```

#### 4. Quick Start Script
```bash
chmod +x start.sh
./start.sh  # Starts both backend and frontend
```

### Environment Variables
```bash
# Backend (.env)
DATABASE_URL=sqlite:///./medicaid_analytics.db
SECRET_KEY=your-secret-key-here
ENVIRONMENT=development

# LLM APIs (optional)
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
AZURE_OPENAI_KEY=...

# Frontend (.env.local)
REACT_APP_API_URL=http://localhost:8000
REACT_APP_ENVIRONMENT=development
```

## 🚀 Deployment Guide

### Frontend Deployment (Netlify)
1. Build the application: `npm run build`
2. Deploy to Netlify Drop or connect GitHub repository
3. Set environment variables: `REACT_APP_API_URL`

### Backend Deployment (Railway/Heroku)
1. Create account on deployment platform
2. Connect GitHub repository
3. Set environment variables
4. Deploy with automatic builds

### Docker Deployment
```bash
# Development
docker-compose up --build

# Production
docker-compose -f docker-compose.prod.yml up --build
```

### Full Stack Deployment Options
- **Vercel + Railway**: Frontend on Vercel, Backend on Railway
- **Netlify + Heroku**: Frontend on Netlify, Backend on Heroku
- **AWS/Azure/GCP**: Full cloud deployment with managed services

## 📊 API Documentation

### Core Endpoints

#### Dashboard Data
```
GET /api/dashboard
Returns: Complete dashboard metrics and visualizations
```

#### Analytics
```
GET /api/analytics/expenditures?start_date=2024-01-01&end_date=2024-12-31
GET /api/analytics/mco-performance
GET /api/analytics/cost-trends
```

#### File Upload
```
POST /api/upload
Body: multipart/form-data with file and data_type
```

#### Natural Language Queries
```
POST /api/query
Body: {"query": "Show me FMAP trends for 2024"}
```

#### Reports
```
POST /api/reports/generate
Body: {"report_type": "cms_quarterly", "parameters": {...}}
```

### Authentication
```
POST /api/auth/login
POST /api/auth/logout
GET /api/auth/user
```

## 🧪 Testing

### Frontend Testing
```bash
npm test                    # Run test suite
npm run test:coverage      # Coverage report
npm run test:watch         # Watch mode
```

### Backend Testing
```bash
pytest                     # Run all tests
pytest tests/test_api.py   # Specific test file
pytest --cov=backend       # Coverage report
```

### Integration Testing
```bash
# API health check
curl http://localhost:8000/health

# Database connection
sqlite3 backend/medicaid_analytics.db ".tables"

# File upload test
curl -X POST -F "file=@sample_data/expenditures.csv" \
     -F "data_type=expenditures" \
     http://localhost:8000/api/upload
```

## 🔒 Security Implementation

### HIPAA Compliance Features
- **Audit Logging**: All actions tracked with timestamps
- **Data Encryption**: Database and file encryption
- **Access Control**: Role-based permissions
- **PHI Protection**: No real health information in demos

### Security Best Practices
```python
# Data sanitization before LLM processing
def sanitize_for_llm(data):
    # Remove PHI fields
    protected_fields = ['ssn', 'member_id', 'patient_name']
    for field in protected_fields:
        if field in data:
            data[field] = "[REDACTED]"
    return data

# Audit logging
def log_user_action(user_id, action, resource, success):
    audit_log = AuditLog(
        user_id=user_id,
        action=action,
        resource=resource,
        timestamp=datetime.utcnow(),
        success=success
    )
    db.add(audit_log)
    db.commit()
```

## 📈 Performance Optimization

### Database Optimization
- **Indexing**: Strategic indexes on frequently queried columns
- **Query Optimization**: Efficient SQL queries with proper joins
- **Connection Pooling**: For production database connections

### Frontend Optimization
- **Code Splitting**: Lazy loading of components
- **Memoization**: React.memo for expensive components
- **Bundle Optimization**: Tree shaking and minification

### Caching Strategy
- **API Caching**: Redis for frequently requested data
- **Browser Caching**: Static asset caching
- **Query Caching**: Database query result caching

## 🐛 Troubleshooting

### Common Issues

#### Database Connection Issues
```bash
# Check database exists
ls -la backend/medicaid_analytics.db

# Test database connection
python -c "from backend.database import engine; print(engine.execute('SELECT 1').scalar())"
```

#### Frontend Build Issues
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install

# Check for dependency conflicts
npm audit
npm audit fix
```

#### API Connection Issues
```bash
# Test backend health
curl http://localhost:8000/health

# Check CORS settings
curl -H "Origin: http://localhost:3000" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: X-Requested-With" \
     -X OPTIONS http://localhost:8000/api/dashboard
```

### Debug Mode
```bash
# Backend debug mode
cd backend
python -m debugpy --listen 5678 --wait-for-client main.py

# Frontend debug mode
npm start  # Automatically includes source maps
```

## 🔄 Maintenance

### Regular Maintenance Tasks
- **Database Backups**: Daily automated backups
- **Log Rotation**: Weekly log cleanup
- **Dependency Updates**: Monthly security updates
- **Performance Monitoring**: Continuous monitoring

### Backup Procedures
```bash
# Database backup
cp backend/medicaid_analytics.db "backups/medicaid_$(date +%Y%m%d).db"

# Full project backup
tar -czf "project_backup_$(date +%Y%m%d).tar.gz" \
    --exclude=node_modules \
    --exclude=.git \
    --exclude=build .
```

### Monitoring & Alerts
- **Uptime Monitoring**: Service availability checks
- **Error Tracking**: Application error logging
- **Performance Metrics**: Response time monitoring
- **Usage Analytics**: User activity tracking

## 📚 Resources & References

### Documentation Links
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [React Documentation](https://react.dev/)
- [Ant Design Components](https://ant.design/components/overview/)
- [SQLAlchemy Guide](https://docs.sqlalchemy.org/)
- [Plotly.js Documentation](https://plotly.com/javascript/)

### Healthcare Standards
- [HIPAA Security Rule](https://www.hhs.gov/hipaa/for-professionals/security/)
- [CMS Reporting Guidelines](https://www.cms.gov/research-statistics-data-and-systems)
- [FMAP Information](https://www.medicaid.gov/federal-policy-guidance/federal-medical-assistance-percentages/)

### Development Resources
- [GitHub Repository](https://github.com/haradeep123/Client_Data_Dashboard_Demo)
- [API Documentation](http://localhost:8000/docs)
- [Database Schema](./DATABASE_DOCUMENTATION.md)
- [LLM Architecture](./LLM_ARCHITECTURE.md)

## 📞 Support

### Getting Help
- **Documentation**: Check this guide and linked resources
- **GitHub Issues**: Report bugs and feature requests
- **API Docs**: Interactive API documentation at `/docs`
- **Database Queries**: Use SQLite CLI or GUI tools

### Contributing
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

### Version History
- **v1.0.0**: Initial release with core features
- **v1.1.0**: Added LLM integration capabilities
- **v1.2.0**: Enhanced security and HIPAA compliance
- **Current**: Latest development version

---

*This documentation is maintained as part of the Medicaid Cost Reporting and Analytics Dashboard project. For the most up-to-date information, please refer to the GitHub repository.* 