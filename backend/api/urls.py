from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    CreateRazorpayOrderView,
    DonationListView,
    EncryptedMessageDetailView,
    EncryptedMessageListCreateView,
    FounderKeyView,
    HealthCheckView,
    LoginView,
    MeView,
    PublicKeysView,
    RazorpayWebhookView,
    RegisterView,
    VerifyRazorpayPaymentView,
)

urlpatterns = [
    path('health/', HealthCheckView.as_view(), name='health'),
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='auth-refresh'),
    path('auth/me/', MeView.as_view(), name='auth-me'),
    path('keys/public/', PublicKeysView.as_view(), name='keys-public'),
    path('keys/me/', FounderKeyView.as_view(), name='keys-me'),
    path(
        'messages/',
        EncryptedMessageListCreateView.as_view(),
        name='messages',
    ),
    path(
        'messages/<uuid:message_id>/',
        EncryptedMessageDetailView.as_view(),
        name='message-detail',
    ),
    path('donations/', DonationListView.as_view(), name='donations'),
    path(
        'payments/create-order/',
        CreateRazorpayOrderView.as_view(),
        name='payments-create-order',
    ),
    path(
        'payments/verify/',
        VerifyRazorpayPaymentView.as_view(),
        name='payments-verify',
    ),
    path(
        'payments/webhook/',
        RazorpayWebhookView.as_view(),
        name='payments-webhook',
    ),
]
