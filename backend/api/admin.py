from django.contrib import admin

from .models import Donation, EncryptedMessage, Founder, FounderKey


@admin.register(Founder)
class FounderAdmin(admin.ModelAdmin):
    list_display = ('user', 'created_at')
    search_fields = ('user__email', 'user__username')


@admin.register(FounderKey)
class FounderKeyAdmin(admin.ModelAdmin):
    list_display = ('user', 'created_at')
    search_fields = ('user__email', 'user__username')


@admin.register(EncryptedMessage)
class EncryptedMessageAdmin(admin.ModelAdmin):
    list_display = ('id', 'created_at')
    readonly_fields = ('id', 'secret', 'created_at')


@admin.register(Donation)
class DonationAdmin(admin.ModelAdmin):
    list_display = (
        'donor_name',
        'donor_email',
        'amount_paise',
        'currency',
        'program',
        'status',
        'created_at',
    )
    list_filter = ('status', 'provider', 'program')
    search_fields = (
        'donor_name',
        'donor_email',
        'provider_order_id',
        'provider_payment_id',
    )
