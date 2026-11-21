"""
Audit logging service.
"""

import logging
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.models import AuditLog, new_uuid

logger = logging.getLogger("smart_bus.audit")


async def log_action(
    db: AsyncSession,
    actor: str,
    action: str,
    entity_type: str = None,
    entity_id: str = None,
    details: str = None,
) -> AuditLog:
    """Record an audit log entry."""
    entry = AuditLog(
        id=new_uuid(),
        actor=actor,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
    )
    db.add(entry)
    await db.flush()
    logger.info(f"Audit: {actor} -> {action} on {entity_type}/{entity_id}")
    return entry
