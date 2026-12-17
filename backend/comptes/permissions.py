from rest_framework.permissions import SAFE_METHODS, BasePermission


def est_admin(user) -> bool:
    return bool(user and user.is_authenticated and getattr(user, "est_admin", False))


class AdminOuLecture(BasePermission):
    """Lecture pour tous, écriture réservée aux administrateurs."""

    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or est_admin(request.user)


class EstAdmin(BasePermission):
    def has_permission(self, request, view):
        return est_admin(request.user)
