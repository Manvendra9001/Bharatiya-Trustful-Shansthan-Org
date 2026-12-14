import { ORGANIZATION_CONTACT } from '@/data/siteContent';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <strong>{ORGANIZATION_CONTACT.name}</strong>
        <p>
          Empowering underprivileged children through education and skills,
          building futures rooted in dignity, purpose and hope.
        </p>
        <p className="footer-address">{ORGANIZATION_CONTACT.address}</p>
        <p className="footer-contact">
          Ph. {ORGANIZATION_CONTACT.landline} · M. {ORGANIZATION_CONTACT.mobile}{' '}
          · Outreach ({ORGANIZATION_CONTACT.outreachContactName}):{' '}
          {ORGANIZATION_CONTACT.outreachPhone} ·{' '}
          <a href={`mailto:${ORGANIZATION_CONTACT.email}`}>
            {ORGANIZATION_CONTACT.email}
          </a>
        </p>
        <p className="tag">© 2026 · Knowledge. Skills. Dignity.</p>
      </div>
    </footer>
  );
}
