from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import json
import io
import logging
from typing import List, Dict, Any, Optional
import uvicorn
import sqlite3
import contextlib
from fastapi.responses import JSONResponse

from database import get_db, init_db
from models import *
from analytics import MedicaidAnalytics
from security import verify_token, create_audit_log
from data_loader import load_sample_data
from llm_analyzer import LLMDataAnalyzer

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(title="Medicaid Analytics API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins in development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"]
)

# Initialize components
llm_analyzer = LLMDataAnalyzer()

@app.on_event("startup")
async def startup_event():
    init_db()
    load_sample_data()
    logger.info("Application started successfully")

def get_analytics(db: Session = Depends(get_db)) -> MedicaidAnalytics:
    return MedicaidAnalytics(db)

@app.get("/")
async def root():
    """Health check endpoint."""
    return {"message": "Medicaid Analytics Agent API", "status": "healthy"}

@app.post("/api/upload")
async def upload_file(
    file: UploadFile = File(...),
    data_type: str = Form(...),
    db: Session = Depends(get_db)
):
    """
    Upload and process a data file.
    """
    try:
        logger.info(f"Received file upload request: {file.filename}, type: {data_type}")
        
        # Read file content
        content = await file.read()
        logger.info(f"File content read, size: {len(content)} bytes")
        
        # Parse CSV/Excel into DataFrame
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.StringIO(content.decode('utf-8')))
            logger.info(f"CSV parsed successfully, {len(df)} rows")
        elif file.filename.endswith(('.xls', '.xlsx')):
            df = pd.read_excel(io.BytesIO(content))
            logger.info(f"Excel parsed successfully, {len(df)} rows")
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format")
        
        # Process data based on type
        analytics = get_analytics(db)
        result = analytics.process_uploaded_data(df, data_type)
        logger.info(f"Data processed successfully: {result}")
        
        # Log the upload
        create_audit_log(
            db=db,
            action="file_upload",
            resource=file.filename,
            details=json.dumps({"data_type": data_type, "record_count": len(df)})
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Error processing upload: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/upload/analyze")
async def analyze_upload(
    file: UploadFile = File(...),
    data_type: str = Form(...),
    db: Session = Depends(get_db)
):
    """
    Upload and analyze a data file using LLM. Falls back to local analysis if LLM is unavailable.
    """
    try:
        logger.info(f"Received file analysis request: {file.filename}, type: {data_type}")
        content = await file.read()
        logger.info(f"File content read, size: {len(content)} bytes")
        
        # Parse file into DataFrame
        try:
            if file.filename.endswith('.csv'):
                df = pd.read_csv(io.StringIO(content.decode('utf-8')))
                logger.info(f"CSV parsed successfully, {len(df)} rows")
            elif file.filename.endswith(('.xls', '.xlsx')):
                df = pd.read_excel(io.BytesIO(content))
                logger.info(f"Excel parsed successfully, {len(df)} rows")
            else:
                raise HTTPException(status_code=400, detail="Unsupported file format")
        except Exception as e:
            logger.error(f"Error parsing file: {str(e)}")
            raise HTTPException(status_code=400, detail=f"Error parsing file: {str(e)}")
        
        if 'date' in df.columns:
            df['date'] = pd.to_datetime(df['date'], errors='coerce')
        
        # Coerce common numeric columns to numeric types
        numeric_cols = [
            'members', 'total_cost', 'billed_amount', 'allowed_amount', 'fmap_rate',
            'federal_share', 'state_share', 'copay', 'deductible', 'coinsurance',
            'payable_amount', 'reimbursed_amount'
        ]
        for col in numeric_cols:
            if col in df.columns:
                with contextlib.suppress(Exception):
                    df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)
        if 'year' in df.columns:
            with contextlib.suppress(Exception):
                df['year'] = pd.to_numeric(df['year'], errors='coerce').astype('Int64')
        
        # Helper: baseline insights if LLM not available
        def build_fallback_analysis(frame: pd.DataFrame) -> Dict[str, Any]:
            safe_df = frame.copy()
            for col in ['total_cost', 'service', 'region', 'mco']:
                if col not in safe_df.columns:
                    safe_df[col] = None
            total_cost = float(pd.to_numeric(safe_df.get('total_cost', pd.Series(dtype=float)), errors='coerce').fillna(0).sum())
            service_costs = (safe_df.groupby('service')['total_cost'].sum().sort_values(ascending=False)
                             if 'service' in safe_df.columns else pd.Series(dtype=float))
            region_costs = (safe_df.groupby('region')['total_cost'].sum().sort_values(ascending=False)
                            if 'region' in safe_df.columns else pd.Series(dtype=float))
            mco_costs = (safe_df.groupby('mco')['total_cost'].sum().sort_values(ascending=False)
                         if 'mco' in safe_df.columns else pd.Series(dtype=float))
            growth_msg = "N/A"
            try:
                if 'date' in safe_df.columns:
                    monthly = (safe_df.assign(date=pd.to_datetime(safe_df['date'], errors='coerce'))
                               .dropna(subset=['date']).set_index('date').resample('ME')['total_cost'].sum())
                    if len(monthly) >= 2:
                        prev = monthly.iloc[-2] if monthly.iloc[-2] != 0 else 1
                        pct = ((monthly.iloc[-1] - monthly.iloc[-2]) / prev) * 100
                        growth_msg = f"{pct:.1f}% month-over-month"
            except Exception:
                pass
            top_service = service_costs.index[0] if len(service_costs) else "N/A"
            top_region = region_costs.index[0] if len(region_costs) else "N/A"
            top_mco = mco_costs.index[0] if len(mco_costs) else "N/A"
            return {
                "insights": {
                    "key_findings": [
                        f"Total expenditure: ${total_cost:,.0f}",
                        f"Top service by spend: {top_service}",
                        f"Top region by spend: {top_region}",
                        f"Top MCO by spend: {top_mco}",
                        f"Recent cost trend: {growth_msg}"
                    ],
                    "optimization_opportunities": [
                        "Review high-spend services for care management opportunities",
                        "Compare cost-per-member across regions to identify outliers",
                        "Engage top-spend MCOs for utilization review"
                    ],
                    "performance_analysis": "Baseline summary generated locally due to AI unavailability.",
                    "anomalies": [],
                    "recommendations": [
                        "Upload more recent months to improve trend accuracy",
                        "Provide FMAP table for reimbursement breakdowns"
                    ]
                },
                "status": "fallback"
            }
        
        # Generate visualizations regardless of LLM availability
        visualizations: List[Dict[str, Any]] = []
        try:
            visualizations = llm_analyzer.generate_summary_visualizations(df)
        except Exception as e:
            logger.error(f"Error generating visualizations: {str(e)}")
            visualizations = []
        
        # Try LLM analysis, fallback to baseline if it fails
        try:
            logger.info("Starting LLM analysis...")
            analysis_result = llm_analyzer.analyze_upload(df)
            logger.info("LLM analysis completed")
        except Exception as e:
            logger.error(f"Error in LLM analysis, falling back: {str(e)}")
            analysis_result = build_fallback_analysis(df)
        
        response = {
            "file_info": {
                "filename": file.filename,
                "data_type": data_type,
                "rows": int(len(df))
            },
            "analysis": analysis_result,
            "visualizations": visualizations
        }
        
        # Validate response is JSON serializable
        try:
            json.dumps(response)
        except Exception as e:
            logger.error(f"Error serializing response to JSON: {str(e)}")
            # return safe payload instead of 500
            return JSONResponse(content={
                "file_info": {"filename": file.filename, "data_type": data_type, "rows": int(len(df))},
                "analysis": {"status": "error", "message": "Serialization issue"},
                "visualizations": []
            }, status_code=200)
        
        # Log the analysis (do not fail request on logging errors)
        try:
            create_audit_log(
                db=db,
                action="file_analysis",
                resource=file.filename,
                details=json.dumps({"data_type": data_type, "record_count": int(len(df))})
            )
        except Exception as e:
            logger.error(f"Audit log failed: {str(e)}")
        
        logger.info("Analysis completed successfully")
        return response
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error in analyze_upload: {str(e)}")
        # Return JSON error payload with 200 to avoid frontend failures
        return JSONResponse(content={
            "file_info": {"filename": getattr(file, 'filename', 'unknown'), "data_type": data_type},
            "analysis": {"status": "error", "message": str(e)},
            "visualizations": []
        }, status_code=200)

@app.get("/api/analytics/expenditures")
async def get_expenditure_analysis(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    region: Optional[str] = None,
    service: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Get expenditure analysis with optional filters.
    """
    try:
        analytics = get_analytics(db)
        return analytics.analyze_expenditures(
            start_date=start_date,
            end_date=end_date,
            region=region,
            service=service
        )
    except Exception as e:
        logger.error(f"Error in expenditure analysis: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/fmap")
async def get_fmap_analysis(
    year: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Get FMAP (Federal Medical Assistance Percentage) analysis."""
    try:
        analytics = MedicaidAnalytics(db)
        result = analytics.calculate_fmap_breakdown(year=year)
        return result
    except Exception as e:
        logger.error(f"FMAP analysis error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/mco-performance")
async def get_mco_performance(db: Session = Depends(get_db)):
    """
    Get MCO performance analysis.
    """
    try:
        analytics = get_analytics(db)
        return analytics.analyze_mco_performance()
    except Exception as e:
        logger.error(f"Error in MCO performance analysis: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analytics/cost-trends")
async def get_cost_trends(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Get cost trend analysis.
    """
    try:
        analytics = get_analytics(db)
        return analytics.analyze_cost_trends(start_date, end_date)
    except Exception as e:
        logger.error(f"Error in cost trends analysis: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/query")
async def natural_language_query(
    query: Dict[str, str],
    db: Session = Depends(get_db)
):
    """Process natural language queries about Medicaid data."""
    try:
        analytics = MedicaidAnalytics(db)
        result = analytics.process_natural_query(query["question"])
        
        # Log query for audit
        create_audit_log(
            db=db,
            action="NL_QUERY",
            details=f"Query: {query['question']}",
            user_id="demo_user"
        )
        
        return result
    except Exception as e:
        logger.error(f"Natural language query error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/dashboard")
async def get_dashboard_data(
    db: Session = Depends(get_db)
):
    """Get comprehensive dashboard data."""
    try:
        analytics = MedicaidAnalytics(db)
        
        # Get all analytics in parallel
        expenditures = analytics.analyze_expenditures()
        fmap = analytics.calculate_fmap_breakdown()
        mco_performance = analytics.analyze_mco_performance()
        trends = analytics.analyze_cost_trends()
        
        return {
            "expenditures": expenditures,
            "fmap": fmap,
            "mco_performance": mco_performance,
            "trends": trends,
            "last_updated": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"Dashboard data error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/reports/cms")
async def generate_cms_report(
    year: Optional[int] = None,
    quarter: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Generate CMS-compliant reports."""
    try:
        analytics = MedicaidAnalytics(db)
        result = analytics.generate_cms_report(year=year, quarter=quarter)
        
        create_audit_log(
            db=db,
            action="CMS_REPORT_GENERATED",
            details=f"Year: {year}, Quarter: {quarter}",
            user_id="demo_user"
        )
        
        return result
    except Exception as e:
        logger.error(f"CMS report generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/forecast")
async def generate_forecast(
    request: Dict[str, Any],
    db: Session = Depends(get_db)
):
    """Generate expenditure forecasts."""
    try:
        analytics = MedicaidAnalytics(db)
        result = analytics.generate_forecast(
            periods=request.get("periods", 3),
            model_type=request.get("model_type", "linear")
        )
        return result
    except Exception as e:
        logger.error(f"Forecast generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True) 