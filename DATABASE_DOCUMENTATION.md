# Medicaid Analytics Database Documentation

## 📊 Database Overview

The Medicaid Cost Reporting and Analytics Dashboard uses SQLite for local development and demonstration purposes. This document provides comprehensive information about database structure, access methods, and management procedures.

## 🗂️ Database Information

### Basic Details
- **Database Type**: SQLite 3
- **File Location**: `./backend/medicaid_analytics.db`
- **File Size**: ~127KB (with sample data)
- **Connection String**: `sqlite:///./medicaid_analytics.db`
- **Created**: Auto-generated on first application run

### Sample Data Statistics
- **Expenditure Records**: 526 entries (25+ months of data)
- **MCO Organizations**: 5 managed care organizations
- **FMAP Rates**: 3 years of federal assistance rates (2024-2026)
- **Date Range**: January 2023 - February 2025

## 📋 Table Structures

### 1. Expenditures Table
**Purpose**: Core Medicaid expenditure tracking
```sql
CREATE TABLE expenditures (
    id INTEGER PRIMARY KEY,
    date DATETIME NOT NULL,
    service VARCHAR(100) NOT NULL,
    region VARCHAR(50) NOT NULL,
    mco VARCHAR(100) NOT NULL,
    members INTEGER NOT NULL,
    total_cost FLOAT NOT NULL,
    federal_share FLOAT,
    state_share FLOAT,
    created_at DATETIME
);
```

**Sample Data**:
| Field | Example | Description |
|-------|---------|-------------|
| date | 2024-08-15 | Expenditure date |
| service | Hospital, Pharmacy, Outpatient | Type of medical service |
| region | North, South, East, West, Central | Geographic region |
| mco | HealthyPlan, WellCare | Managed Care Organization |
| members | 1250 | Number of covered members |
| total_cost | 425000.00 | Total expenditure amount |

### 2. MCOs Table (Managed Care Organizations)
**Purpose**: MCO profile and performance data
```sql
CREATE TABLE mcos (
    id INTEGER PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    region VARCHAR(50) NOT NULL,
    members INTEGER NOT NULL,
    contract_start DATETIME,
    contract_end DATETIME,
    performance_rating FLOAT,
    created_at DATETIME
);
```

**Current MCOs**:
- HealthyPlan (North Region)
- WellCare (South Region)
- CareFirst (East Region)
- RegionalHealth (West Region)
- StateCare (Central Region)

### 3. FMAP Rates Table
**Purpose**: Federal Medical Assistance Percentage rates
```sql
CREATE TABLE fmap_rates (
    id INTEGER PRIMARY KEY,
    year INTEGER UNIQUE NOT NULL,
    fmap_rate FLOAT NOT NULL,
    created_at DATETIME
);
```

**Current Rates**:
- 2024: 62% federal funding
- 2025: 64% federal funding
- 2026: 65% federal funding

### 4. Audit Logs Table
**Purpose**: HIPAA compliance and security tracking
```sql
CREATE TABLE audit_logs (
    id INTEGER PRIMARY KEY,
    timestamp DATETIME,
    user_id VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    resource VARCHAR(200),
    details TEXT,
    ip_address VARCHAR(45),
    success INTEGER
);
```

### 5. Reports Table
**Purpose**: Generated report storage
```sql
CREATE TABLE reports (
    id INTEGER PRIMARY KEY,
    report_type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    generated_by VARCHAR(100) NOT NULL,
    generated_at DATETIME,
    parameters TEXT
);
```

## 🔌 Database Access Methods

### 1. Command Line Interface
```bash
# Navigate to project directory
cd /Users/haradeepsubhash/Client_Requirement_Dashboard

# Open database in SQLite CLI
sqlite3 backend/medicaid_analytics.db

# Essential SQLite commands
.tables                    # List all tables
.schema                   # Show table structures
.schema tablename         # Show specific table structure
.headers on               # Show column headers in output
.mode column              # Format output in columns
.quit                     # Exit SQLite CLI
```

### 2. Python/SQLAlchemy Access
```python
# Via existing application models
from backend.database import get_db, SessionLocal
from backend.models import Expenditure, MCO, FMAPRate

# Create session
session = SessionLocal()

# Query examples
expenditures = session.query(Expenditure).limit(10).all()
mcos = session.query(MCO).all()
fmap_2024 = session.query(FMAPRate).filter(FMAPRate.year == 2024).first()

# Close session
session.close()
```

### 3. Direct SQLAlchemy Connection
```python
from sqlalchemy import create_engine, text
import pandas as pd

# Create engine
engine = create_engine("sqlite:///./backend/medicaid_analytics.db")

# Execute raw SQL
with engine.connect() as conn:
    result = conn.execute(text("SELECT * FROM expenditures LIMIT 5"))
    data = result.fetchall()

# Use with pandas
df = pd.read_sql("SELECT * FROM expenditures", engine)
```

### 4. GUI Database Tools
**Recommended Tools**:
- **DB Browser for SQLite** (Free): sqlitebrowser.org
- **TablePlus** (Mac Premium): tableplus.com
- **DBeaver** (Free, Cross-platform): dbeaver.io
- **VS Code SQLite Extension**: marketplace.visualstudio.com

## 📊 Common Queries

### Analytics Queries
```sql
-- Total expenditures by service type
SELECT 
    service,
    COUNT(*) as record_count,
    SUM(total_cost) as total_expenditure,
    AVG(total_cost) as avg_expenditure,
    SUM(members) as total_members
FROM expenditures 
GROUP BY service 
ORDER BY total_expenditure DESC;

-- Monthly cost trends
SELECT 
    strftime('%Y-%m', date) as month,
    SUM(total_cost) as monthly_total,
    SUM(members) as monthly_members,
    ROUND(SUM(total_cost) / SUM(members), 2) as cost_per_member
FROM expenditures 
GROUP BY month 
ORDER BY month;

-- MCO performance comparison
SELECT 
    e.mco,
    COUNT(*) as transactions,
    SUM(e.total_cost) as total_cost,
    AVG(e.total_cost/e.members) as avg_pmpm,
    m.performance_rating
FROM expenditures e
JOIN mcos m ON e.mco = m.name
GROUP BY e.mco;

-- Regional analysis
SELECT 
    region,
    COUNT(DISTINCT mco) as mco_count,
    SUM(total_cost) as regional_total,
    SUM(members) as regional_members,
    ROUND(AVG(total_cost/members), 2) as avg_pmpm
FROM expenditures 
GROUP BY region 
ORDER BY regional_total DESC;
```

### FMAP Calculations
```sql
-- Calculate federal vs state shares
SELECT 
    e.date,
    e.service,
    e.total_cost,
    f.fmap_rate,
    ROUND(e.total_cost * f.fmap_rate, 2) as federal_share,
    ROUND(e.total_cost * (1 - f.fmap_rate), 2) as state_share
FROM expenditures e
JOIN fmap_rates f ON strftime('%Y', e.date) = CAST(f.year AS TEXT)
WHERE e.date >= '2024-01-01'
LIMIT 10;
```

## 🛠️ Database Management

### Backup Procedures
```bash
# Create backup with timestamp
cp backend/medicaid_analytics.db "backend/medicaid_analytics_$(date +%Y%m%d_%H%M%S).db"

# Scheduled backup (add to crontab)
0 2 * * * cp /path/to/medicaid_analytics.db /backup/location/medicaid_$(date +%Y%m%d).db
```

### Data Export
```bash
# Export all tables to CSV
sqlite3 -header -csv backend/medicaid_analytics.db "SELECT * FROM expenditures;" > exports/expenditures.csv
sqlite3 -header -csv backend/medicaid_analytics.db "SELECT * FROM mcos;" > exports/mcos.csv
sqlite3 -header -csv backend/medicaid_analytics.db "SELECT * FROM fmap_rates;" > exports/fmap_rates.csv

# Export with custom query
sqlite3 -header -csv backend/medicaid_analytics.db "
SELECT 
    e.date,
    e.service,
    e.region,
    e.mco,
    e.total_cost,
    m.performance_rating
FROM expenditures e
JOIN mcos m ON e.mco = m.name
WHERE e.date >= '2024-01-01'
" > exports/expenditures_with_ratings.csv
```

### Database Reset
```bash
# Remove existing database
rm backend/medicaid_analytics.db

# Regenerate with fresh sample data
cd backend
python data_loader.py

# Or restart the application (auto-creates)
python main.py
```

### Data Import
```python
# Import new data via Python
import pandas as pd
from sqlalchemy import create_engine
from datetime import datetime

engine = create_engine("sqlite:///./backend/medicaid_analytics.db")

# Import from CSV
df = pd.read_csv('new_expenditures.csv')
df.to_sql('expenditures', engine, if_exists='append', index=False)

# Import with data validation
def import_expenditures(csv_file):
    df = pd.read_csv(csv_file)
    
    # Validate required columns
    required_cols = ['date', 'service', 'region', 'mco', 'members', 'total_cost']
    if not all(col in df.columns for col in required_cols):
        raise ValueError(f"Missing required columns: {required_cols}")
    
    # Data type conversions
    df['date'] = pd.to_datetime(df['date'])
    df['members'] = df['members'].astype(int)
    df['total_cost'] = df['total_cost'].astype(float)
    
    # Import to database
    df.to_sql('expenditures', engine, if_exists='append', index=False)
    return len(df)
```

## 🔒 Security Considerations

### Current Setup (Development)
- **File-based access**: Database stored as local file
- **No authentication**: Direct file system access
- **Application-controlled**: Access via FastAPI endpoints
- **Audit logging**: All actions tracked in audit_logs table

### Production Recommendations
```python
# Migrate to PostgreSQL for production
DATABASE_URL = "postgresql://user:password@localhost:5432/medicaid_analytics"

# Add connection pooling
from sqlalchemy.pool import QueuePool
engine = create_engine(
    DATABASE_URL,
    poolclass=QueuePool,
    pool_size=10,
    max_overflow=20
)

# Implement row-level security
CREATE POLICY user_data_policy ON expenditures
FOR ALL TO application_role
USING (region = current_setting('app.user_region'));
```

### HIPAA Compliance Features
- **Audit logging**: All database operations logged
- **Data encryption**: At rest (file system level)
- **Access control**: Via application authentication
- **PHI protection**: Sample data contains no real PHI

## 📈 Performance Optimization

### Indexing Strategy
```sql
-- Current indexes (auto-created)
CREATE INDEX ix_expenditures_id ON expenditures (id);
CREATE INDEX ix_mcos_id ON mcos (id);
CREATE INDEX ix_fmap_rates_id ON fmap_rates (id);

-- Recommended additional indexes for production
CREATE INDEX idx_expenditures_date ON expenditures (date);
CREATE INDEX idx_expenditures_service ON expenditures (service);
CREATE INDEX idx_expenditures_region ON expenditures (region);
CREATE INDEX idx_expenditures_mco ON expenditures (mco);
CREATE INDEX idx_expenditures_date_service ON expenditures (date, service);
```

### Query Optimization
```sql
-- Use EXPLAIN QUERY PLAN to analyze performance
EXPLAIN QUERY PLAN 
SELECT * FROM expenditures 
WHERE date >= '2024-01-01' 
AND service = 'Hospital';

-- Optimize large aggregations
SELECT 
    service,
    SUM(total_cost) as total
FROM expenditures 
WHERE date >= '2024-01-01'
GROUP BY service;
```

## 🚀 Migration to Production Database

### PostgreSQL Migration Script
```python
import sqlite3
import psycopg2
import pandas as pd

def migrate_to_postgresql():
    # Connect to SQLite
    sqlite_conn = sqlite3.connect('backend/medicaid_analytics.db')
    
    # Connect to PostgreSQL
    pg_conn = psycopg2.connect(
        host="localhost",
        database="medicaid_analytics",
        user="username",
        password="password"
    )
    
    # Migrate each table
    tables = ['expenditures', 'mcos', 'fmap_rates', 'audit_logs', 'reports']
    
    for table in tables:
        df = pd.read_sql(f"SELECT * FROM {table}", sqlite_conn)
        df.to_sql(table, pg_conn, if_exists='replace', index=False)
        print(f"Migrated {len(df)} records from {table}")
    
    sqlite_conn.close()
    pg_conn.close()
```

## 📞 Support and Troubleshooting

### Common Issues
1. **Database locked**: Close all connections before operations
2. **Permission denied**: Check file permissions on .db file
3. **Table not found**: Run `python data_loader.py` to initialize
4. **Import errors**: Validate CSV format and column names

### Debugging Commands
```bash
# Check database integrity
sqlite3 backend/medicaid_analytics.db "PRAGMA integrity_check;"

# Analyze database statistics
sqlite3 backend/medicaid_analytics.db "ANALYZE; SELECT * FROM sqlite_stat1;"

# Check database size and page info
sqlite3 backend/medicaid_analytics.db "PRAGMA page_count; PRAGMA page_size;"
```

### Contact Information
- **Database Issues**: Check SQLite documentation
- **Application Issues**: Review FastAPI logs
- **Data Problems**: Validate against sample_data/ files
- **Performance Issues**: Consider PostgreSQL migration

## 📚 Additional Resources

- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [SQLAlchemy SQLite Guide](https://docs.sqlalchemy.org/en/14/dialects/sqlite.html)
- [FastAPI Database Tutorial](https://fastapi.tiangolo.com/tutorial/sql-databases/)
- [Pandas SQLite Integration](https://pandas.pydata.org/docs/reference/api/pandas.read_sql.html) 