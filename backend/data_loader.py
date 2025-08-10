from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from database import SessionLocal
from models import Expenditure, FMAPRate, MCO
import random

def load_sample_data():
    """Load sample Medicaid data for demonstration."""
    db = SessionLocal()
    try:
        # Check if data already exists
        if db.query(Expenditure).first():
            print("Sample data already loaded")
            return
        
        # Sample FMAP rates
        fmap_rates = [
            FMAPRate(year=2024, fmap_rate=0.62),
            FMAPRate(year=2025, fmap_rate=0.64),
            FMAPRate(year=2023, fmap_rate=0.60)
        ]
        
        for rate in fmap_rates:
            db.add(rate)
        
        # Sample MCOs
        mcos = [
            MCO(name="HealthyPlan", region="North", members=1200, performance_rating=4.2),
            MCO(name="WellCare", region="South", members=950, performance_rating=3.8),
            MCO(name="MediChoice", region="East", members=1100, performance_rating=4.0),
            MCO(name="CareMax", region="West", members=850, performance_rating=3.9),
            MCO(name="UnityHealth", region="Central", members=1300, performance_rating=4.3)
        ]
        
        for mco in mcos:
            db.add(mco)
        
        # Sample expenditure data
        services = ["Hospital", "Pharmacy", "Mental Health", "Long-term Care", "Dental", "Vision"]
        regions = ["North", "South", "East", "West", "Central"]
        mco_names = ["HealthyPlan", "WellCare", "MediChoice", "CareMax", "UnityHealth"]
        
        # Generate data for the last 24 months
        start_date = datetime.now() - timedelta(days=730)
        
        expenditures = []
        for i in range(500):  # Generate 500 sample records
            date = start_date + timedelta(days=random.randint(0, 730))
            service = random.choice(services)
            region = random.choice(regions)
            mco = random.choice(mco_names)
            
            # Base costs vary by service type
            base_costs = {
                "Hospital": (200000, 500000),
                "Pharmacy": (50000, 150000),
                "Mental Health": (30000, 80000),
                "Long-term Care": (100000, 300000),
                "Dental": (20000, 60000),
                "Vision": (10000, 30000)
            }
            
            min_cost, max_cost = base_costs[service]
            total_cost = random.uniform(min_cost, max_cost)
            members = random.randint(800, 1500)
            
            # Calculate federal and state shares (using FMAP rate)
            year = date.year
            fmap_rate = 0.64 if year >= 2025 else 0.62 if year >= 2024 else 0.60
            federal_share = total_cost * fmap_rate
            state_share = total_cost * (1 - fmap_rate)
            
            expenditure = Expenditure(
                date=date,
                service=service,
                region=region,
                mco=mco,
                members=members,
                total_cost=total_cost,
                federal_share=federal_share,
                state_share=state_share
            )
            expenditures.append(expenditure)
        
        for exp in expenditures:
            db.add(exp)
        
        db.commit()
        print(f"Loaded {len(expenditures)} sample expenditure records")
        print(f"Loaded {len(mcos)} MCO records")
        print(f"Loaded {len(fmap_rates)} FMAP rate records")
        
    except Exception as e:
        db.rollback()
        print(f"Error loading sample data: {e}")
    finally:
        db.close() 