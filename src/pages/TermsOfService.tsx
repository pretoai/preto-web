import { Link } from 'react-router-dom';
import PageMeta from '@/components/common/PageMeta';

export default function TermsOfService() {
  return (
    <>
      <PageMeta
        title="Terms of Service — Preto.ai"
        description="Preto.ai Terms of Service — the terms and conditions governing use of the Preto.ai platform."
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
            <Link to="/policy" className="text-sm text-gray-500 hover:text-gray-800 transition-colors">
              Privacy Policy →
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="max-w-3xl mx-auto px-6 py-12">
          <div className="mb-10">
            <h1 className="text-3xl font-bold text-gray-900 mb-3">Terms of Service</h1>
            <p className="text-sm text-gray-500">Effective date: March 1, 2026 · Last updated: March 1, 2026</p>
          </div>

          <div className="prose prose-gray max-w-none space-y-8 text-gray-700 leading-relaxed">

            <section>
              <p>
                These Terms of Service ("Terms") govern your access to and use of the Preto.ai
                platform ("Service"), provided by Preto.ai ("Preto", "we", "us", or "our"). By
                creating an account or using the Service, you agree to be bound by these Terms. If
                you are using the Service on behalf of a company or organisation, you represent that
                you have authority to bind that entity to these Terms.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Description of Service</h2>
              <p>
                Preto.ai provides an LLM cost optimisation and observability platform, including:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li>An HTTP proxy that routes requests to LLM providers on your behalf</li>
                <li>Real-time cost tracking, usage analytics, and dashboards</li>
                <li>Alerts, recommendations, and team collaboration tools</li>
                <li>API key management and workspace administration</li>
              </ul>
              <p className="mt-3">
                We reserve the right to modify, suspend, or discontinue any part of the Service at
                any time with reasonable notice.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Accounts and Workspaces</h2>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">2.1 Registration</h3>
              <p>
                You must provide accurate, current, and complete information during registration. You
                are responsible for maintaining the confidentiality of your credentials and for all
                activity that occurs under your account.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">2.2 Workspace Ownership</h3>
              <p>
                The person who creates a workspace is the Owner. Owners can invite team members,
                manage billing, and delete the workspace. You are responsible for all actions taken
                by team members within your workspace.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">2.3 API Keys</h3>
              <p>
                Your Preto.ai API keys grant access to the proxy service. You must keep your API keys
                secure and not embed them in publicly accessible code or repositories. You are
                responsible for any use of the Service using your API keys.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Acceptable Use</h2>
              <p>You agree not to use the Service to:</p>
              <ul className="list-disc pl-6 mt-2 space-y-1">
                <li>Violate any applicable law or regulation</li>
                <li>Infringe the intellectual property rights of any third party</li>
                <li>Transmit malicious code, malware, or conduct denial-of-service attacks</li>
                <li>Circumvent rate limits, billing, or access controls</li>
                <li>Resell or sublicense the Service without prior written consent</li>
                <li>
                  Use the proxy to send requests that violate the terms of service of the
                  underlying LLM providers (e.g., OpenAI, Anthropic)
                </li>
                <li>Attempt to reverse-engineer or extract source code from the Service</li>
              </ul>
              <p className="mt-3">
                We reserve the right to suspend or terminate accounts that violate these policies
                without notice.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Plans, Billing, and Fees</h2>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">4.1 Plans</h3>
              <p>
                Preto.ai offers a Free tier and paid plans (Pro, Business). Feature access and usage
                limits vary by plan. Current pricing is published on our website.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">4.2 Payment</h3>
              <p>
                Paid plans are billed monthly or annually in advance. All fees are in US dollars and
                are non-refundable except as expressly stated herein. Payment is processed through
                Stripe. By providing payment information, you authorise us to charge you in
                accordance with your selected plan.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">4.3 Upgrades and Downgrades</h3>
              <p>
                You may upgrade your plan at any time; the upgrade takes effect immediately and you
                will be charged a prorated amount for the remainder of the billing period. Downgrades
                take effect at the start of the next billing period.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">4.4 Late Payment and Suspension</h3>
              <p>
                If a payment fails, we will retry for up to 7 days. If payment is not received, the
                account may be downgraded to the Free tier or suspended. We will provide email notice
                before suspension.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">4.5 Refunds</h3>
              <p>
                If you cancel a paid plan within 14 days of the initial purchase and have not made
                significant use of the Service, you may request a full refund by contacting{' '}
                <a href="mailto:support@preto.ai" className="text-indigo-600 hover:underline">
                  support@preto.ai
                </a>
                . Annual plan refunds are prorated for the unused months.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Your Data and LLM Requests</h2>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">5.1 Your Content</h3>
              <p>
                You retain all rights to the data, prompts, and content you transmit through the
                Service ("Customer Data"). You grant us a limited, non-exclusive licence to process
                Customer Data solely to provide and improve the Service.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">5.2 LLM Provider Compliance</h3>
              <p>
                The Service acts as a pass-through proxy. You remain solely responsible for ensuring
                that your use of underlying LLM providers (OpenAI, Anthropic, etc.) complies with
                their terms of service and usage policies. We are not responsible for the outputs or
                decisions made by third-party LLM providers.
              </p>

              <h3 className="text-base font-semibold text-gray-800 mb-2 mt-4">5.3 Data Processing</h3>
              <p>
                Our handling of your Customer Data is governed by our{' '}
                <Link to="/policy" className="text-indigo-600 hover:underline">
                  Privacy Policy
                </Link>
                . For enterprise customers requiring a Data Processing Agreement (DPA), please
                contact{' '}
                <a href="mailto:legal@preto.ai" className="text-indigo-600 hover:underline">
                  legal@preto.ai
                </a>
                .
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Intellectual Property</h2>
              <p>
                All intellectual property in the Service — including the software, user interface,
                documentation, and branding — is owned by Preto.ai or its licensors. Nothing in
                these Terms transfers any intellectual property rights to you. You may not copy,
                modify, or distribute the Service except as expressly permitted.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">7. Confidentiality</h2>
              <p>
                Each party agrees to keep confidential any non-public information disclosed by the
                other party that is designated as confidential or that reasonably should be understood
                to be confidential ("Confidential Information"). This obligation does not apply to
                information that is publicly known, independently developed, or required to be
                disclosed by law.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Uptime and Service Levels</h2>
              <p>
                We target 99.9% monthly uptime for the proxy and API services. Scheduled maintenance
                will be announced in advance where possible. We do not guarantee specific response
                times or uninterrupted operation. The Free tier does not include SLA commitments.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Disclaimers</h2>
              <p className="uppercase text-sm font-medium text-gray-600">
                THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND,
                EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY,
                FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE
                SERVICE WILL BE ERROR-FREE OR THAT DEFECTS WILL BE CORRECTED.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">10. Limitation of Liability</h2>
              <p className="uppercase text-sm font-medium text-gray-600">
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, PRETO.AI AND ITS OFFICERS, EMPLOYEES, AND
                LICENSORS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL,
                OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS, REVENUE, DATA, OR GOODWILL, ARISING OUT
                OF OR IN CONNECTION WITH THE SERVICE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH
                DAMAGES.
              </p>
              <p className="mt-3">
                Our total aggregate liability for any claim arising out of or relating to these Terms
                or the Service shall not exceed the greater of (a) the fees you paid to us in the 12
                months preceding the claim, or (b) USD $100.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">11. Indemnification</h2>
              <p>
                You agree to indemnify, defend, and hold harmless Preto.ai and its affiliates,
                officers, and employees from any claims, damages, or expenses (including reasonable
                legal fees) arising out of your use of the Service, your Customer Data, or your
                violation of these Terms.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">12. Termination</h2>
              <p>
                You may cancel your account at any time from the Settings page. Upon cancellation,
                your access to the Service will continue until the end of the current billing period
                (for paid plans). We may terminate or suspend your account immediately if you breach
                these Terms or if we are required to do so by law.
              </p>
              <p className="mt-3">
                Upon termination, your right to use the Service ceases. Sections 6, 9, 10, 11, and
                13 survive termination.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">13. Governing Law and Disputes</h2>
              <p>
                These Terms are governed by the laws of the State of Delaware, United States, without
                regard to conflict of law provisions. Any dispute arising out of these Terms shall be
                resolved through binding arbitration under the rules of the American Arbitration
                Association (AAA), except that either party may seek injunctive relief in a court of
                competent jurisdiction.
              </p>
              <p className="mt-3">
                You waive any right to bring disputes as a class action. If a dispute cannot be
                resolved through arbitration, you agree to submit to the exclusive jurisdiction of
                the courts located in Delaware.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">14. Changes to These Terms</h2>
              <p>
                We may update these Terms from time to time. We will notify you by email or in-app
                notice at least 14 days before material changes take effect. Your continued use of
                the Service after the effective date constitutes acceptance of the revised Terms. If
                you do not agree to the revised Terms, you must stop using the Service before the
                effective date.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">15. Contact</h2>
              <p>
                Questions about these Terms? Contact us:
              </p>
              <div className="mt-3 text-gray-700">
                <p><strong>Preto.ai</strong></p>
                <p>
                  Email:{' '}
                  <a href="mailto:legal@preto.ai" className="text-indigo-600 hover:underline">
                    legal@preto.ai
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
              <Link to="/policy" className="hover:text-gray-800 transition-colors">Privacy Policy</Link>
              <Link to="/service" className="text-indigo-600 font-medium">Terms of Service</Link>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
