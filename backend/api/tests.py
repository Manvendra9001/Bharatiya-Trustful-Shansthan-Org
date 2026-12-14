import hashlib
import hmac
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Donation, EncryptedMessage, Founder

User = get_user_model()


class AuthAndPortalTests(APITestCase):
    def test_register_login_and_me(self):
        register_res = self.client.post(
            '/api/auth/register/',
            {
                'full_name': 'Test Donor',
                'email': 'donor@example.com',
                'password': 'strongpassword123',
            },
            format='json',
        )
        self.assertEqual(register_res.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', register_res.data)
        self.assertEqual(register_res.data['user']['email'], 'donor@example.com')
        self.assertFalse(register_res.data['user']['is_founder'])

        # Duplicate email is rejected cleanly
        dup_res = self.client.post(
            '/api/auth/register/',
            {
                'full_name': 'Another',
                'email': 'DONOR@example.com',
                'password': 'strongpassword123',
            },
            format='json',
        )
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Login returns access token and user
        login_res = self.client.post(
            '/api/auth/login/',
            {'email': 'donor@example.com', 'password': 'strongpassword123'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        token = login_res.data['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        me_res = self.client.get('/api/auth/me/')
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['user']['email'], 'donor@example.com')

        # Non-founder cannot view encrypted messages
        msg_res = self.client.get('/api/messages/')
        self.assertEqual(msg_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_founder_keys_and_encrypted_messages(self):
        user = User.objects.create_user(
            username='founder@example.com',
            email='founder@example.com',
            password='founderpassword123',
            first_name='Founder',
        )
        Founder.objects.create(user=user)

        login_res = self.client.post(
            '/api/auth/login/',
            {'email': 'founder@example.com', 'password': 'founderpassword123'},
            format='json',
        )
        token = login_res.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

        save_key_res = self.client.post(
            '/api/keys/me/',
            {'public_key': 'PUBLIC_KEY_BLOCK', 'private_key': 'PRIVATE_KEY_BLOCK'},
            format='json',
        )
        self.assertEqual(save_key_res.status_code, status.HTTP_201_CREATED)

        # Public keys endpoint works anonymously
        self.client.credentials()
        pub_res = self.client.get('/api/keys/public/')
        self.assertEqual(pub_res.status_code, status.HTTP_200_OK)
        self.assertEqual(pub_res.data['public_keys'], ['PUBLIC_KEY_BLOCK'])

        # Visitor can submit encrypted message
        post_msg = self.client.post(
            '/api/messages/',
            {'secret': '-----BEGIN PGP MESSAGE-----\nabc\n-----END PGP MESSAGE-----'},
            format='json',
        )
        self.assertEqual(post_msg.status_code, status.HTTP_201_CREATED)
        self.assertEqual(EncryptedMessage.objects.count(), 1)

        # Founder can retrieve messages
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        list_msg = self.client.get('/api/messages/')
        self.assertEqual(list_msg.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_msg.data['messages']), 1)

    def test_superuser_can_login_by_username_as_founder(self):
        User.objects.create_superuser(
            username='btsindia@121',
            email='',
            password='supersecretpassword',
        )
        login_res = self.client.post(
            '/api/auth/login/',
            {'email': 'BTSINDIA@121', 'password': 'supersecretpassword'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertTrue(login_res.data['user']['is_founder'])
        self.assertTrue(login_res.data['user']['is_staff'])


class RazorpayPaymentTests(APITestCase):
    @override_settings(RAZORPAY_KEY_ID='', RAZORPAY_KEY_SECRET='')
    def test_create_order_requires_razorpay_config(self):
        res = self.client.post(
            '/api/payments/create-order/',
            {
                'amountInRupees': 500,
                'program': 'General Fund',
                'donorName': 'Asha',
                'donorEmail': 'asha@example.com',
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    @override_settings(
        RAZORPAY_KEY_ID='rzp_test_123',
        RAZORPAY_KEY_SECRET='rzp_secret_456',
    )
    @patch('api.views.razorpay.Client')
    def test_create_and_verify_razorpay_order(self, mock_client_cls):
        mock_client = MagicMock()
        mock_client.order.create.return_value = {
            'id': 'order_test_001',
            'amount': 50000,
            'currency': 'INR',
        }
        mock_client_cls.return_value = mock_client

        create_res = self.client.post(
            '/api/payments/create-order/',
            {
                'amountInRupees': 500,
                'program': 'Remedial Learning',
                'donorName': 'Asha',
                'donorEmail': 'asha@example.com',
                'donorPhone': '9999999999',
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_200_OK)
        self.assertEqual(create_res.data['orderId'], 'order_test_001')
        self.assertEqual(create_res.data['keyId'], 'rzp_test_123')
        self.assertEqual(
            Donation.objects.get(provider_order_id='order_test_001').status,
            Donation.STATUS_CREATED,
        )

        # Verify payment with valid signature using real razorpay utility logic
        import razorpay as real_razorpay

        real_client = real_razorpay.Client(auth=('rzp_test_123', 'rzp_secret_456'))
        mock_client.utility = real_client.utility

        payment_id = 'pay_test_999'
        sig = hmac.new(
            b'rzp_secret_456',
            f'order_test_001|{payment_id}'.encode('utf-8'),
            hashlib.sha256,
        ).hexdigest()

        verify_res = self.client.post(
            '/api/payments/verify/',
            {
                'orderId': 'order_test_001',
                'paymentId': payment_id,
                'signature': sig,
            },
            format='json',
        )
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.assertTrue(verify_res.data['verified'])
        self.assertEqual(
            Donation.objects.get(provider_order_id='order_test_001').status,
            Donation.STATUS_PAID,
        )
