# Medicaid Analytics Dashboard - API Documentation

## 🔗 Base URLs

- **Development**: `http://localhost:8000`
- **Production**: `https://your-backend-domain.com`
- **Interactive Docs**: `http://localhost:8000/docs`

## 🔐 Authentication

The API uses session-based authentication for most endpoints. Some demo endpoints are publicly accessible.

```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "password"
}
```

## 📊 Dashboard Endpoints

### Get Dashboard Data
Returns complete dashboard metrics and visualizations.

```http
GET /api/dashboard
```

**Response Example:**
```json
{
  "expenditures": {
    "total_cost": 12500000.00,
    "total_members": 15000,
    "cost_per_member": 833.33,
    "service_breakdown": {
      "Hospital": 6250000.00,
      "Pharmacy": 3125000.00,
      "Outpatient": 1875000.00,
      "Emergency": 937500.00,
      "Mental Health": 312500.00
    },
    "regional_breakdown": {
      "North": 3750000.00,
      "South": 3125000.00,
      "East": 2500000.00,
      "West": 1875000.00,
      "Central": 1250000.00
    },
    "mco_breakdown": [
      {
        "mco": "HealthyPlan",
        "total_cost": 4200000.00,
        "members": 5000,
        "cost_per_member": 840.00
      }
    ]
  },
  "fmap_analysis": {
    "current_rate": 0.64,
    "federal_share": 8000000.00,
    "state_share": 4500000.00,
    "annual_savings": 320000.00
  },
  "mco_performance": {
    "efficiency_scores": [
      {
        "mco": "HealthyPlan",
        "efficiency_score": 0.92,
        "cost_trend": "decreasing",
        "member_satisfaction": 4.5
      }
    ],
    "service_efficiency": {
      "Hospital": 0.85,
      "Pharmacy": 0.78,
      "Outpatient": 0.91
    }
  },
  "trends": {
    "overall_trends": [
      {
        "month": "2024-01",
        "total_cost": 1050000.00,
        "members": 15000,
        "cost_per_member": 70.00
      }
    ],
    "service_trends": {
      "Hospital": [
        {"month": "2024-01", "cost": 525000.00}
      ]
    }
  }
}
```

### Get Health Check
Simple health check endpoint.

```http
GET /api/health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-08-04T12:00:00Z",
  "database": "connected",
  "version": "1.0.0"
}
```

## 📈 Analytics Endpoints

### Expenditure Analysis
Analyze expenditures with optional date filtering.

```http
GET /api/analytics/expenditures?start_date=2024-01-01&end_date=2024-12-31&region=North&service=Hospital
```

**Query Parameters:**
- `start_date` (optional): ISO date string
- `end_date` (optional): ISO date string
- `region` (optional): Filter by region
- `service` (optional): Filter by service type
- `mco` (optional): Filter by MCO

**Response:**
```json
{
  "total_expenditures": 8500000.00,
  "record_count": 234,
  "date_range": {
    "start": "2024-01-01",
    "end": "2024-12-31"
  },
  "service_breakdown": {
    "Hospital": 4250000.00,
    "Pharmacy": 2125000.00
  },
  "monthly_trends": [
    {
      "month": "2024-01",
      "total": 850000.00,
      "count": 23
    }
  ],
  "regional_analysis": {
    "North": 2550000.00,
    "South": 2125000.00
  }
}
```

### MCO Performance Analysis
Analyze Managed Care Organization performance metrics.

```http
GET /api/analytics/mco-performance?timeframe=12months
```

**Query Parameters:**
- `timeframe`: `3months`, `6months`, `12months`, `24months`
- `region` (optional): Filter by region

**Response:**
```json
{
  "performance_summary": [
    {
      "mco": "HealthyPlan",
      "region": "North",
      "total_cost": 4200000.00,
      "members": 5000,
      "pmpm": 70.00,
      "efficiency_score": 0.92,
      "cost_trend": "decreasing",
      "performance_rating": 4.5,
      "quality_metrics": {
        "member_satisfaction": 4.5,
        "care_coordination": 4.2,
        "preventive_care": 4.0
      }
    }
  ],
  "benchmarks": {
    "average_pmpm": 75.50,
    "top_performer_pmpm": 65.00,
    "efficiency_threshold": 0.85
  },
  "trends": {
    "cost_efficiency": [
      {"month": "2024-01", "average_efficiency": 0.89}
    ]
  }
}
```

### Cost Trends Analysis
Analyze cost trends and patterns over time.

```http
GET /api/analytics/cost-trends?granularity=monthly&forecast=true
```

**Query Parameters:**
- `granularity`: `daily`, `weekly`, `monthly`, `quarterly`
- `forecast` (optional): Include ML-based forecasting
- `service` (optional): Focus on specific service
- `region` (optional): Regional trends

**Response:**
```json
{
  "historical_trends": [
    {
      "period": "2024-01",
      "total_cost": 1050000.00,
      "cost_per_member": 70.00,
      "member_count": 15000,
      "growth_rate": 0.025
    }
  ],
  "forecasts": [
    {
      "period": "2024-09",
      "predicted_cost": 1100000.00,
      "confidence_interval": {
        "lower": 1050000.00,
        "upper": 1150000.00
      },
      "confidence": 0.85
    }
  ],
  "key_insights": [
    "Hospital costs showing 5% monthly growth",
    "Pharmacy costs stabilizing after Q1 spike",
    "Regional variations suggest optimization opportunities"
  ],
  "anomalies": [
    {
      "period": "2024-03",
      "service": "Emergency",
      "deviation": 0.35,
      "description": "Unusual spike in emergency visits"
    }
  ]
}
```

## 🤖 AI/LLM Endpoints

### Natural Language Query
Process natural language questions about Medicaid data.

```http
POST /api/query
Content-Type: application/json

{
  "query": "What was the cost per member for HealthyPlan in Q1 2024?",
  "context": {
    "region": "North",
    "timeframe": "Q1 2024"
  }
}
```

**Response:**
```json
{
  "answer": "HealthyPlan's cost per member in Q1 2024 was $68.50, which is 8.5% below the regional average of $74.89.",
  "data": {
    "healthyplan_pmpm": 68.50,
    "regional_average": 74.89,
    "variance": -8.5,
    "member_count": 5000,
    "total_cost": 342500.00
  },
  "visualizations": [
    {
      "type": "bar_chart",
      "title": "Q1 2024 PMPM Comparison",
      "data": {
        "categories": ["HealthyPlan", "Regional Avg"],
        "values": [68.50, 74.89]
      }
    }
  ],
  "confidence": 0.95,
  "data_sources": ["expenditures", "mcos"],
  "follow_up_questions": [
    "What factors contributed to HealthyPlan's lower costs?",
    "How does this compare to Q1 2023?"
  ]
}
```

### LLM Cost Prediction
Generate AI-powered cost predictions and insights.

```http
POST /api/llm/predict-costs
Content-Type: application/json

{
  "time_period": "3 months",
  "regions": ["North", "South"],
  "llm_provider": "openai",
  "query": "Predict next quarter Medicaid costs with confidence intervals"
}
```

**Response:**
```json
{
  "prediction": {
    "total_cost": 3450000.00,
    "margin_of_error": 12,
    "pmpm": 72.50,
    "pmpm_trend": "increasing",
    "risk_factors": [
      "Seasonal flu impact on ER visits",
      "New specialty drug approvals",
      "Aging member demographics"
    ],
    "recommendations": [
      "Increase preventive care focus to reduce ER utilization",
      "Review pharmacy formulary for cost optimization",
      "Implement care coordination for high-risk members"
    ]
  },
  "confidence": 0.87,
  "context_summary": {
    "period": "3 months",
    "regions": ["North", "South"],
    "timestamp": "2024-08-04T12:00:00Z"
  },
  "generated_at": "2024-08-04T12:00:00Z"
}
```

## 📤 File Upload Endpoints

### Upload Data Files
Upload CSV or Excel files with Medicaid data.

```http
POST /api/upload
Content-Type: multipart/form-data

form-data:
  file: [binary file data]
  data_type: "expenditures"
```

**Form Parameters:**
- `file`: CSV or Excel file
- `data_type`: `expenditures`, `fmap_rates`, `mco_info`

**Response:**
```json
{
  "success": true,
  "message": "File uploaded and processed successfully",
  "file_info": {
    "filename": "expenditures_q2_2024.csv",
    "size": 45678,
    "rows_processed": 234,
    "data_type": "expenditures"
  },
  "validation_results": {
    "valid_rows": 234,
    "invalid_rows": 0,
    "warnings": []
  },
  "preview": [
    {
      "date": "2024-04-01",
      "service": "Hospital",
      "region": "North",
      "mco": "HealthyPlan",
      "members": 1200,
      "total_cost": 84000.00
    }
  ]
}
```

### Get Upload History
View history of uploaded files.

```http
GET /api/uploads/history?limit=10&offset=0
```

**Response:**
```json
{
  "uploads": [
    {
      "id": 123,
      "filename": "expenditures_q2_2024.csv",
      "data_type": "expenditures",
      "uploaded_at": "2024-08-04T10:30:00Z",
      "uploaded_by": "admin",
      "rows_processed": 234,
      "status": "completed"
    }
  ],
  "total": 25,
  "limit": 10,
  "offset": 0
}
```

## 📄 Reports Endpoints

### Generate Report
Create CMS-compliant reports.

```http
POST /api/reports/generate
Content-Type: application/json

{
  "report_type": "cms_quarterly",
  "parameters": {
    "quarter": "Q2",
    "year": 2024,
    "regions": ["North", "South"],
    "format": "pdf"
  }
}
```

**Response:**
```json
{
  "report_id": "rpt_456789",
  "status": "generating",
  "estimated_completion": "2024-08-04T12:05:00Z",
  "download_url": "/api/reports/download/rpt_456789",
  "parameters": {
    "report_type": "cms_quarterly",
    "quarter": "Q2",
    "year": 2024,
    "format": "pdf"
  }
}
```

### Download Report
Download a generated report.

```http
GET /api/reports/download/{report_id}
```

**Response:**
Binary file content with appropriate Content-Type header.

### List Reports
Get list of available reports.

```http
GET /api/reports?status=completed&limit=20
```

**Response:**
```json
{
  "reports": [
    {
      "id": "rpt_456789",
      "title": "Q2 2024 CMS Quarterly Report",
      "report_type": "cms_quarterly",
      "status": "completed",
      "generated_at": "2024-08-04T12:05:00Z",
      "generated_by": "admin",
      "file_size": 2458000,
      "download_count": 3
    }
  ],
  "total": 15,
  "limit": 20
}
```

## 🔍 Search & Filter Endpoints

### Advanced Search
Search across all data with advanced filters.

```http
POST /api/search
Content-Type: application/json

{
  "query": "hospital costs north region",
  "filters": {
    "date_range": {
      "start": "2024-01-01",
      "end": "2024-06-30"
    },
    "cost_range": {
      "min": 50000,
      "max": 500000
    },
    "services": ["Hospital", "Emergency"],
    "regions": ["North"]
  },
  "sort": {
    "field": "total_cost",
    "order": "desc"
  },
  "pagination": {
    "page": 1,
    "per_page": 50
  }
}
```

## 🔧 Admin Endpoints

### System Status
Get detailed system status and metrics.

```http
GET /api/admin/status
Authorization: Bearer {admin_token}
```

**Response:**
```json
{
  "system": {
    "status": "healthy",
    "uptime": 172800,
    "version": "1.0.0"
  },
  "database": {
    "status": "connected",
    "records": {
      "expenditures": 526,
      "mcos": 5,
      "fmap_rates": 3
    },
    "size": "127KB"
  },
  "performance": {
    "avg_response_time": 245,
    "requests_per_minute": 45,
    "error_rate": 0.02
  },
  "resources": {
    "memory_usage": 78.5,
    "cpu_usage": 23.1,
    "disk_usage": 45.2
  }
}
```

## ❌ Error Responses

All endpoints return standardized error responses:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid date format provided",
    "details": {
      "field": "start_date",
      "expected": "YYYY-MM-DD",
      "received": "01/01/2024"
    },
    "timestamp": "2024-08-04T12:00:00Z",
    "request_id": "req_123456"
  }
}
```

### Common Error Codes
- `400 BAD_REQUEST`: Invalid request parameters
- `401 UNAUTHORIZED`: Authentication required
- `403 FORBIDDEN`: Insufficient permissions
- `404 NOT_FOUND`: Resource not found
- `422 VALIDATION_ERROR`: Data validation failed
- `429 RATE_LIMITED`: Too many requests
- `500 INTERNAL_ERROR`: Server error

## 📏 Rate Limiting

API endpoints are rate limited to ensure fair usage:

- **Standard endpoints**: 100 requests per minute
- **LLM endpoints**: 20 requests per minute
- **File upload**: 10 uploads per minute
- **Report generation**: 5 reports per minute

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1691155200
```

## 🔄 Pagination

List endpoints support pagination:

```http
GET /api/expenditures?page=2&per_page=50&sort=date&order=desc
```

**Response includes pagination metadata:**
```json
{
  "data": [...],
  "pagination": {
    "page": 2,
    "per_page": 50,
    "total": 526,
    "pages": 11,
    "has_next": true,
    "has_prev": true
  }
}
```

## 📊 Webhooks (Optional)

Register webhooks for real-time notifications:

```http
POST /api/webhooks
Content-Type: application/json

{
  "url": "https://your-app.com/webhook",
  "events": ["file_uploaded", "report_generated"],
  "secret": "webhook_secret_key"
}
```

## 📚 SDK Examples

### Python SDK
```python
import requests

class MedicaidAPI:
    def __init__(self, base_url, api_key=None):
        self.base_url = base_url
        self.session = requests.Session()
        if api_key:
            self.session.headers.update({'Authorization': f'Bearer {api_key}'})
    
    def get_dashboard(self):
        response = self.session.get(f'{self.base_url}/api/dashboard')
        return response.json()
    
    def upload_file(self, file_path, data_type):
        with open(file_path, 'rb') as f:
            files = {'file': f}
            data = {'data_type': data_type}
            response = self.session.post(
                f'{self.base_url}/api/upload',
                files=files,
                data=data
            )
        return response.json()

# Usage
api = MedicaidAPI('http://localhost:8000')
dashboard = api.get_dashboard()
```

### JavaScript SDK
```javascript
class MedicaidAPI {
    constructor(baseURL, apiKey = null) {
        this.baseURL = baseURL;
        this.headers = {
            'Content-Type': 'application/json',
            ...(apiKey && { 'Authorization': `Bearer ${apiKey}` })
        };
    }
    
    async getDashboard() {
        const response = await fetch(`${this.baseURL}/api/dashboard`, {
            headers: this.headers
        });
        return response.json();
    }
    
    async queryNaturalLanguage(query) {
        const response = await fetch(`${this.baseURL}/api/query`, {
            method: 'POST',
            headers: this.headers,
            body: JSON.stringify({ query })
        });
        return response.json();
    }
}

// Usage
const api = new MedicaidAPI('http://localhost:8000');
const dashboard = await api.getDashboard();
```

---

*For the most up-to-date API documentation, visit the interactive docs at `/docs` when running the application.* 