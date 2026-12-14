import uuid

from django.conf import settings
from django.db import models


class Founder(models.Model):
    """Marks a user account as an authorized organization founder."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='founder_profile',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Founder: {self.user.email or self.user.username}'


class FounderKey(models.Model):
    """Stores a founder's OpenPGP public key and passphrase-locked private key."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='pgp_key',
    )
    public_key = models.TextField()
    private_key = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'PGP Key: {self.user.email or self.user.username}'


class EncryptedMessage(models.Model):
    """Stores OpenPGP-encrypted contact/volunteer messages submitted from the site."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    secret = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Message {self.id} ({self.created_at:%Y-%m-%d %H:%M})'


class Donation(models.Model):
    """Tracks donation orders and payment verification status."""

    STATUS_CREATED = 'created'
    STATUS_PAID = 'paid'
    STATUS_FAILED = 'failed'
    STATUS_REFUNDED = 'refunded'

    STATUS_CHOICES = [
        (STATUS_CREATED, 'Created'),
        (STATUS_PAID, 'Paid'),
        (STATUS_FAILED, 'Failed'),
        (STATUS_REFUNDED, 'Refunded'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='donations',
    )
    donor_name = models.CharField(max_length=100)
    donor_email = models.EmailField(max_length=120)
    donor_phone = models.CharField(max_length=20, blank=True, default='')
    amount_paise = models.PositiveIntegerField()
    currency = models.CharField(max_length=10, default='INR')
    program = models.CharField(max_length=80, default='General Fund')
    provider = models.CharField(max_length=20, default='razorpay')
    provider_order_id = models.CharField(max_length=120, unique=True)
    provider_payment_id = models.CharField(
        max_length=120, unique=True, null=True, blank=True
    )
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default=STATUS_CREATED
    )
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return (
            f'{self.donor_name} · {self.currency} '
            f'{self.amount_paise / 100:.2f} ({self.status})'
        )
