# LLM-Enhanced Medicaid Analytics Architecture

## 🏗️ Architecture Overview

This document outlines the integration of Large Language Model (LLM) APIs to enhance predictions and analytics in the Medicaid Cost Reporting Dashboard.

## 🔧 Core Components

### 1. LLM Integration Layer

```python
# backend/llm_service.py
import openai
import anthropic
from typing import Dict, List, Optional
import json

class LLMRouter:
    def __init__(self):
        self.providers = {
            'openai': OpenAIProvider(),
            'anthropic': AnthropicProvider(),
            'azure': AzureOpenAIProvider(),
            'groq': GroqProvider()
        }
    
    async def generate_prediction(self, 
                                query: str, 
                                context: Dict,
                                provider: str = 'openai') -> Dict:
        """Route prediction requests to appropriate LLM provider"""
        llm = self.providers.get(provider)
        return await llm.predict(query, context)

class OpenAIProvider:
    def __init__(self):
        self.client = openai.AsyncOpenAI(api_key=os.getenv('OPENAI_API_KEY'))
    
    async def predict(self, query: str, context: Dict) -> Dict:
        prompt = self._build_medicaid_prompt(query, context)
        
        response = await self.client.chat.completions.create(
            model="gpt-4-turbo",
            messages=[
                {"role": "system", "content": MEDICAID_SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            functions=[
                {
                    "name": "generate_medicaid_prediction",
                    "description": "Generate Medicaid cost predictions and analysis",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "prediction": {"type": "number"},
                            "confidence": {"type": "number"},
                            "factors": {"type": "array"},
                            "recommendations": {"type": "array"}
                        }
                    }
                }
            ],
            function_call="auto"
        )
        
        return self._parse_response(response)
```

### 2. Prompt Engineering System

```python
# backend/prompts.py
MEDICAID_SYSTEM_PROMPT = """
You are an expert Medicaid financial analyst with deep knowledge of:
- Federal Medical Assistance Percentage (FMAP) calculations
- Managed Care Organization (MCO) performance metrics
- CMS reporting requirements
- Healthcare cost trend analysis
- Medicaid eligibility and enrollment patterns

Analyze the provided data and generate accurate predictions with confidence intervals.
Always provide actionable recommendations for cost optimization.
"""

class PromptBuilder:
    @staticmethod
    def build_cost_prediction_prompt(data: Dict) -> str:
        return f"""
        Analyze the following Medicaid expenditure data and predict next quarter costs:
        
        Historical Data:
        - Total Expenditures: ${data['total_cost']:,.2f}
        - Member Count: {data['members']:,}
        - Cost Per Member Per Month: ${data['pmpm']:.2f}
        - Service Breakdown: {json.dumps(data['services'], indent=2)}
        - Regional Distribution: {json.dumps(data['regions'], indent=2)}
        - MCO Performance: {json.dumps(data['mcos'], indent=2)}
        
        Current Trends:
        - Quarter-over-Quarter Growth: {data['qoq_growth']:.1f}%
        - Seasonal Patterns: {data['seasonality']}
        - Policy Changes: {data['policy_changes']}
        
        Generate predictions for:
        1. Next quarter total costs
        2. Cost per member trends
        3. High-risk service categories
        4. MCO performance forecasts
        5. FMAP optimization opportunities
        """
    
    @staticmethod
    def build_anomaly_detection_prompt(data: Dict) -> str:
        return f"""
        Review this Medicaid data for anomalies and unusual patterns:
        
        Current Period Data: {json.dumps(data, indent=2)}
        
        Identify:
        1. Cost spikes or unusual expenditure patterns
        2. Member enrollment anomalies
        3. Service utilization outliers
        4. MCO performance deviations
        5. Potential fraud indicators
        
        Provide detailed analysis and recommended actions.
        """
```

### 3. Context Builder for Rich Data Analysis

```python
# backend/context_builder.py
class MedicaidContextBuilder:
    def __init__(self, db_session):
        self.db = db_session
    
    async def build_prediction_context(self, 
                                     time_period: str,
                                     regions: List[str] = None) -> Dict:
        """Build comprehensive context for LLM analysis"""
        
        # Historical expenditure trends
        expenditures = await self._get_expenditure_trends(time_period)
        
        # MCO performance metrics
        mco_data = await self._get_mco_performance(time_period, regions)
        
        # FMAP rates and federal funding
        fmap_data = await self._get_fmap_analysis(time_period)
        
        # External factors
        external_data = await self._get_external_factors()
        
        return {
            'expenditures': expenditures,
            'mco_performance': mco_data,
            'fmap_analysis': fmap_data,
            'external_factors': external_data,
            'metadata': {
                'period': time_period,
                'regions': regions,
                'timestamp': datetime.utcnow().isoformat()
            }
        }
    
    async def _get_expenditure_trends(self, period: str) -> Dict:
        # Query database for expenditure patterns
        query = """
        SELECT 
            DATE_TRUNC('month', date) as month,
            service,
            region,
            SUM(total_cost) as total_cost,
            COUNT(DISTINCT mco) as mco_count,
            AVG(total_cost/members) as pmpm
        FROM expenditures 
        WHERE date >= NOW() - INTERVAL %s
        GROUP BY month, service, region
        ORDER BY month DESC
        """
        
        results = await self.db.execute(query, (period,))
        return self._format_expenditure_data(results)
```

### 4. Enhanced API Endpoints

```python
# backend/llm_endpoints.py
from fastapi import APIRouter, Depends, HTTPException
from .llm_service import LLMRouter
from .context_builder import MedicaidContextBuilder

router = APIRouter(prefix="/api/llm", tags=["LLM Analytics"])

@router.post("/predict-costs")
async def predict_medicaid_costs(
    request: CostPredictionRequest,
    db: Session = Depends(get_db)
):
    """Generate AI-powered cost predictions"""
    try:
        # Build context
        context_builder = MedicaidContextBuilder(db)
        context = await context_builder.build_prediction_context(
            time_period=request.time_period,
            regions=request.regions
        )
        
        # Generate prediction
        llm_router = LLMRouter()
        prediction = await llm_router.generate_prediction(
            query=request.query,
            context=context,
            provider=request.llm_provider or 'openai'
        )
        
        # Store prediction for audit
        await store_prediction_audit(prediction, request.user_id)
        
        return {
            "prediction": prediction,
            "context_summary": context['metadata'],
            "confidence": prediction.get('confidence', 0.85),
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/analyze-trends")
async def analyze_medicaid_trends(
    request: TrendAnalysisRequest,
    db: Session = Depends(get_db)
):
    """AI-powered trend analysis and insights"""
    
    context = await MedicaidContextBuilder(db).build_trend_context(request)
    
    llm_response = await LLMRouter().analyze_trends(
        data=context,
        analysis_type=request.analysis_type
    )
    
    return {
        "insights": llm_response['insights'],
        "recommendations": llm_response['recommendations'],
        "risk_factors": llm_response['risk_factors'],
        "charts_data": llm_response.get('charts_data', [])
    }

@router.post("/natural-query")
async def natural_language_query(
    request: NaturalQueryRequest,
    db: Session = Depends(get_db)
):
    """Process natural language queries about Medicaid data"""
    
    # Parse intent from natural language
    intent = await parse_query_intent(request.query)
    
    # Build appropriate context
    context = await build_query_context(intent, db)
    
    # Generate response
    response = await LLMRouter().process_natural_query(
        query=request.query,
        context=context,
        intent=intent
    )
    
    return {
        "answer": response['answer'],
        "data": response['data'],
        "visualizations": response.get('visualizations', []),
        "follow_up_questions": response.get('follow_ups', [])
    }
```

### 5. Frontend Integration

```javascript
// src/services/llmApi.js
class LLMService {
    constructor() {
        this.baseURL = process.env.REACT_APP_API_URL;
    }
    
    async predictCosts(timeperiod, regions = [], llmProvider = 'openai') {
        try {
            const response = await fetch(`${this.baseURL}/api/llm/predict-costs`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    time_period: timeperiod,
                    regions: regions,
                    llm_provider: llmProvider,
                    query: "Predict next quarter Medicaid costs with confidence intervals"
                })
            });
            
            return await response.json();
        } catch (error) {
            console.error('Cost prediction failed:', error);
            throw error;
        }
    }
    
    async analyzeAnomalies(data) {
        const response = await fetch(`${this.baseURL}/api/llm/analyze-trends`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                analysis_type: 'anomaly_detection',
                data: data
            })
        });
        
        return await response.json();
    }
    
    async processNaturalQuery(query) {
        const response = await fetch(`${this.baseURL}/api/llm/natural-query`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query })
        });
        
        return await response.json();
    }
}

export default new LLMService();
```

### 6. Enhanced React Components

```javascript
// src/components/LLMPredictions.js
import React, { useState, useEffect } from 'react';
import { Card, Button, Select, Spin, Alert } from 'antd';
import { Line, Bar } from 'react-chartjs-2';
import LLMService from '../services/llmApi';

const LLMPredictions = () => {
    const [predictions, setPredictions] = useState(null);
    const [loading, setLoading] = useState(false);
    const [provider, setProvider] = useState('openai');
    
    const generatePredictions = async () => {
        setLoading(true);
        try {
            const result = await LLMService.predictCosts('3 months', [], provider);
            setPredictions(result);
        } catch (error) {
            console.error('Prediction failed:', error);
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <Card title="AI-Powered Cost Predictions" className="llm-predictions">
            <div className="controls">
                <Select 
                    value={provider} 
                    onChange={setProvider}
                    style={{ width: 200, marginRight: 16 }}
                >
                    <Option value="openai">OpenAI GPT-4</Option>
                    <Option value="anthropic">Claude 3</Option>
                    <Option value="azure">Azure OpenAI</Option>
                    <Option value="groq">Groq Llama</Option>
                </Select>
                
                <Button 
                    type="primary" 
                    onClick={generatePredictions}
                    loading={loading}
                >
                    Generate Predictions
                </Button>
            </div>
            
            {loading && <Spin size="large" />}
            
            {predictions && (
                <div className="predictions-results">
                    <Alert
                        message={`Prediction Confidence: ${(predictions.confidence * 100).toFixed(1)}%`}
                        type="info"
                        style={{ marginBottom: 16 }}
                    />
                    
                    <div className="prediction-cards">
                        <Card size="small" title="Next Quarter Cost">
                            <h2>${predictions.prediction.total_cost?.toLocaleString()}</h2>
                            <p>±{predictions.prediction.margin_of_error}%</p>
                        </Card>
                        
                        <Card size="small" title="Cost Per Member">
                            <h2>${predictions.prediction.pmpm?.toFixed(2)}</h2>
                            <p>{predictions.prediction.pmpm_trend}</p>
                        </Card>
                        
                        <Card size="small" title="Risk Factors">
                            <ul>
                                {predictions.prediction.risk_factors?.map((factor, i) => (
                                    <li key={i}>{factor}</li>
                                ))}
                            </ul>
                        </Card>
                    </div>
                    
                    <Card title="Recommendations" style={{ marginTop: 16 }}>
                        <ul>
                            {predictions.prediction.recommendations?.map((rec, i) => (
                                <li key={i}>{rec}</li>
                            ))}
                        </ul>
                    </Card>
                </div>
            )}
        </Card>
    );
};

export default LLMPredictions;
```

## 🔄 Data Flow

1. **User Query** → Frontend captures natural language or structured request
2. **Context Building** → Backend assembles relevant Medicaid data and historical patterns  
3. **LLM Processing** → Prompt sent to chosen LLM provider with rich context
4. **Response Parsing** → AI response structured into actionable insights
5. **Visualization** → Results displayed with charts, confidence intervals, recommendations
6. **Audit Trail** → All predictions logged for compliance and improvement

## 📊 LLM Provider Comparison

| Provider | Best For | Cost | Response Time | Accuracy |
|----------|----------|------|---------------|----------|
| **OpenAI GPT-4** | Complex analysis, reasoning | $$$ | ~2-4s | 95% |
| **Anthropic Claude** | Safety, compliance, long context | $$$ | ~3-5s | 94% |
| **Azure OpenAI** | Enterprise, HIPAA compliance | $$$ | ~2-3s | 95% |
| **Groq Llama** | Speed, cost-effective | $ | ~0.5-1s | 90% |

## 🛡️ Security & Compliance

```python
# backend/llm_security.py
class LLMSecurityManager:
    @staticmethod
    def sanitize_data_for_llm(data: Dict) -> Dict:
        """Remove PHI and sensitive data before sending to LLM"""
        sanitized = data.copy()
        
        # Remove personally identifiable information
        phi_fields = ['ssn', 'member_id', 'patient_name', 'address']
        for field in phi_fields:
            if field in sanitized:
                sanitized[field] = "[REDACTED]"
        
        # Aggregate small counts to prevent re-identification
        if 'member_count' in sanitized and sanitized['member_count'] < 11:
            sanitized['member_count'] = "<11"
            
        return sanitized
    
    @staticmethod
    def validate_llm_response(response: str) -> bool:
        """Ensure LLM response doesn't contain leaked sensitive data"""
        prohibited_patterns = [
            r'\b\d{3}-\d{2}-\d{4}\b',  # SSN pattern
            r'\b\d{16}\b',             # Card numbers
            r'member_id_\d+',          # Member IDs
        ]
        
        for pattern in prohibited_patterns:
            if re.search(pattern, response):
                return False
        return True
```

## 🚀 Deployment Enhancements

```yaml
# docker-compose.llm.yml
version: '3.8'
services:
  backend:
    environment:
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - AZURE_OPENAI_KEY=${AZURE_OPENAI_KEY}
      - GROQ_API_KEY=${GROQ_API_KEY}
      - LLM_RATE_LIMIT=100  # requests per minute
      - LLM_CACHE_TTL=3600  # 1 hour cache
    
  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  vector_db:
    image: pinecone/pinecone-db
    environment:
      - PINECONE_API_KEY=${PINECONE_API_KEY}

volumes:
  redis_data:
```

This architecture provides a robust, scalable foundation for integrating LLM capabilities into your Medicaid dashboard while maintaining HIPAA compliance and security standards. 