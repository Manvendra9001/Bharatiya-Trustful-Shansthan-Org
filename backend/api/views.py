import json
import time

import razorpay
from django.conf import settings
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.contrib.auth import authenticate, get_user_model
from django.db.models import Q
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Donation, EncryptedMessage, FounderKey
from .permissions import IsFounder, user_is_founder
from .serializers import (
    DonationSerializer,
    EncryptedMessageSerializer,
    LoginSerializer,
    RegisterSerializer,
    serialize_user,
)

User = get_user_model()


def _jwt_payload_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': serialize_user(user),
    }


def _get_razorpay_client():
    key_id = settings.RAZORPAY_KEY_ID
    key_secret = settings.RAZORPAY_KEY_SECRET
    if not key_id or not key_secret:
        return None, None
    return razorpay.Client(auth=(key_id, key_secret)), key_id


class HealthCheckView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({'status': 'ok'})


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'error': _first_error_message(serializer.errors)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = serializer.save()
        return Response(
            _jwt_payload_for_user(user), status=status.HTTP_201_CREATED
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'error': 'Email and password are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        identifier = serializer.validated_data['email'].strip()
        password = serializer.validated_data['password']

        matched_user = User.objects.filter(
            Q(email__iexact=identifier) | Q(username__iexact=identifier)
        ).first()
        username = matched_user.username if matched_user else identifier
        user = authenticate(request, username=username, password=password)

        if not user:
            return Response(
                {'error': 'Invalid email/username or password.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        return Response(_jwt_payload_for_user(user))


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({'user': serialize_user(request.user)})


class PublicKeysView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        keys = list(FounderKey.objects.values_list('public_key', flat=True))
        return Response({'public_keys': keys})


class FounderKeyView(APIView):
    permission_classes = [IsAuthenticated, IsFounder]

    def get(self, request):
        key_obj = FounderKey.objects.filter(user=request.user).first()
        return Response(
            {'private_key': key_obj.private_key if key_obj else None}
        )

    def post(self, request):
        public_key = str(request.data.get('public_key') or '').strip()
        private_key = str(request.data.get('private_key') or '').strip()
        if not public_key or not private_key:
            return Response(
                {'error': 'Both public_key and private_key are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        FounderKey.objects.update_or_create(
            user=request.user,
            defaults={
                'public_key': public_key,
                'private_key': private_key,
            },
        )
        return Response({'saved': True}, status=status.HTTP_201_CREATED)


class EncryptedMessageListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsAuthenticated(), IsFounder()]
        return [AllowAny()]

    def get(self, request):
        messages = EncryptedMessage.objects.all()[:200]
        return Response(
            {'messages': EncryptedMessageSerializer(messages, many=True).data}
        )

    def post(self, request):
        secret = str(request.data.get('secret') or '').strip()
        if not secret:
            return Response(
                {'error': 'Encrypted message payload is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        msg = EncryptedMessage.objects.create(secret=secret)
        return Response(
            EncryptedMessageSerializer(msg).data,
            status=status.HTTP_201_CREATED,
        )


class EncryptedMessageDetailView(APIView):
    permission_classes = [IsAuthenticated, IsFounder]

    def delete(self, request, message_id):
        message = EncryptedMessage.objects.filter(pk=message_id).first()
        if message is None:
            return Response(
                {'error': 'Message not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        message.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class DonationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if user_is_founder(request.user):
            queryset = Donation.objects.all()[:50]
        else:
            queryset = Donation.objects.filter(user=request.user)[:50]
        return Response(
            {'donations': DonationSerializer(queryset, many=True).data}
        )


class CreateRazorpayOrderView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        try:
            amount_in_rupees = float(request.data.get('amountInRupees', 0))
        except (TypeError, ValueError):
            amount_in_rupees = 0

        program = str(request.data.get('program') or 'General Fund').strip()[:80]
        donor_name = str(request.data.get('donorName') or '').strip()[:100]
        donor_email = str(request.data.get('donorEmail') or '').strip()[:120]
        donor_phone = str(request.data.get('donorPhone') or '').strip()[:20]

        if amount_in_rupees < 50:
            return Response(
                {'error': 'Donation amount must be at least ₹50.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not donor_name or not donor_email:
            return Response(
                {'error': 'Donor name and email are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_email(donor_email)
        except ValidationError:
            return Response(
                {'error': 'Enter a valid email address.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if donor_phone:
            phone_digits = ''.join(character for character in donor_phone if character.isdigit())
            if (
                not phone_digits.isascii()
                or not 7 <= len(phone_digits) <= 15
                or any(character not in '+0123456789 ().-' for character in donor_phone)
            ):
                return Response(
                    {'error': 'Enter a valid phone number.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        client, key_id = _get_razorpay_client()
        if not client:
            return Response(
                {
                    'error': (
                        'Razorpay is not configured yet. Add RAZORPAY_KEY_ID '
                        'and RAZORPAY_KEY_SECRET to backend/.env.'
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        amount_paise = round(amount_in_rupees * 100)
        try:
            order = client.order.create(
                {
                    'amount': amount_paise,
                    'currency': 'INR',
                    'receipt': f'bts_{int(time.time() * 1000)}',
                    'notes': {
                        'program': program,
                        'donorName': donor_name,
                        'donorEmail': donor_email,
                    },
                }
            )
        except Exception as exc:
            return Response(
                {'error': f'Razorpay order creation failed: {exc}'},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        Donation.objects.create(
            user=request.user if request.user.is_authenticated else None,
            donor_name=donor_name,
            donor_email=donor_email,
            donor_phone=donor_phone,
            amount_paise=amount_paise,
            currency=order.get('currency', 'INR'),
            program=program,
            provider='razorpay',
            provider_order_id=order['id'],
            status=Donation.STATUS_CREATED,
        )

        return Response(
            {
                'provider': 'razorpay',
                'keyId': key_id,
                'orderId': order['id'],
                'amountPaise': order['amount'],
                'currency': order['currency'],
            }
        )


class VerifyRazorpayPaymentView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        order_id = str(request.data.get('orderId') or '').strip()
        payment_id = str(request.data.get('paymentId') or '').strip()
        signature = str(request.data.get('signature') or '').strip()

        if not order_id or not payment_id or not signature:
            return Response(
                {'error': 'Missing orderId, paymentId, or signature.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        client, _ = _get_razorpay_client()
        if not client:
            return Response(
                {'error': 'Razorpay credentials are not configured.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        try:
            client.utility.verify_payment_signature(
                {
                    'razorpay_order_id': order_id,
                    'razorpay_payment_id': payment_id,
                    'razorpay_signature': signature,
                }
            )
        except razorpay.errors.SignatureVerificationError:
            return Response(
                {'error': 'Invalid Razorpay payment signature.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        Donation.objects.filter(provider_order_id=order_id).update(
            provider_payment_id=payment_id,
            status=Donation.STATUS_PAID,
        )

        return Response({'verified': True, 'paymentId': payment_id})


@method_decorator(csrf_exempt, name='dispatch')
class RazorpayWebhookView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        webhook_secret = settings.RAZORPAY_WEBHOOK_SECRET
        if not webhook_secret:
            return Response(
                {'error': 'RAZORPAY_WEBHOOK_SECRET is not configured.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        signature = request.headers.get('X-Razorpay-Signature', '')
        raw_body = request.body.decode('utf-8')
        client = razorpay.Client(
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
        )

        try:
            client.utility.verify_webhook_signature(
                raw_body, signature, webhook_secret
            )
        except razorpay.errors.SignatureVerificationError:
            return Response(
                {'error': 'Invalid webhook signature.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            event = json.loads(raw_body)
        except json.JSONDecodeError:
            return Response(
                {'error': 'Invalid JSON payload.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        event_name = event.get('event')
        payment_entity = (
            event.get('payload', {}).get('payment', {}).get('entity', {})
        )
        order_id = payment_entity.get('order_id')
        payment_id = payment_entity.get('id')

        if order_id:
            if event_name == 'payment.captured':
                Donation.objects.filter(provider_order_id=order_id).update(
                    provider_payment_id=payment_id,
                    status=Donation.STATUS_PAID,
                )
            elif event_name == 'payment.failed':
                Donation.objects.filter(provider_order_id=order_id).update(
                    provider_payment_id=payment_id,
                    status=Donation.STATUS_FAILED,
                )
            elif event_name == 'refund.created':
                Donation.objects.filter(provider_order_id=order_id).update(
                    status=Donation.STATUS_REFUNDED,
                )

        return Response({'received': True})


def _first_error_message(errors):
    for field, messages in errors.items():
        if isinstance(messages, list) and messages:
            return str(messages[0])
        return f'{field}: {messages}'
    return 'Invalid request data.'
