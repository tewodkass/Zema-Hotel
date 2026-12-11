from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsFrontDeskOrManager, scope_queryset_by_branch
from .models import Invoice, Payment
from .serializers import InvoiceSerializer, PaymentSerializer


class InvoiceViewSet(viewsets.ModelViewSet):
    serializer_class = InvoiceSerializer
    permission_classes = [IsFrontDeskOrManager]
    filterset_fields = ["branch", "status", "reservation"]
    search_fields = ["invoice_number", "guest__full_name", "reservation__booking_code"]

    def get_queryset(self):
        qs = Invoice.objects.select_related(
            "branch", "guest", "reservation", "reservation__room"
        ).prefetch_related("payments")
        return scope_queryset_by_branch(qs, self.request.user)

    @action(detail=True, methods=["post"])
    def recalculate(self, request, pk=None):
        invoice = self.get_object()
        updated = Invoice.sync_for_reservation(invoice.reservation)
        return Response(InvoiceSerializer(updated).data)


class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [IsFrontDeskOrManager]
    filterset_fields = ["invoice", "method"]
    search_fields = ["reference_number", "invoice__invoice_number"]

    def get_queryset(self):
        qs = Payment.objects.select_related("invoice", "invoice__branch", "received_by")
        return scope_queryset_by_branch(qs, self.request.user, branch_field="invoice__branch")

    def perform_create(self, serializer):
        serializer.save(received_by=self.request.user)
