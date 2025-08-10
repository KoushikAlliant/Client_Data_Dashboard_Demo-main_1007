
# Medicaid Cost Reporting and Analytics Agent

An AI-powered analytics platform for automating Medicaid financial analytics, FMAP calculations, MCO performance assessment, and CMS reporting.

## Features

- **Data Ingestion**: Upload CSV/Excel files or connect to databases
- **FMAP Calculations**: Automated Federal Medical Assistance Percentage calculations
- **MCO Performance Analysis**: Cost per member per month benchmarking
- **Interactive Dashboards**: Real-time visualizations and reporting
- **CMS Reporting**: Generate compliant reports for regulatory submission
- **HIPAA Compliance**: Secure data handling with encryption and audit logging
- **Natural Language Queries**: Ask questions in plain English

## Quick Start

### Backend Setup
```bash
# Install Python dependencies
pip install -r requirements.txt

# Start the API server
cd backend
python main.py
```

### Frontend Setup
```bash
# Install Node.js dependencies
npm install

# Start the React development server
npm start
```

### Access the Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

## Sample Data

The application includes sample Medicaid data for demonstration:
- Expenditure data by service, region, and MCO
- FMAP rates by year
- MCO member information
- Historical cost trends

## Demo Scenarios

1. "Show me FMAP trends for Q1 2025"
2. "Which MCO had the highest cost per member last year?"
3. "Forecast next quarter's Medicaid expenditures"

## Security Features

- Data encryption at rest and in transit
- Role-based access control
- Audit logging for compliance
- PHI data masking in demo mode
- HIPAA-compliant architecture

## Architecture

- **Frontend**: React with Ant Design and Plotly
- **Backend**: FastAPI with SQLAlchemy
- **Database**: SQLite (demo) / PostgreSQL (production)
- **Analytics**: Pandas, NumPy, Scikit-learn
- **Visualizations**: Plotly.js, Recharts

## Deployment Options

- On-premises deployment
- Secure cloud (AWS, Azure, GCP)
- Docker containerization
- Kubernetes orchestration
 