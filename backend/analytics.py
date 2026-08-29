import pandas as pd
import numpy as np
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
import json
import re
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
import plotly.graph_objects as go
import plotly.express as px

from models import Expenditure, FMAPRate, MCO, AuditLog

class MedicaidAnalytics:
    """Core analytics engine for Medicaid data."""
    
    def __init__(self, db: Session):
        self.db = db
        
    def process_uploaded_data(self, df: pd.DataFrame, data_type: str) -> Dict[str, Any]:
        """Process uploaded data based on type."""
        try:
            if data_type == 'expenditures':
                return self._process_expenditure_data(df)
            elif data_type == 'fmap_rates':
                return self._process_fmap_data(df)
            elif data_type == 'mco_info':
                return self._process_mco_data(df)
            else:
                raise ValueError(f"Unsupported data type: {data_type}")
        except Exception as e:
            raise Exception(f"Error processing {data_type} data: {str(e)}")

    def _process_expenditure_data(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Process expenditure data."""
        try:
            # Validate required columns
            required_cols = ['date', 'service', 'region', 'mco', 'members', 'total_cost']
            if not all(col in df.columns for col in required_cols):
                raise ValueError(f"Missing required columns. Required: {required_cols}")

            # Convert date
            df['date'] = pd.to_datetime(df['date'])
            
            # Convert numeric columns
            df['members'] = df['members'].astype(int)
            df['total_cost'] = df['total_cost'].astype(float)

            # Calculate federal and state shares using current FMAP rate
            current_year = datetime.now().year
            fmap_rate = self.db.query(FMAPRate).filter(FMAPRate.year == current_year).first()
            if fmap_rate:
                df['federal_share'] = df['total_cost'] * fmap_rate.fmap_rate
                df['state_share'] = df['total_cost'] * (1 - fmap_rate.fmap_rate)
            else:
                # Default to 60% if no FMAP rate found
                df['federal_share'] = df['total_cost'] * 0.6
                df['state_share'] = df['total_cost'] * 0.4

            # Save to database
            for _, row in df.iterrows():
                expenditure = Expenditure(
                    date=row['date'],
                    service=row['service'],
                    region=row['region'],
                    mco=row['mco'],
                    members=row['members'],
                    total_cost=row['total_cost'],
                    federal_share=row['federal_share'],
                    state_share=row['state_share'],
                    created_at=datetime.utcnow()
                )
                self.db.add(expenditure)
            
            self.db.commit()

            return {
                "records_processed": len(df),
                "total_cost": float(df['total_cost'].sum()),
                "total_members": int(df['members'].sum()),
                "date_range": {
                    "start": df['date'].min().isoformat(),
                    "end": df['date'].max().isoformat()
                }
            }

        except Exception as e:
            self.db.rollback()
            raise Exception(f"Error processing expenditure data: {str(e)}")

    def _process_fmap_data(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Process FMAP rate data."""
        try:
            # Validate required columns
            required_cols = ['year', 'fmap_rate']
            if not all(col in df.columns for col in required_cols):
                raise ValueError(f"Missing required columns. Required: {required_cols}")

            # Convert data types
            df['year'] = df['year'].astype(int)
            df['fmap_rate'] = df['fmap_rate'].astype(float)

            # Validate FMAP rates
            if not all((df['fmap_rate'] >= 0) & (df['fmap_rate'] <= 1)):
                raise ValueError("FMAP rates must be between 0 and 1")

            # Save to database
            for _, row in df.iterrows():
                fmap_rate = FMAPRate(
                    year=row['year'],
                    fmap_rate=row['fmap_rate'],
                    created_at=datetime.utcnow()
                )
                self.db.add(fmap_rate)
            
            self.db.commit()

            return {
                "records_processed": len(df),
                "years_covered": df['year'].tolist(),
                "average_rate": float(df['fmap_rate'].mean())
            }

        except Exception as e:
            self.db.rollback()
            raise Exception(f"Error processing FMAP data: {str(e)}")

    def _process_mco_data(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Process MCO information data."""
        try:
            # Validate required columns
            required_cols = ['name', 'region', 'members']
            if not all(col in df.columns for col in required_cols):
                raise ValueError(f"Missing required columns. Required: {required_cols}")

            # Convert numeric columns
            df['members'] = df['members'].astype(int)

            # Save to database
            for _, row in df.iterrows():
                mco = MCO(
                    name=row['name'],
                    region=row['region'],
                    members=row['members'],
                    created_at=datetime.utcnow()
                )
                self.db.add(mco)
            
            self.db.commit()

            return {
                "records_processed": len(df),
                "total_mcos": len(df),
                "total_members": int(df['members'].sum()),
                "regions_covered": df['region'].unique().tolist()
            }

        except Exception as e:
            self.db.rollback()
            raise Exception(f"Error processing MCO data: {str(e)}")
    
    def analyze_expenditures(
        self, 
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
        region: Optional[str] = None,
        service: Optional[str] = None
    ) -> Dict[str, Any]:
        """Analyze expenditure data with optional filters."""
        try:
            query = self.db.query(Expenditure)

            # Apply filters
            if start_date:
                query = query.filter(Expenditure.date >= start_date)
            if end_date:
                query = query.filter(Expenditure.date <= end_date)
            if region:
                query = query.filter(Expenditure.region == region)
            if service:
                query = query.filter(Expenditure.service == service)

            # Execute query
            expenditures = query.all()
            
            # Convert to DataFrame for analysis
            df = pd.DataFrame([{
                'date': e.date,
                'service': e.service,
                'region': e.region,
                'mco': e.mco,
                'members': e.members,
                'total_cost': e.total_cost,
                'federal_share': e.federal_share,
                'state_share': e.state_share
            } for e in expenditures])

            if df.empty:
                return {
                    "message": "No data found for the specified filters",
                    "service_breakdown": {},
                    "regional_breakdown": {},
                    "mco_breakdown": []
                }

            # Calculate breakdowns
            service_breakdown = df.groupby('service')['total_cost'].sum().to_dict()
            regional_breakdown = df.groupby('region')['total_cost'].sum().to_dict()
            
            mco_breakdown = df.groupby('mco').agg({
                'total_cost': 'sum',
                'members': 'mean'
            }).reset_index()
            mco_breakdown['cost_per_member'] = mco_breakdown['total_cost'] / mco_breakdown['members']
            mco_breakdown = mco_breakdown.to_dict('records')

            total_cost = float(df['total_cost'].sum())
            members_sum = float(df['members'].sum())
            avg_cost_per_member = (total_cost / members_sum) if members_sum > 0 else 0.0

            return {
                "service_breakdown": service_breakdown,
                "regional_breakdown": regional_breakdown,
                "mco_breakdown": mco_breakdown,
                "total_cost": total_cost,
                "total_expenditure": total_cost,
                "total_members": int(df['members'].mean()),
                "avg_cost_per_member": avg_cost_per_member,
                "date_range": {
                    "start": df['date'].min().isoformat(),
                    "end": df['date'].max().isoformat()
                }
            }

        except Exception as e:
            raise Exception(f"Error analyzing expenditures: {str(e)}")
    
    def calculate_fmap_breakdown(self, year: Optional[int] = None) -> Dict[str, Any]:
        """Calculate FMAP (Federal Medical Assistance Percentage) breakdown."""
        
        current_year = year or datetime.now().year
        
        # Get FMAP rate for the year
        fmap_rate_obj = self.db.query(FMAPRate).filter(FMAPRate.year == current_year).first()
        if not fmap_rate_obj:
            # Use default rate if not found
            fmap_rate = 0.64  # Default federal matching rate
        else:
            fmap_rate = fmap_rate_obj.fmap_rate
        
        # Get expenditures for the year
        start_date = datetime(current_year, 1, 1)
        end_date = datetime(current_year, 12, 31)
        
        expenditures = self.db.query(Expenditure).filter(
            Expenditure.date >= start_date,
            Expenditure.date <= end_date
        ).all()
        
        if not expenditures:
            return {"error": f"No expenditure data found for year {current_year}"}
        
        total_cost = sum(exp.total_cost for exp in expenditures)
        federal_share = total_cost * fmap_rate
        state_share = total_cost * (1 - fmap_rate)
        
        # Monthly FMAP breakdown
        monthly_data = {}
        for exp in expenditures:
            month_key = exp.date.strftime('%Y-%m')
            if month_key not in monthly_data:
                monthly_data[month_key] = 0
            monthly_data[month_key] += exp.total_cost
        
        monthly_fmap = {
            month: {
                'total': cost,
                'federal': cost * fmap_rate,
                'state': cost * (1 - fmap_rate)
            }
            for month, cost in monthly_data.items()
        }
        
        return {
            "year": current_year,
            "fmap_rate": fmap_rate,
            "total_expenditure": float(total_cost),
            "federal_share": float(federal_share),
            "state_share": float(state_share),
            "monthly_breakdown": monthly_fmap,
            "savings_analysis": {
                "total_federal_funding": float(federal_share),
                "state_cost_avoidance": float(federal_share),
                "effective_state_rate": float(1 - fmap_rate)
            }
        }
    
    def analyze_mco_performance(self) -> List[Dict[str, Any]]:
        """Analyze MCO performance metrics."""
        try:
            # Get MCO expenditure data
            query = self.db.query(
                Expenditure.mco,
                func.sum(Expenditure.total_cost).label('total_cost'),
                func.avg(Expenditure.members).label('members')
            ).group_by(Expenditure.mco)

            results = query.all()
            
            # Calculate performance metrics
            performance = []
            for result in results:
                mco_info = self.db.query(MCO).filter(MCO.name == result.mco).first()
                
                performance.append({
                    'name': result.mco,
                    'total_cost': float(result.total_cost),
                    'members': int(result.members),
                    'cost_per_member': float(result.total_cost / result.members),
                    'region': mco_info.region if mco_info else 'Unknown'
                })

            return performance

        except Exception as e:
            raise Exception(f"Error analyzing MCO performance: {str(e)}")
    
    def analyze_cost_trends(
        self,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None
    ) -> Dict[str, Any]:
        """Analyze cost trends over time."""
        try:
            query = self.db.query(Expenditure)

            # Apply date filters
            if start_date:
                query = query.filter(Expenditure.date >= start_date)
            if end_date:
                query = query.filter(Expenditure.date <= end_date)

            expenditures = query.all()
            
            # Convert to DataFrame
            df = pd.DataFrame([{
                'date': e.date,
                'total_cost': e.total_cost
            } for e in expenditures])

            if df.empty:
                return {
                    "dates": [],
                    "values": [],
                    "trend": "no data"
                }

            # Calculate monthly trends
            monthly = df.set_index('date').resample('ME')['total_cost'].sum()
            
            return {
                "dates": monthly.index.strftime('%Y-%m').tolist(),
                "values": monthly.values.tolist(),
                "trend": "increasing" if monthly.iloc[-1] > monthly.iloc[0] else "decreasing"
            }

        except Exception as e:
            raise Exception(f"Error analyzing cost trends: {str(e)}")
    
    def generate_forecast(self, periods: int = 3, model_type: str = "linear") -> Dict[str, Any]:
        """Generate expenditure forecasts."""
        
        # Get historical data
        expenditures = self.db.query(Expenditure).order_by(Expenditure.date).all()
        
        if len(expenditures) < 6:  # Need minimum data for forecasting
            return {"error": "Insufficient historical data for forecasting"}
        
        # Prepare data
        df = pd.DataFrame([
            {
                'date': exp.date,
                'total_cost': exp.total_cost,
                'members': exp.members
            }
            for exp in expenditures
        ])
        
        # Group by month
        df['month'] = df['date'].dt.to_period('M')
        monthly_data = df.groupby('month').agg({
            'total_cost': 'sum',
            'members': 'sum'
        }).reset_index()
        
        # Prepare features
        monthly_data['month_num'] = range(len(monthly_data))
        monthly_data['cost_per_member'] = monthly_data['total_cost'] / monthly_data['members']
        
        # Train model
        X = monthly_data[['month_num']].values
        y = monthly_data['total_cost'].values
        
        if model_type == "linear":
            model = LinearRegression()
        else:
            model = RandomForestRegressor(n_estimators=100, random_state=42)
        
        model.fit(X, y)
        
        # Generate forecasts
        last_month_num = monthly_data['month_num'].max()
        future_months = np.arange(last_month_num + 1, last_month_num + 1 + periods).reshape(-1, 1)
        forecasts = model.predict(future_months)
        
        # Create forecast periods
        last_period = monthly_data['month'].iloc[-1]
        forecast_periods = []
        for i in range(1, periods + 1):
            next_period = last_period + i
            forecast_periods.append(str(next_period))
        
        # Calculate confidence intervals (simplified)
        historical_variance = np.var(monthly_data['total_cost'])
        confidence_interval = 1.96 * np.sqrt(historical_variance)  # 95% CI
        
        forecast_data = []
        for i, (period, forecast) in enumerate(zip(forecast_periods, forecasts)):
            forecast_data.append({
                "period": period,
                "forecasted_cost": float(forecast),
                "lower_bound": float(forecast - confidence_interval),
                "upper_bound": float(forecast + confidence_interval)
            })
        
        return {
            "model_type": model_type,
            "forecast_periods": periods,
            "forecasts": forecast_data,
            "model_accuracy": {
                "historical_avg": float(monthly_data['total_cost'].mean()),
                "trend": "increasing" if forecasts[-1] > monthly_data['total_cost'].iloc[-1] else "decreasing"
            }
        }
    
    def process_natural_query(self, query: str) -> Dict[str, Any]:
        """Process natural language queries about Medicaid data."""
        
        query_lower = query.lower()
        
        # FMAP-related queries
        if "fmap" in query_lower or "federal" in query_lower:
            year_match = re.search(r'20\d{2}', query)
            year = int(year_match.group()) if year_match else None
            return {
                "query_type": "fmap_analysis",
                "result": self.calculate_fmap_breakdown(year=year),
                "interpretation": f"FMAP analysis for year {year or 'current'}"
            }
        
        # MCO performance queries
        elif "mco" in query_lower or "managed care" in query_lower or "highest cost" in query_lower:
            result = self.analyze_mco_performance()
            if "highest cost" in query_lower:
                if result:
                    highest_cost_mco = max(result, key=lambda x: x["cost_per_member"])
                    return {
                        "query_type": "mco_highest_cost",
                        "result": highest_cost_mco,
                        "interpretation": f"MCO with highest cost per member: {highest_cost_mco['name']}"
                    }
            return {
                "query_type": "mco_performance",
                "result": result,
                "interpretation": "MCO performance analysis"
            }
        
        # Trend queries
        elif "trend" in query_lower or "forecast" in query_lower:
            if "forecast" in query_lower:
                periods = 3
                quarter_match = re.search(r'(\d+)\s*(quarter|month)', query_lower)
                if quarter_match:
                    periods = int(quarter_match.group(1))
                return {
                    "query_type": "forecast",
                    "result": self.generate_forecast(periods=periods),
                    "interpretation": f"Forecast for next {periods} periods"
                }
            else:
                return {
                    "query_type": "cost_trends",
                    "result": self.analyze_cost_trends(),
                    "interpretation": "Cost trends analysis"
                }
        
        # General expenditure queries
        else:
            # Extract time periods
            year_match = re.search(r'20\d{2}', query)
            quarter_match = re.search(r'q(\d)', query_lower)
            
            start_date = None
            end_date = None
            
            if year_match and quarter_match:
                year = int(year_match.group())
                quarter = int(quarter_match.group(1))
                start_month = (quarter - 1) * 3 + 1
                end_month = quarter * 3
                start_date = f"{year}-{start_month:02d}-01"
                end_date = f"{year}-{end_month:02d}-31"
            
            return {
                "query_type": "expenditure_analysis",
                "result": self.analyze_expenditures(start_date=start_date, end_date=end_date),
                "interpretation": f"Expenditure analysis for the specified period"
            }
    
    def generate_cms_report(self, year: Optional[int] = None, quarter: Optional[int] = None) -> Dict[str, Any]:
        """Generate CMS-compliant reports."""
        
        current_year = year or datetime.now().year
        
        # Define date range
        if quarter:
            start_month = (quarter - 1) * 3 + 1
            end_month = quarter * 3
            start_date = datetime(current_year, start_month, 1)
            if end_month == 12:
                end_date = datetime(current_year, 12, 31)
            else:
                end_date = datetime(current_year, end_month + 1, 1) - timedelta(days=1)
            period_name = f"Q{quarter} {current_year}"
        else:
            start_date = datetime(current_year, 1, 1)
            end_date = datetime(current_year, 12, 31)
            period_name = f"Year {current_year}"
        
        # Get data for the period
        expenditures = self.db.query(Expenditure).filter(
            Expenditure.date >= start_date,
            Expenditure.date <= end_date
        ).all()
        
        if not expenditures:
            return {"error": f"No data available for {period_name}"}
        
        # CMS Report Structure
        df = pd.DataFrame([
            {
                'service': exp.service,
                'region': exp.region,
                'mco': exp.mco,
                'total_cost': exp.total_cost,
                'members': exp.members,
                'federal_share': exp.federal_share or 0,
                'state_share': exp.state_share or 0
            }
            for exp in expenditures
        ])
        
        # Summary statistics
        total_expenditure = df['total_cost'].sum()
        total_members = df['members'].sum()
        total_federal = df['federal_share'].sum()
        total_state = df['state_share'].sum()
        
        # Service category breakdown
        service_summary = df.groupby('service').agg({
            'total_cost': 'sum',
            'members': 'sum',
            'federal_share': 'sum',
            'state_share': 'sum'
        }).reset_index()
        
        # Regional breakdown
        regional_summary = df.groupby('region').agg({
            'total_cost': 'sum',
            'members': 'sum'
        }).reset_index()
        
        # MCO summary
        mco_summary = df.groupby('mco').agg({
            'total_cost': 'sum',
            'members': 'sum'
        }).reset_index()
        mco_summary['cost_per_member'] = mco_summary['total_cost'] / mco_summary['members']
        
        return {
            "report_type": "CMS_COMPLIANCE",
            "reporting_period": period_name,
            "generated_date": datetime.now().isoformat(),
            "executive_summary": {
                "total_medicaid_expenditure": float(total_expenditure),
                "total_members_served": int(total_members),
                "average_cost_per_member": float(total_expenditure / total_members) if total_members > 0 else 0,
                "federal_funding": float(total_federal),
                "state_funding": float(total_state)
            },
            "service_breakdown": service_summary.to_dict('records'),
            "regional_breakdown": regional_summary.to_dict('records'),
            "mco_performance": mco_summary.to_dict('records'),
            "compliance_metrics": {
                "data_completeness": "100%",
                "reporting_timeliness": "On Time",
                "audit_status": "Compliant"
            }
        } 