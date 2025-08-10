from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session
from jose import JWTError, jwt
from models import AuditLog
import hashlib
import secrets

# Security configuration
SECRET_KEY = "your-secret-key-here"  # In production, use environment variable
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

def create_audit_log(
    db: Session,
    action: str,
    resource: Optional[str] = None,
    details: Optional[str] = None,
    user_id: str = "system",
    ip_address: Optional[str] = None
) -> None:
    """Create an audit log entry."""
    try:
        audit_log = AuditLog(
            timestamp=datetime.utcnow(),
            user_id=user_id,
            action=action,
            resource=resource,
            details=details,
            ip_address=ip_address,
            success=True
        )
        db.add(audit_log)
        db.commit()
    except Exception as e:
        db.rollback()
        raise Exception(f"Failed to create audit log: {str(e)}")

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create a JWT access token."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_token(token: str) -> dict:
    """Verify a JWT token."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise Exception("Invalid authentication credentials")

def mask_phi_data(data: str) -> str:
    """Mask PHI (Protected Health Information) for demo purposes."""
    if not data:
        return data
    
    # Simple masking - replace middle characters with asterisks
    if len(data) <= 4:
        return "*" * len(data)
    
    return data[:2] + "*" * (len(data) - 4) + data[-2:]

def generate_secure_token() -> str:
    """Generate a secure random token."""
    return secrets.token_urlsafe(32)

def hash_sensitive_data(data: str) -> str:
    """Hash sensitive data for storage."""
    return hashlib.sha256(data.encode()).hexdigest() 