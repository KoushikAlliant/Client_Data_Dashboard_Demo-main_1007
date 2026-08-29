import pandas as pd
import json
from typing import Dict, List, Any, Optional
from datetime import datetime
from openai import OpenAI
from dotenv import load_dotenv
import os
import numpy as np
import contextlib

load_dotenv()

# Initialize OpenAI client. Construction is guarded so the app can run in its
# local-analysis fallback mode when no OPENAI_API_KEY is configured.
try:
    client = OpenAI(api_key=os.getenv("OPENAI_API_KEY")) if os.getenv("OPENAI_API_KEY") else None
except Exception:
    client = None

class LLMDataAnalyzer:
    def __init__(self):
        self.system_prompt = """You are an expert healthcare data analyst specializing in Medicaid data analysis.
Your task is to analyze healthcare expenditure data and provide detailed insights.
Focus on:
1. Cost trends and patterns
2. Anomalies or unusual spending
3. Opportunities for cost optimization
4. MCO performance comparisons
5. Regional variations
6. Service category analysis
Provide specific, actionable insights with supporting data."""

    def _prepare_data_context(self, df: pd.DataFrame) -> str:
        """Convert DataFrame summary into a context string for the LLM."""
        context = []
        
        # Basic statistics
        context.append(f"Dataset Overview:")
        context.append(f"- Time range: {df['date'].min()} to {df['date'].max()}")
        context.append(f"- Total records: {len(df)}")
        
        # Service breakdown
        service_costs = df.groupby('service')['total_cost'].agg(['sum', 'mean', 'count'])
        context.append("\nService Category Summary:")
        for service in service_costs.index:
            context.append(f"- {service}:")
            context.append(f"  Total cost: ${service_costs.loc[service, 'sum']:,.2f}")
            context.append(f"  Average cost: ${service_costs.loc[service, 'mean']:,.2f}")
            context.append(f"  Number of claims: {service_costs.loc[service, 'count']}")

        # MCO breakdown
        mco_costs = df.groupby('mco')['total_cost'].sum()
        context.append("\nMCO Summary:")
        for mco in mco_costs.index:
            context.append(f"- {mco}: ${mco_costs[mco]:,.2f}")

        # Regional analysis
        region_costs = df.groupby('region')['total_cost'].sum()
        context.append("\nRegional Summary:")
        for region in region_costs.index:
            context.append(f"- {region}: ${region_costs[region]:,.2f}")

        return "\n".join(context)

    def _calculate_trends(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Calculate key trends from the data."""
        trends = {}
        
        # Monthly trends
        monthly = df.set_index('date').resample('ME')['total_cost'].sum()
        if len(monthly) > 1 and monthly.iloc[0] != 0:
            growth = float((monthly.iloc[-1] - monthly.iloc[0]) / monthly.iloc[0])
            trends['monthly_growth'] = growth if pd.notna(growth) and np.isfinite(growth) else 0.0
        else:
            trends['monthly_growth'] = 0.0

        # Service trends
        service_trends = df.pivot_table(
            index='date',
            columns='service',
            values='total_cost',
            aggfunc='sum'
        ).fillna(0)
        
        trends['service_growth'] = {}
        for service, values in service_trends.items():
            if len(values) > 1 and values.iloc[0] != 0:
                growth = float((values.iloc[-1] - values.iloc[0]) / values.iloc[0])
                trends['service_growth'][str(service)] = growth if pd.notna(growth) and np.isfinite(growth) else 0.0
            else:
                trends['service_growth'][str(service)] = 0.0

        return trends

    def analyze_upload(self, df: pd.DataFrame) -> Dict[str, Any]:
        """
        Analyze uploaded data using LLM and return insights.
        Raises when no LLM client is configured so callers can fall back
        to local analysis.
        """
        if client is None:
            raise RuntimeError("LLM client not configured (missing OPENAI_API_KEY)")
        return self._analyze_upload_with_llm(df)

    def _analyze_upload_with_llm(self, df: pd.DataFrame) -> Dict[str, Any]:
        """
        Analyze uploaded data using LLM and return insights.
        """
        # Helper to clean NaN values
        def safe_float(value):
            try:
                val = float(value)
                if pd.isna(val) or np.isinf(val) or not np.isfinite(val):
                    return 0.0
                return val
            except (ValueError, TypeError):
                return 0.0
        
        def safe_int(value):
            try:
                val = int(value)
                return val if pd.notna(val) and np.isfinite(val) else 0
            except (ValueError, TypeError):
                return 0

        def clean_for_json(obj):
            """Recursively clean an object to ensure JSON compliance."""
            if isinstance(obj, dict):
                return {k: clean_for_json(v) for k, v in obj.items()}
            elif isinstance(obj, list):
                return [clean_for_json(item) for item in obj]
            elif isinstance(obj, (int, float)):
                if pd.isna(obj) or np.isinf(obj) or not np.isfinite(obj):
                    return 0.0 if isinstance(obj, float) else 0
                return obj
            elif isinstance(obj, np.integer):
                return int(obj) if np.isfinite(obj) else 0
            elif isinstance(obj, np.floating):
                return float(obj) if np.isfinite(obj) else 0.0
            elif pd.isna(obj):
                return None
            else:
                return obj

        # Prepare data context
        data_context = self._prepare_data_context(df)
        trends = self._calculate_trends(df)
        
        # Prepare prompt for LLM
        prompt = f"""Analyze this Medicaid expenditure data and provide detailed insights:

{data_context}

Key Trends:
- Monthly cost growth rate: {trends['monthly_growth']:.1%}
- Service category growth rates:
{json.dumps(trends['service_growth'], indent=2)}

Provide a detailed analysis including:
1. Key findings and patterns
2. Cost optimization opportunities
3. Performance comparisons
4. Anomalies or concerns
5. Specific recommendations

Format the response as JSON with these sections:
- key_findings: list of main insights (each item should be a string)
- optimization_opportunities: list of cost-saving opportunities (each item should be a string)
- performance_analysis: string containing MCO and regional performance insights
- anomalies: list of unusual patterns or outliers (each item should be a string)
- recommendations: list of specific actionable items (each item should be a string)
- risk_factors: list of potential areas of concern (each item should be a string)

Important: Make sure performance_analysis is a single string, not an object or list.
"""

        try:
            # Call OpenAI API with new format
            response = client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": self.system_prompt},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2,
                max_tokens=2000
            )
            
            # Parse LLM response
            insights = json.loads(response.choices[0].message.content)
            
            # Ensure performance_analysis is a string
            if isinstance(insights.get('performance_analysis'), (dict, list)):
                insights['performance_analysis'] = str(insights['performance_analysis'])
            
            # Add metadata with safe conversions
            analysis_result = {
                "insights": insights,
                "metadata": {
                    "analyzed_at": datetime.utcnow().isoformat(),
                    "record_count": safe_int(len(df)),
                    "date_range": {
                        "start": df['date'].min().isoformat() if 'date' in df.columns else "N/A",
                        "end": df['date'].max().isoformat() if 'date' in df.columns else "N/A"
                    },
                    "total_cost": safe_float(df['total_cost'].sum() if 'total_cost' in df.columns else 0),
                    "total_members": safe_int(df['members'].sum() if 'members' in df.columns else 0)
                },
                "trends": {
                    "monthly_growth": safe_float(trends['monthly_growth']),
                    "service_growth": {k: safe_float(v) for k, v in trends['service_growth'].items()}
                }
            }
            
            # Clean the entire result for JSON compliance
            analysis_result = clean_for_json(analysis_result)
            
            return analysis_result
            
        except Exception as e:
            return {
                "error": str(e),
                "status": "failed",
                "timestamp": datetime.utcnow().isoformat()
            }

    def generate_summary_visualizations(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Generate enhanced visualization configurations based on the data."""
        visualizations: List[Dict[str, Any]] = []

        # Helper functions
        def clean_nan(value):
            try:
                if pd.isna(value) or np.isnan(value):
                    return 0
            except Exception:
                pass
            return 0 if value is None else value

        def has_cols(columns: List[str]) -> bool:
            return all(col in df.columns for col in columns)

        def clean_for_json(obj):
            """Recursively clean an object to ensure JSON compliance."""
            if isinstance(obj, dict):
                return {k: clean_for_json(v) for k, v in obj.items()}
            elif isinstance(obj, list):
                return [clean_for_json(item) for item in obj]
            elif isinstance(obj, (int, float)):
                if pd.isna(obj) or np.isinf(obj) or not np.isfinite(obj):
                    return 0.0 if isinstance(obj, float) else 0
                return obj
            elif isinstance(obj, np.integer):
                return int(obj) if np.isfinite(obj) else 0
            elif isinstance(obj, np.floating):
                return float(obj) if np.isfinite(obj) else 0.0
            elif pd.isna(obj):
                return None
            else:
                return obj

        # Normalize common columns
        if 'date' in df.columns and not pd.api.types.is_datetime64_any_dtype(df['date']):
            with contextlib.suppress(Exception):
                df['date'] = pd.to_datetime(df['date'], errors='coerce')

        # FMAP-only dataset handling (e.g., year, fmap_rate)
        if has_cols(['year', 'fmap_rate']) and not has_cols(['service', 'region', 'mco', 'total_cost']):
            fmap_df = df.copy()
            with contextlib.suppress(Exception):
                fmap_df['year'] = fmap_df['year'].astype(int)
            with contextlib.suppress(Exception):
                fmap_df['fmap_rate'] = pd.to_numeric(fmap_df['fmap_rate'], errors='coerce').fillna(0)

            fmap_df = fmap_df.sort_values('year')

            # 1) FMAP Rate by Year (line)
            visualizations.append({
                "type": "line",
                "title": "FMAP Rate by Year",
                "data": [{
                    "type": "scatter",
                    "x": fmap_df['year'].astype(str).tolist(),
                    "y": [float(clean_nan(v)) for v in fmap_df['fmap_rate'].tolist()],
                    "mode": "lines+markers",
                    "name": "FMAP Rate"
                }],
                "layout": {
                    "yaxis": {"title": "Rate", "tickformat": ".0%"}
                }
            })

            # 2) Latest FMAP Split (Pie)
            latest = fmap_df.dropna(subset=['fmap_rate']).tail(1)
            if not latest.empty:
                rate = float(clean_nan(latest['fmap_rate'].iloc[0]))
                visualizations.append({
                    "type": "pie",
                    "title": f"FMAP Split for {int(latest['year'].iloc[0])}",
                    "data": [{
                        "type": "pie",
                        "labels": ["Federal", "State"],
                        "values": [round(rate * 100, 2), round((1 - rate) * 100, 2)],
                        "text": [f"{rate:.1%}", f"{(1-rate):.1%}"],
                        "textinfo": "label+text",
                        "hole": 0.4
                    }]
                })

            return visualizations

        # General expenditures-style visualizations (guarded by available columns)
        
        # FMAP DISTRIBUTION HIGHLIGHTS - Main Focus
        if has_cols(['federal_share', 'state_share', 'copay', 'deductible', 'coinsurance']):
            # 1. MAIN HIGHLIGHT: Government vs Patient Cost Sharing (Pie)
            total_federal = float(df['federal_share'].sum())
            total_state = float(df['state_share'].sum()) 
            total_patient = float((df['copay'] + df['deductible'] + df['coinsurance']).sum())
            
            visualizations.append({
                "type": "pie",
                "title": "🏛️ MAIN: Government vs Patient Cost Distribution",
                "data": [{
                    "type": "pie",
                    "labels": ["Federal Government", "State Government", "Patient Responsibility"],
                    "values": [clean_nan(total_federal), clean_nan(total_state), clean_nan(total_patient)],
                    "text": [f"${clean_nan(total_federal):,.0f}", f"${clean_nan(total_state):,.0f}", f"${clean_nan(total_patient):,.0f}"],
                    "textinfo": "label+text+percent",
                    "hole": 0.4,
                    "marker": {"colors": ["#1f77b4", "#ff7f0e", "#d62728"]}
                }]
            })

            # 2. FMAP Federal vs State Breakdown (Donut)
            visualizations.append({
                "type": "pie", 
                "title": "💰 Federal vs State Government Spending",
                "data": [{
                    "type": "pie",
                    "labels": ["Federal (FMAP)", "State Match"],
                    "values": [clean_nan(total_federal), clean_nan(total_state)],
                    "text": [f"${clean_nan(total_federal):,.0f}<br>Federal", f"${clean_nan(total_state):,.0f}<br>State"],
                    "textinfo": "text+percent",
                    "hole": 0.5,
                    "marker": {"colors": ["#2ca02c", "#ff7f0e"]}
                }]
            })

            # 3. Patient Cost Breakdown (Bar)
            patient_costs = {
                'Copayments': float(df['copay'].sum()),
                'Deductibles': float(df['deductible'].sum()), 
                'Coinsurance': float(df['coinsurance'].sum())
            }
            visualizations.append({
                "type": "bar",
                "title": "🏥 Patient Out-of-Pocket Cost Breakdown", 
                "data": [{
                    "type": "bar",
                    "x": list(patient_costs.keys()),
                    "y": [clean_nan(v) for v in patient_costs.values()],
                    "marker": {"color": ["#ff9999", "#ff6666", "#ff3333"]},
                    "text": [f"${clean_nan(v):,.0f}" for v in patient_costs.values()],
                    "textposition": "auto"
                }],
                "layout": {
                    "yaxis": {"title": "Amount ($)", "tickformat": "$,.0f"}
                }
            })

            # 4. Effective FMAP Rate by Service Category
            if 'service' in df.columns:
                service_fmap = df.groupby('service').agg({
                    'fmap_rate': 'mean',
                    'total_cost': 'sum'
                }).reset_index()
                
                visualizations.append({
                    "type": "bar",
                    "title": "📊 Effective FMAP Rate by Service Category",
                    "data": [{
                        "type": "bar",
                        "x": service_fmap['service'].tolist(),
                        "y": [clean_nan(rate * 100) for rate in service_fmap['fmap_rate']],
                        "marker": {"color": "#17a2b8"},
                        "text": [f"{clean_nan(rate * 100):.1f}%" for rate in service_fmap['fmap_rate']],
                        "textposition": "auto"
                    }],
                    "layout": {
                        "yaxis": {"title": "FMAP Rate (%)", "tickformat": ".1f"}
                    }
                })

            # 5. Government Spending by Region (Stacked Bar)
            if 'region' in df.columns:
                region_breakdown = df.groupby('region').agg({
                    'federal_share': 'sum',
                    'state_share': 'sum'
                }).reset_index()
                
                visualizations.append({
                    "type": "bar",
                    "title": "🗺️ Government Spending by Region",
                    "data": [
                        {
                            "type": "bar",
                            "name": "Federal Share",
                            "x": region_breakdown['region'].tolist(),
                            "y": [clean_nan(v) for v in region_breakdown['federal_share']],
                            "marker": {"color": "#2ca02c"}
                        },
                        {
                            "type": "bar", 
                            "name": "State Share",
                            "x": region_breakdown['region'].tolist(),
                            "y": [clean_nan(v) for v in region_breakdown['state_share']], 
                            "marker": {"color": "#ff7f0e"}
                        }
                    ],
                    "layout": {
                        "barmode": "stack",
                        "yaxis": {"title": "Amount ($)", "tickformat": "$,.0f"}
                    }
                })

            # 6. Cost Sharing Trends Over Time (Line)
            if 'date' in df.columns:
                try:
                    monthly_trends = df.groupby(df['date'].dt.to_period('M')).agg({
                        'federal_share': 'sum',
                        'state_share': 'sum', 
                        'copay': 'sum',
                        'deductible': 'sum',
                        'coinsurance': 'sum'
                    }).reset_index()
                    monthly_trends['date'] = monthly_trends['date'].astype(str)
                    monthly_trends['patient_total'] = monthly_trends['copay'] + monthly_trends['deductible'] + monthly_trends['coinsurance']
                    
                    visualizations.append({
                        "type": "line",
                        "title": "📈 Cost Sharing Trends Over Time",
                        "data": [
                            {
                                "type": "scatter",
                                "mode": "lines+markers",
                                "name": "Federal Share",
                                "x": monthly_trends['date'].tolist(),
                                "y": [clean_nan(v) for v in monthly_trends['federal_share']],
                                "line": {"color": "#2ca02c"}
                            },
                            {
                                "type": "scatter",
                                "mode": "lines+markers", 
                                "name": "State Share",
                                "x": monthly_trends['date'].tolist(),
                                "y": [clean_nan(v) for v in monthly_trends['state_share']],
                                "line": {"color": "#ff7f0e"}
                            },
                            {
                                "type": "scatter",
                                "mode": "lines+markers",
                                "name": "Patient Payments",
                                "x": monthly_trends['date'].tolist(),
                                "y": [clean_nan(v) for v in monthly_trends['patient_total']],
                                "line": {"color": "#d62728"}
                            }
                        ],
                        "layout": {
                            "yaxis": {"title": "Amount ($)", "tickformat": "$,.0f"},
                            "xaxis": {"title": "Month"}
                        }
                    })
                except Exception as e:
                    pass  # Skip if date processing fails

        # 1. Monthly Cost Trends by Service
        if has_cols(['date', 'service', 'total_cost']):
            monthly_by_service = df.pivot_table(
                index=df['date'].dt.strftime('%Y-%m'),
                columns='service',
                values='total_cost',
                aggfunc='sum'
            ).fillna(0)
            service_data = []
            for service in monthly_by_service.columns:
                service_data.append({
                    "type": "scatter",
                    "mode": "lines+markers",
                    "name": str(service),
                    "x": monthly_by_service.index.tolist(),
                    "y": [clean_nan(y) for y in monthly_by_service[service].tolist()]
                })
            
            if service_data:
                visualizations.append({
                    "type": "line",
                    "title": "Monthly Cost Trends by Service",
                    "data": service_data,
                    "layout": {
                        "yaxis": {"title": "Amount ($)", "tickformat": "$,.0f"},
                        "xaxis": {"title": "Month"}
                    }
                })

        # 2. Service Category Breakdown (Pie)
        if has_cols(['service', 'total_cost']):
            service_costs = df.groupby('service')['total_cost'].sum()
            total_cost = float(service_costs.sum()) or 1.0
            service_percentages = (service_costs / total_cost * 100).round(1)
            visualizations.append({
                "type": "pie",
                "title": "Cost Distribution by Service Category",
                "data": [{
                    "type": "pie",
                    "labels": [str(x) for x in service_costs.index.tolist()],
                    "values": [float(clean_nan(v)) for v in service_costs.values.tolist()],
                    "text": [f"${float(clean_nan(cost)):,.0f}<br>({float(clean_nan(pct))}%)"
                              for cost, pct in zip(service_costs, service_percentages)],
                    "textinfo": "label+text",
                    "hole": 0.4
                }]
            })

        # 3. Regional Cost Analysis
        if has_cols(['region', 'total_cost']):
            regional_analysis = df.groupby('region').agg({
                'total_cost': 'sum',
                **({'members': 'mean'} if 'members' in df.columns else {})
            }).fillna(0)
            if 'members' in regional_analysis.columns:
                regional_analysis['cost_per_member'] = (
                    regional_analysis['total_cost'] / regional_analysis['members'].replace({0: np.nan})
                ).fillna(0).round(2)

            visualizations.append({
                "type": "bar",
                "title": "Regional Cost Analysis",
                "data": [{
                    "type": "bar",
                    "x": [str(x) for x in regional_analysis.index.tolist()],
                    "y": [float(clean_nan(y)) for y in regional_analysis['total_cost'].tolist()],
                    "name": "Total Cost"
                }],
                "layout": {
                    "yaxis": {"title": "Amount ($)", "tickformat": "$,.0f"}
                }
            })

            if 'cost_per_member' in regional_analysis.columns:
                visualizations.append({
                    "type": "bar",
                    "title": "Cost per Member by Region",
                    "data": [{
                        "type": "bar",
                        "x": [str(x) for x in regional_analysis.index.tolist()],
                        "y": [float(clean_nan(y)) for y in regional_analysis['cost_per_member'].tolist()],
                        "name": "Cost per Member"
                    }],
                    "layout": {
                        "yaxis": {"title": "Cost per Member ($)", "tickformat": "$,.0f"}
                    }
                })

        # 4. MCO Performance Matrix
        if has_cols(['mco', 'total_cost']) and 'members' in df.columns:
            mco_analysis = df.groupby('mco').agg({
                'total_cost': 'sum',
                'members': 'mean'
            }).fillna(0)
            mco_analysis['cost_per_member'] = (
                mco_analysis['total_cost'] / mco_analysis['members'].replace({0: np.nan})
            ).fillna(0).round(2)
            mco_analysis['market_share'] = (
                mco_analysis['members'] / max(1.0, float(mco_analysis['members'].sum())) * 100
            ).round(1)

            visualizations.append({
                "type": "scatter",
                "title": "MCO Performance Matrix",
                "data": [{
                    "type": "scatter",
                    "x": [float(clean_nan(x)) for x in mco_analysis['members'].tolist()],
                    "y": [float(clean_nan(y)) for y in mco_analysis['cost_per_member'].tolist()],
                    "mode": "markers+text",
                    "text": [str(x) for x in mco_analysis.index.tolist()],
                    "textposition": "top center",
                    "marker": {
                        "size": [float(clean_nan(s)) * 2 for s in mco_analysis['market_share'].tolist()],
                        "sizemode": "diameter",
                        "sizeref": 0.1,
                    }
                }],
                "layout": {
                    "xaxis": {"title": "Number of Members"},
                    "yaxis": {"title": "Cost per Member ($)"},
                    "showlegend": False
                }
            })

        # 5. Monthly Member Trends
        if has_cols(['date']) and 'members' in df.columns:
            monthly_members = df.groupby(df['date'].dt.strftime('%Y-%m'))['members'].mean().round(0)
            visualizations.append({
                "type": "line",
                "title": "Monthly Member Trends",
                "data": [{
                    "type": "scatter",
                    "mode": "lines+markers",
                    "x": monthly_members.index.tolist(),
                    "y": [float(clean_nan(y)) for y in monthly_members.values.tolist()],
                    "name": "Members"
                }],
                "layout": {
                    "yaxis": {"title": "Number of Members"},
                    "xaxis": {"title": "Month"}
                }
            })

        # 6. Service Mix by Region
        if has_cols(['region', 'service', 'total_cost']):
            service_by_region = df.pivot_table(
                index='region',
                columns='service',
                values='total_cost',
                aggfunc='sum'
            ).fillna(0)
            service_traces = []
            for service in service_by_region.columns:
                service_traces.append({
                    "type": "bar",
                    "name": str(service),
                    "x": [str(x) for x in service_by_region.index.tolist()],
                    "y": [float(clean_nan(y)) for y in service_by_region[service].tolist()]
                })
            
            if service_traces:
                visualizations.append({
                    "type": "bar",
                    "title": "Service Mix by Region",
                    "data": service_traces,
                    "layout": {
                        "barmode": "stack",
                        "yaxis": {"title": "Amount ($)", "tickformat": "$,.0f"},
                        "xaxis": {"title": "Region"}
                    }
                })

        # 7. Cost Growth Analysis
        if has_cols(['date', 'total_cost']):
            monthly_growth = df.set_index('date').resample('ME')['total_cost'].sum().pct_change() * 100
            monthly_growth = monthly_growth.fillna(0)
            visualizations.append({
                "type": "bar",
                "title": "Monthly Cost Growth Rate (%)",
                "data": [{
                    "type": "bar",
                    "x": monthly_growth.index.strftime('%Y-%m').tolist(),
                    "y": [float(clean_nan(y)) for y in monthly_growth.values.tolist()],
                    "name": "Growth Rate",
                    "marker": {
                        "color": ["#ff4d4f" if float(clean_nan(x)) > 0 else "#52c41a" for x in monthly_growth.values]
                    }
                }],
                "layout": {
                    "yaxis": {"title": "Growth Rate (%)"},
                    "xaxis": {"title": "Month"}
                }
            })

        # Clean all visualizations before returning
        return [clean_for_json(viz) for viz in visualizations] 