from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database import get_db
from app.models.user import CustomerAddress, User
from app.schemas.profile import AddressOut, ProfileOut, ProfileUpdate

router = APIRouter(prefix="/api/profile", tags=["Customer Profile"])


def _serialize_profile(user: User, db: Session) -> ProfileOut:
    default_addr = (
        db.query(CustomerAddress)
        .filter(CustomerAddress.user_id == user.id, CustomerAddress.is_default.is_(True))
        .first()
    )
    if not default_addr:
        default_addr = (
            db.query(CustomerAddress)
            .filter(CustomerAddress.user_id == user.id)
            .first()
        )
    return ProfileOut(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        phone=user.phone,
        default_address=(
            AddressOut.model_validate(default_addr) if default_addr else None
        ),
    )


@router.get("", response_model=ProfileOut)
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _serialize_profile(current_user, db)


@router.put("", response_model=ProfileOut)
def update_profile(
    payload: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.full_name = " ".join(payload.full_name.strip().split())
    if payload.phone is not None:
        current_user.phone = payload.phone.strip() or None

    if payload.address is not None:
        addr = (
            db.query(CustomerAddress)
            .filter(
                CustomerAddress.user_id == current_user.id,
                CustomerAddress.is_default.is_(True),
            )
            .first()
        )
        if addr:
            addr.full_name = payload.address.full_name.strip()
            addr.phone = payload.address.phone.strip()
            addr.address_line = payload.address.address_line.strip()
            addr.city = payload.address.city.strip()
            addr.state = payload.address.state.strip()
            addr.pin_code = payload.address.pin_code.strip()
        else:
            db.add(
                CustomerAddress(
                    user_id=current_user.id,
                    full_name=payload.address.full_name.strip(),
                    phone=payload.address.phone.strip(),
                    address_line=payload.address.address_line.strip(),
                    city=payload.address.city.strip(),
                    state=payload.address.state.strip(),
                    pin_code=payload.address.pin_code.strip(),
                    is_default=True,
                )
            )

    db.commit()
    db.refresh(current_user)
    return _serialize_profile(current_user, db)
