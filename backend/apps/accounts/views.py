from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import User, UserRole
from .permissions import IsOwnerOrManager, scope_queryset_by_branch
from .serializers import (
    CustomerRegisterSerializer,
    EmployeeWriteSerializer,
    LoginSerializer,
    UserSerializer,
)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class RegisterView(generics.CreateAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CustomerRegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class EmployeeViewSet(viewsets.ModelViewSet):
    """Manage ZEMA hotel staff across branches with RBAC role assignment."""

    permission_classes = [IsOwnerOrManager]
    filterset_fields = ["role", "branch", "is_active"]
    search_fields = ["username", "email", "first_name", "last_name", "phone", "job_title"]

    def get_queryset(self):
        qs = User.objects.exclude(role=UserRole.CUSTOMER).select_related("branch").order_by("id")
        return scope_queryset_by_branch(qs, self.request.user)

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return EmployeeWriteSerializer
        return UserSerializer

    def perform_create(self, serializer):
        user = self.request.user
        if not user.is_owner_level and user.branch_id:
            serializer.save(branch_id=user.branch_id)
        else:
            serializer.save()
