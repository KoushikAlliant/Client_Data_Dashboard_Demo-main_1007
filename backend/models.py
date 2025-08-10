from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime

class Expenditure(Base):
    """Medicaid expenditure records."""
    __tablename__ = "expenditures"
    
    id = Column(Integer, primary_key=True, index=True)
    date = Column(DateTime, nullable=False)
    service = Column(String(100), nullable=False)
    region = Column(String(50), nullable=False)
    mco = Column(String(100), nullable=False)
    members = Column(Integer, nullable=False)
    total_cost = Column(Float, nullable=False)
    federal_share = Column(Float)
    state_share = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)

class FMAPRate(Base):
    """Federal Medical Assistance Percentage rates by year."""
    __tablename__ = "fmap_rates"
    
    id = Column(Integer, primary_key=True, index=True)
    year = Column(Integer, nullable=False, unique=True)
    fmap_rate = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class MCO(Base):
    """Managed Care Organization information."""
    __tablename__ = "mcos"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    region = Column(String(50), nullable=False)
    members = Column(Integer, nullable=False)
    contract_start = Column(DateTime)
    contract_end = Column(DateTime)
    performance_rating = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)

class AuditLog(Base):
    """Audit log for HIPAA compliance."""
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    user_id = Column(String(100), nullable=False)
    action = Column(String(100), nullable=False)
    resource = Column(String(200))
    details = Column(Text)
    ip_address = Column(String(45))
    success = Column(Integer, default=1)

class Report(Base):
    """Generated reports storage."""
    __tablename__ = "reports"
    
    id = Column(Integer, primary_key=True, index=True)
    report_type = Column(String(50), nullable=False)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    generated_by = Column(String(100), nullable=False)
    generated_at = Column(DateTime, default=datetime.utcnow)
    parameters = Column(Text)  # JSON string of report parameters 