from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Donation, EncryptedMessage
from .permissions import user_is_founder

User = get_user_model()


def serialize_user(user):
    """Returns a safe public representation of an authenticated user."""
    return {
        'id': user.id,
        'username': user.username,
        'email': user.email or user.username,
        'full_name': user.first_name,
        'is_staff': user.is_staff,
        'is_founder': user_is_founder(user),
    }


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, trim_whitespace=True)
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, min_length=8)

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists() or User.objects.filter(
            username__iexact=normalized
        ).exists():
            raise serializers.ValidationError(
                'An account with this email already exists.'
            )
        return normalized

    def create(self, validated_data):
        email = validated_data['email']
        return User.objects.create_user(
            username=email,
            email=email,
            password=validated_data['password'],
            first_name=validated_data['full_name'],
        )


class LoginSerializer(serializers.Serializer):
    email = serializers.CharField(trim_whitespace=True)
    password = serializers.CharField(write_only=True)


class EncryptedMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = EncryptedMessage
        fields = ['id', 'secret', 'created_at']
        read_only_fields = ['id', 'created_at']


class DonationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Donation
        fields = [
            'id',
            'donor_name',
            'donor_email',
            'amount_paise',
            'currency',
            'program',
            'provider',
            'status',
            'created_at',
        ]
