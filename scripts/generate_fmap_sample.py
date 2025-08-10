#!/usr/bin/env python3
import os
import random
import math
from datetime import datetime, timedelta
import csv
import pandas as pd
import numpy as np

random.seed(42)

OUTPUT_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'sample_data', 'fmap_claims.csv')
os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)

def generate_fmap_claims_data(num_rows=200):
    """Generate realistic FMAP claims data that will create meaningful visualizations"""
    
    # Set random seed for reproducible data
    np.random.seed(42)
    random.seed(42)
    
    # Define realistic data ranges and distributions
    states = ['California', 'Texas', 'Florida', 'New York', 'Pennsylvania', 'Illinois', 'Ohio', 'Georgia', 'North Carolina', 'Michigan']
    regions = ['West', 'South', 'Northeast', 'Midwest']
    state_to_region = {
        'California': 'West', 'Texas': 'South', 'Florida': 'South', 'New York': 'Northeast', 
        'Pennsylvania': 'Northeast', 'Illinois': 'Midwest', 'Ohio': 'Midwest', 
        'Georgia': 'South', 'North Carolina': 'South', 'Michigan': 'Midwest'
    }
    
    services = ['Hospital', 'Pharmacy', 'Primary Care', 'Specialist', 'Mental Health', 'Emergency', 'Lab Tests', 'Surgery']
    mcos = ['HealthyPlan', 'WellCare', 'MediChoice', 'CareFirst', 'UnitedHealth']
    
    # Generate base data
    data = []
    start_date = datetime(2023, 1, 1)
    
    for i in range(num_rows):
        # Random date in the last 18 months
        days_offset = random.randint(0, 545)  # 18 months worth of days
        claim_date = start_date + timedelta(days=days_offset)
        
        # Select state and derive region
        state = random.choice(states)
        region = state_to_region[state]
        
        # Service type affects cost distribution
        service = random.choice(services)
        mco = random.choice(mcos)
        
        # Generate realistic cost based on service type
        if service == 'Hospital':
            base_cost = random.uniform(5000, 50000)
        elif service == 'Surgery':
            base_cost = random.uniform(8000, 40000)
        elif service == 'Emergency':
            base_cost = random.uniform(1500, 15000)
        elif service == 'Pharmacy':
            base_cost = random.uniform(50, 2000)
        elif service == 'Specialist':
            base_cost = random.uniform(200, 1500)
        elif service == 'Primary Care':
            base_cost = random.uniform(100, 800)
        elif service == 'Mental Health':
            base_cost = random.uniform(150, 1200)
        else:  # Lab Tests
            base_cost = random.uniform(75, 600)
        
        # Add some random variation
        billed_amount = base_cost * random.uniform(0.9, 1.3)
        allowed_amount = billed_amount * random.uniform(0.7, 0.95)  # Insurance negotiated rate
        
        # FMAP rate varies by state (realistic federal matching rates)
        fmap_rates = {
            'California': 0.50, 'Texas': 0.58, 'Florida': 0.61, 'New York': 0.50,
            'Pennsylvania': 0.52, 'Illinois': 0.50, 'Ohio': 0.64, 'Georgia': 0.67,
            'North Carolina': 0.67, 'Michigan': 0.66
        }
        fmap_rate = fmap_rates[state] + random.uniform(-0.02, 0.02)  # Small variation
        
        # Calculate federal and state shares
        federal_share = allowed_amount * fmap_rate
        state_share = allowed_amount * (1 - fmap_rate)
        
        # Patient responsibility (copays, deductibles, coinsurance)
        if service in ['Primary Care', 'Pharmacy']:
            copay = random.uniform(10, 50)
            deductible = random.uniform(0, 200)
            coinsurance_rate = random.uniform(0.05, 0.20)
        elif service in ['Hospital', 'Surgery']:
            copay = random.uniform(100, 500)
            deductible = random.uniform(500, 2000)
            coinsurance_rate = random.uniform(0.10, 0.30)
        else:
            copay = random.uniform(25, 150)
            deductible = random.uniform(100, 500)
            coinsurance_rate = random.uniform(0.10, 0.25)
        
        coinsurance = (allowed_amount - copay - deductible) * coinsurance_rate
        coinsurance = max(0, coinsurance)  # Can't be negative
        
        # Total patient responsibility
        patient_total = copay + deductible + coinsurance
        
        # Ensure patient doesn't pay more than allowed amount
        patient_total = min(patient_total, allowed_amount * 0.4)  # Cap at 40%
        
        # Adjust government shares if needed
        government_total = allowed_amount - patient_total
        federal_share = government_total * fmap_rate
        state_share = government_total * (1 - fmap_rate)
        
        # Recalculate individual patient components proportionally
        if patient_total > 0:
            copay = min(copay, patient_total * 0.4)
            deductible = min(deductible, patient_total * 0.5)
            coinsurance = patient_total - copay - deductible
            coinsurance = max(0, coinsurance)
        
        # Payment details
        payable_amount = federal_share + state_share  # What government pays
        reimbursed_amount = payable_amount * random.uniform(0.95, 1.0)  # Usually close to 100%
        
        # Member count for this claim
        members_affected = 1  # Individual claim
        
        row = {
            'patient_id': f'PAT_{i+1:06d}',
            'claim_id': f'CLM_{i+1:08d}',
            'date': claim_date.strftime('%Y-%m-%d'),
            'year': claim_date.year,
            'month': claim_date.month,
            'service': service,
            'region': region,
            'state': state,
            'mco': mco,
            'members': members_affected,
            'billed_amount': round(billed_amount, 2),
            'allowed_amount': round(allowed_amount, 2),
            'fmap_rate': round(fmap_rate, 3),
            'federal_share': round(federal_share, 2),
            'state_share': round(state_share, 2),
            'copay': round(copay, 2),
            'deductible': round(deductible, 2),
            'coinsurance': round(coinsurance, 2),
            'patient_total': round(patient_total, 2),
            'payable_amount': round(payable_amount, 2),
            'reimbursed_amount': round(reimbursed_amount, 2),
            'total_cost': round(allowed_amount, 2)
        }
        
        data.append(row)
    
    return pd.DataFrame(data)

if __name__ == "__main__":
    # Generate comprehensive dataset
    print("Generating FMAP claims data with realistic distributions...")
    
    # Create larger dataset
    df = generate_fmap_claims_data(500)
    
    # Add some summary statistics
    print(f"\nDataset Summary:")
    print(f"Total rows: {len(df)}")
    print(f"Date range: {df['date'].min()} to {df['date'].max()}")
    print(f"Total healthcare costs: ${df['total_cost'].sum():,.2f}")
    print(f"Average federal share: {df['federal_share'].sum() / df['total_cost'].sum():.1%}")
    print(f"Average patient responsibility: {df['patient_total'].sum() / df['total_cost'].sum():.1%}")
    
    print(f"\nService distribution:")
    print(df['service'].value_counts())
    
    print(f"\nRegional distribution:")
    print(df['region'].value_counts())
    
    # Save main dataset
    df.to_csv('../sample_data/fmap_claims.csv', index=False)
    print(f"\nSaved full dataset to: ../sample_data/fmap_claims.csv")
    
    # Create smaller version for quick testing
    df_small = df.head(50)
    df_small.to_csv('../sample_data/fmap_claims_50.csv', index=False)
    print(f"Saved small dataset to: ../sample_data/fmap_claims_50.csv")
    
    print("\n✅ FMAP claims data generated successfully!")
    print("This data will create meaningful visualizations showing:")
    print("- Government vs Patient cost distribution (pie charts)")
    print("- Federal vs State spending breakdown (donut charts)")
    print("- Service category cost analysis (bar charts)")
    print("- Regional spending patterns (geographic charts)")
    print("- Cost trends over time (line charts)") 