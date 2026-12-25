import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-[var(--ih-bg)] px-4 py-8 text-[var(--ih-text)] sm:px-8">
      <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-[var(--ih-border)] bg-[var(--ih-surface)] p-5 sm:p-8">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ih-primary)]">
          <ArrowLeft className="h-4 w-4" /> Back to TRAK
        </Link>
        <header className="space-y-2">
          <h1 className="text-3xl font-extrabold">TRAK Privacy Policy</h1>
          <p className="text-sm text-[var(--ih-text-secondary)]">Last updated: 25 December 2026</p>
        </header>
        <div className="space-y-6 text-sm leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold">1. Introduction</h2>
            <p>Welcome to TRAK. We are committed to protecting your personal information and respecting your privacy.</p>
            <p>This Privacy Policy explains how TRAK collects, uses, stores and manages information when you use our internship management application.</p>
            <p>By using TRAK, you can maintain your internship logbook, track attendance, manage tasks and prepare reports.</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">2. Who We Are</h2>
            <p>TRAK is operated by <strong>Precious Ayangbola</strong>.</p>
            <p>For privacy enquiries, contact <a className="font-semibold text-[var(--ih-primary)] underline" href="mailto:gettrakapp@gmail.com">gettrakapp@gmail.com</a>.</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">3. Information We Collect</h2>
            <p>We collect information necessary to provide TRAK’s features.</p>
            <strong>Account information</strong>
            <ul className="list-disc pl-5"><li>Full name</li><li>Email address</li><li>Account authentication information</li></ul>
            <strong>Internship information</strong>
            <ul className="list-disc pl-5"><li>Institution and course of study</li><li>Company or organization</li><li>Internship location</li><li>Start and end dates</li></ul>
            <strong>Activity information</strong>
            <ul className="list-disc pl-5"><li>Logbook entries</li><li>Attendance records</li><li>Tasks and deadlines</li><li>Reports and drafts</li><li>Supervisor details you choose to enter</li></ul>
            <strong>Application information</strong>
            <ul className="list-disc pl-5"><li>Preferences and notification settings</li><li>Record timestamps and synchronization information</li><li>Technical information processed by our hosting providers when you access the service</li></ul>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">4. How We Use Your Information</h2>
            <p>We use your information to</p>
            <ul className="list-disc pl-5">
              <li>Create and manage your account.</li><li>Save and organize internship records.</li>
              <li>Synchronize your information across devices.</li><li>Provide offline functionality.</li>
              <li>Generate reports from your saved records.</li><li>Deliver reminders and notifications.</li>
              <li>Maintain and improve the application.</li>
            </ul>
            <p>We process information necessary to provide the service you request. Where another lawful basis or your consent is required, we will use the appropriate basis and request consent separately where necessary.</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">5. How Your Information Is Stored</h2>
            <p>TRAK uses</p>
            <ul className="list-disc pl-5">
              <li><strong>Supabase</strong> for account authentication and cloud database storage.</li>
              <li><strong>Cloudflare</strong> for hosting and delivering the web application.</li>
              <li><strong>Local browser storage</strong> for offline access and synchronization.</li>
            </ul>
            <p>These providers may process information outside Nigeria depending on their infrastructure and hosting arrangements.</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">6. Sharing Your Information</h2>
            <p>Your internship records are intended for your personal account.</p>
            <p>We do not sell your personal information.</p>
            <p>We may share information with service providers where necessary to operate TRAK, or where disclosure is legally required.</p>
            <p>If you export a report or share your records with a supervisor, institution or another person, you are responsible for choosing the recipient.</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">7. Data Retention</h2>
            <p>We retain your account and internship information while it is needed to provide your account and its features.</p>
            <p>You may request deletion of your personal information. Certain information may be retained temporarily where legally required or where it remains in routine provider backups.</p>
            <p>Contact us for details about your specific retention or deletion request.</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">8. Your Privacy Rights</h2>
            <p>Subject to applicable law, you may request to</p>
            <ul className="list-disc pl-5">
              <li>Access your personal information.</li><li>Correct inaccurate information.</li>
              <li>Delete your personal information.</li><li>Receive a copy of your information.</li>
              <li>Object to certain processing.</li><li>Withdraw consent where processing depends on consent.</li>
            </ul>
            <p>Send requests to <a className="font-semibold text-[var(--ih-primary)] underline" href="mailto:gettrakapp@gmail.com">gettrakapp@gmail.com</a>.</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">9. Children&apos;s Privacy</h2>
            <p>Students under 18 should involve a parent or guardian when using TRAK.</p>
            <p>Where parental or guardian consent is legally required, the operator must obtain it before processing the child’s personal information.</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">10. Cookies and Local Storage</h2>
            <p>TRAK uses browser storage to support essential features, including keeping you signed in, saving preferences and accessing internship records offline.</p>
            <p>If additional tracking features are introduced, we will update this notice and obtain any required consent.</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">11. Changes to This Policy</h2>
            <p>We may update this policy when TRAK’s features or legal obligations change.</p>
            <p>The latest version will be available within TRAK, with its updated date.</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">12. Contact Us</h2>
            <p>For privacy questions, complaints or data requests, contact</p>
            <p><strong>Precious Ayangbola</strong><br />TRAK<br />Email — <a className="font-semibold text-[var(--ih-primary)] underline" href="mailto:gettrakapp@gmail.com">gettrakapp@gmail.com</a></p>
            <p>We will review and respond to your request in accordance with applicable law.</p>
          </section>
        </div>
      </article>
    </main>
  );
}
