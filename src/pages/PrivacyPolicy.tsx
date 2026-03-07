import { Link } from 'react-router-dom';
import PageMeta from '@/components/common/PageMeta';

export default function PrivacyPolicy() {
  return (
    <>
      <PageMeta
        title="Privacy Policy — Preto.ai"
        description="Preto.ai Privacy Policy — how we collect, use, and protect your data."
      />
      <div className="min-h-screen bg-white">
        {/* Header */}
        <header className="border-b border-gray-200 sticky top-0 bg-white z-10">
          <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
            <Link to="/login" className="flex items-center gap-2 text-gray-900 font-semibold text-lg">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-indigo-600">
                <rect width="24" height="24" rx="6" fill="currentColor" />
                <path d="M7 12h10M12 7v10" stroke="white" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Preto.ai
            </Link>
            <Link to="/service" className="text-sm text-gray-500 hover:text-gray-800 transition-colors">
              Terms of Service →
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="max-w-3xl mx-auto px-6 py-12">
          <div className="mb-10">
            <h1 className="text-3xl font-bold text-gray-900 mb-3">Privacy Policy</h1>
            <p className="text-sm text-gray-500">Effective date: March 1, 2026 · Last updated: March 1, 2026</p>
          </div>

          <div className="prose prose-gray max-w-none space-y-8 text-gray-700 leading-relaxed">

            <section>
              <p>
                Preto.ai ("Preto", "we", "us", or "our") operates the Preto.ai platform — an LLM cost
                optimization and observability service. This Privacy Policy explains what information we
                collect when you use our website at <strong>app.preto.ai</strong> and our API proxy
                service, how we use it, and your rights regarding that information.
              </p>
              <p className="mt-3">
                By accessing or using Preto.ai, you agree to this Privacy Policy. If you do not agree,
                please discontinue use of the service.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Information We Collect</h2>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">1.1 Account Information</h3>
              <p>
                When you sign up, we collect your name, email address, and (optionally) your company
                name. If you authenticate via Google or GitHub OAuth, we receive your name, email,
                and profile picture from that provider.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">1.2 Usage and Proxy Data</h3>
              <p>
                Our proxy service sits between your application and LLM providers (such as OpenAI
                and Anthropic). When you route requests through our proxy, we log metadata for
                analytics purposes, which may include:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li>LLM provider, model name, and request timestamp</li>
                <li>Token counts (prompt tokens, completion tokens, total tokens)</li>
                <li>Estimated cost per request</li>
                <li>Response latency and HTTP status codes</li>
                <li>Tags and metadata you attach to requests</li>
                <li>Request and response payloads, if you enable prompt logging (disabled by default)</li>
              </ul>
              <p className="mt-3">
                Prompt and response content is <strong>never logged by default</strong>. You must
                explicitly enable prompt logging in your workspace settings. When enabled, prompt
                content is stored encrypted at rest and subject to your data retention settings.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">1.3 Payment Information</h3>
              <p>
                Billing and payment processing is handled by Stripe. We do not store full credit card
                numbers on our servers. We retain billing records (amounts charged, plan tier, invoice
                history) for legal and accounting purposes.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">1.4 Technical and Log Data</h3>
              <p>
                We automatically collect IP addresses, browser type, operating system, referring URLs,
                and pages visited on our web application. This information is used for security
                monitoring, debugging, and improving the service.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">1.5 Cookies and Local Storage</h3>
              <p>
                We use browser local storage to maintain your authenticated session (access and
                refresh tokens). We do not use third-party advertising cookies. We may use first-party
                cookies for session management and preference storage.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">2. How We Use Your Information</h2>
              <p>We use the information we collect to:</p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li>Provide, operate, and maintain the Preto.ai platform</li>
                <li>Display cost analytics, usage dashboards, and recommendations in your account</li>
                <li>Send transactional emails (account verification, billing receipts, alerts you configure)</li>
                <li>Enforce usage limits and billing based on your plan tier</li>
                <li>Detect and prevent abuse, fraud, and security incidents</li>
                <li>Comply with legal obligations</li>
                <li>Improve the service through aggregate, anonymized usage analysis</li>
              </ul>
              <p className="mt-3">
                We do not sell your personal data or your LLM usage data to third parties. We do not
                use your data to train machine learning models.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Data Retention</h2>
              <p>
                By default, LLM request logs are retained for <strong>90 days</strong>. You can adjust
                this retention period in your workspace settings (minimum 7 days, maximum 365 days on
                paid plans). Account data is retained as long as your account is active.
              </p>
              <p className="mt-3">
                When you delete your account, we delete your personal data and LLM logs within 30 days,
                except where retention is required by law (e.g., billing records may be retained for up
                to 7 years for tax purposes).
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Data Sharing and Disclosure</h2>
              <p>We share your data only in these circumstances:</p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li>
                  <strong>Service Providers:</strong> We use infrastructure providers (AWS), payment
                  processors (Stripe), and email services. These providers process data only as needed
                  to provide their services under data processing agreements.
                </li>
                <li>
                  <strong>Team Members:</strong> Other members of your Preto.ai workspace can see
                  usage analytics and logs within that workspace according to their assigned role.
                </li>
                <li>
                  <strong>Legal Requirements:</strong> We may disclose information when required by
                  applicable law, court order, or government regulation.
                </li>
                <li>
                  <strong>Business Transfers:</strong> If Preto.ai is acquired or merges with another
                  company, your information may be transferred as part of that transaction. We will
                  notify you via email before your data is subject to a different privacy policy.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Data Security</h2>
              <p>
                We implement industry-standard security measures including:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li>TLS encryption for all data in transit</li>
                <li>AES-256 encryption for API keys and sensitive credentials stored at rest</li>
                <li>Prompt content encrypted at rest when prompt logging is enabled</li>
                <li>Role-based access controls within workspaces</li>
                <li>JWT-based authentication with short-lived access tokens</li>
              </ul>
              <p className="mt-3">
                No method of transmission over the internet or electronic storage is 100% secure.
                While we strive to protect your data, we cannot guarantee absolute security.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Your Rights</h2>
              <p>
                Depending on your location, you may have the following rights regarding your personal data:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li><strong>Access:</strong> Request a copy of the personal data we hold about you.</li>
                <li><strong>Correction:</strong> Request correction of inaccurate or incomplete data.</li>
                <li><strong>Deletion:</strong> Request deletion of your account and associated data.</li>
                <li><strong>Portability:</strong> Request an export of your data in a machine-readable format.</li>
                <li><strong>Objection:</strong> Object to certain processing activities.</li>
              </ul>
              <p className="mt-3">
                To exercise these rights, email us at{' '}
                <a href="mailto:privacy@preto.ai" className="text-indigo-600 hover:underline">
                  privacy@preto.ai
                </a>
                . We will respond within 30 days.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">7. International Data Transfers</h2>
              <p>
                Preto.ai is hosted on AWS infrastructure in the United States (us-east-1). If you are
                accessing the service from outside the United States, your information will be
                transferred to, stored, and processed in the United States. By using the service, you
                consent to this transfer.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Children's Privacy</h2>
              <p>
                Preto.ai is not directed to children under the age of 16. We do not knowingly collect
                personal information from children. If we become aware that a child under 16 has
                provided us with personal data, we will delete it promptly.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy from time to time. When we make material changes, we
                will notify you by email or by posting a notice in the Preto.ai dashboard at least 14
                days before the change takes effect. Continued use of the service after the effective
                date constitutes acceptance of the updated policy.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">10. Contact Us</h2>
              <p>
                If you have questions about this Privacy Policy or how we handle your data, please
                contact us:
              </p>
              <div className="mt-3 text-gray-700">
                <p><strong>Preto.ai</strong></p>
                <p>
                  Email:{' '}
                  <a href="mailto:privacy@preto.ai" className="text-indigo-600 hover:underline">
                    privacy@preto.ai
                  </a>
                </p>
              </div>
            </section>

          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-gray-200 mt-12">
          <div className="max-w-3xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-gray-500">
            <span>© {new Date().getFullYear()} Preto.ai. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <Link to="/policy" className="text-indigo-600 font-medium">Privacy Policy</Link>
              <Link to="/service" className="hover:text-gray-800 transition-colors">Terms of Service</Link>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
