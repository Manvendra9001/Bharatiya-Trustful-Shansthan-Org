from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from api.models import Founder

User = get_user_model()


class Command(BaseCommand):
    help = 'Grants Founder portal access to an existing user by email.'

    def add_arguments(self, parser):
        parser.add_argument('email', type=str, help='User email address')

    def handle(self, *args, **options):
        email = options['email'].strip().lower()
        user = User.objects.filter(email__iexact=email).first()
        if not user:
            raise CommandError(
                f'No user found with email "{email}". Sign up first on /login.'
            )

        _, created = Founder.objects.get_or_create(user=user)
        if created:
            self.stdout.write(
                self.style.SUCCESS(f'Granted Founder access to {user.email}')
            )
        else:
            self.stdout.write(f'{user.email} is already a Founder.')
