import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const controllerName = import.meta.env.VITE_PRIVACY_CONTROLLER_NAME?.trim() || 'Precious Ayangbola, operating TRAK';
const controllerAddress = import.meta.env.VITE_PRIVACY_CONTROLLER_ADDRESS?.trim();
const contactEmail = import.meta.env.VITE_PRIVACY_CONTACT_EMAIL?.trim() || 'gettrakapp@gmail.com';
const contactReady = Boolean(controllerName && controllerAddress && contactEmail);

export function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-[var(--ih-bg)] px-4 py-8 text-[var(--ih-text)] sm:px-8">
      <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-[var(--ih-border)] bg-[var(--ih-surface)] p-5 sm:p-8">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ih-primary)]">
          <ArrowLeft className="h-4 w-4" /> Back to TRAK
        </Link>
        <header className="space-y-2">
          <h1 className="text-3xl font-extrabold">TRAK Privacy Notice</h1>
          <p className="text-sm text-[var(--ih-text-secondary)]">Last updated 23 December 2026</p>
        </header>
        {!contactReady && (
          <p className="rounded-xl border border-amber-500 p-3 text-sm">
            Draft notice. The TRAK operator’s name, business contact address and privacy email still need to be configured.
          </p>
        )}
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Who is responsible</h2>
          <p className="text-sm leading-relaxed">TRAK is operated by {controllerName || 'the TRAK operator'}.</p>
          {controllerAddress && <p className="text-sm">Contact address: {controllerAddress}</p>}
          <p className="text-sm">
            Privacy enquiries and requests can be sent to{' '}
            {contactEmail ? <a className="font-semibold text-[var(--ih-primary)] underline" href={'mailto:' + contactEmail}>{contactEmail}</a> : 'the operator once a privacy contact is published'}.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Information we use</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
            <li>Account details, including your name, email and account identifier. Supabase Auth handles your sign-in credentials.</li>
            <li>Profile and internship details, including any phone number, institution, course, company, location and internship dates you enter.</li>
            <li>Logbook entries, attendance, tasks, reports, supervisor contact details, notifications and preferences you create or select.</li>
            <li>Record timestamps, versions and synchronization information used to keep your local and cloud records up to date.</li>
          </ul>
          <p className="text-sm leading-relaxed">Only enter supervisor contact details you are authorized to use. Avoid putting sensitive information about yourself or others in free-text entries.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Why we use it</h2>
          <p className="text-sm leading-relaxed">We use account and internship information to provide the features you request, including saving records, preparing reports and syncing across devices. Processing needed to provide the service is based on providing the service you request. We use necessary operational information to maintain and troubleshoot the service where a lawful basis applies.</p>
          <p className="text-sm leading-relaxed">Optional browser notifications depend on your browser settings. You can change those settings at any time. Where consent is required, it must be requested separately.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Where information is stored and shared</h2>
          <p className="text-sm leading-relaxed">TRAK uses local browser storage for offline records and Supabase for authentication and cloud data storage. Cloudflare hosts the web app. These providers may process information to operate their services, including in countries outside Nigeria depending on the hosting arrangements.</p>
          <p className="text-sm leading-relaxed">Reports you export or share are under your control. Avoid sharing them with people who should not see the information.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Retention and deletion</h2>
          <p className="text-sm leading-relaxed">Account and internship records are intended to be kept while your account is in use. You can request deletion through the privacy contact. Some information may need to be retained for legal obligations or until provider backups expire. Ask the operator for the applicable retention period and deletion status.</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Your choices and rights</h2>
          <p className="text-sm leading-relaxed">Depending on applicable law, you may request access, correction, deletion, restriction or a copy of your personal data, and may object to certain processing or withdraw consent. Contact the operator to make a request. You may also lodge a complaint with the <a className="font-semibold text-[var(--ih-primary)] underline" href="https://ndpc.gov.ng/" target="_blank" rel="noreferrer">Nigeria Data Protection Commission</a>.</p>
          <p className="text-sm leading-relaxed">If you are under 18, involve a parent or guardian. The operator must arrange any parental consent required by applicable law before processing a child’s data.</p>
        </section>
      </article>
    </main>
  );
}
