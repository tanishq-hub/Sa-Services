import { type FormEvent, useEffect, useState } from 'react';
import { Lock, LogOut, Plus, Trash2 } from 'lucide-react';
import { FUTURE_INTEGRATIONS } from '../data/consultancy';
import { formatINR } from '../utils/finance';

const STAGES = [
  'Enquiry Received',
  'Consultant Assigned',
  'Documents Pending',
  'Under Review',
  'Submitted to Lender',
  'Lender Decision Received',
  'Completed',
];

interface AdminUser {
  email: string;
  name: string;
  role: string;
}

export function AdminDashboardPage() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<'applications' | 'enquiries' | 'lenders' | 'integrations'>(
    'applications',
  );
  const [analytics, setAnalytics] = useState<{
    totalApplications: number;
    totalEnquiries: number;
    totalCallbacks: number;
    totalLenders: number;
  } | null>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [lenders, setLenders] = useState<any[]>([]);

  const [newLender, setNewLender] = useState({
    bankName: '',
    bankCode: '',
    category: 'Home Loans',
    interestRate: 8.75,
    processingFee: '0.50%',
    minAmount: 500000,
    maxAmount: 50000000,
    minTenure: 1,
    maxTenure: 30,
    prepaymentConditions: 'Nil on floating rate',
    generalEligibility: 'Salaried & self-employed applicants',
  });

  useEffect(() => {
    document.title = 'Admin Dashboard | SA Services';
    fetch('/api/admin/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setUser(data.user);
      })
      .catch(() => {})
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    loadAdminData();
  }, [user]);

  async function loadAdminData() {
    const [aRes, appRes, enqRes, lenRes] = await Promise.all([
      fetch('/api/admin/analytics'),
      fetch('/api/admin/applications'),
      fetch('/api/admin/enquiries'),
      fetch('/api/admin/lenders'),
    ]);
    if (aRes.ok) setAnalytics(await aRes.json());
    if (appRes.ok) setApplications((await appRes.json()).applications || []);
    if (enqRes.ok) setEnquiries((await enqRes.json()).enquiries || []);
    if (lenRes.ok) setLenders((await lenRes.json()).lenders || []);
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Login failed.');
        return;
      }
      setUser(data.user);
    } catch {
      setAuthError('Cannot reach backend server / MongoDB.');
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    setUser(null);
  }

  async function updateApplication(id: string, status: string, assignedConsultant: string) {
    const res = await fetch(`/api/admin/applications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, assignedConsultant }),
    });
    if (res.ok) loadAdminData();
  }

  async function updateEnquiryStatus(id: string, status: string) {
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) loadAdminData();
  }

  async function addLender(e: FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/lenders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newLender),
    });
    if (res.ok) {
      setNewLender({ ...newLender, bankName: '', bankCode: '' });
      loadAdminData();
    }
  }

  async function deleteLender(id: string) {
    await fetch(`/api/admin/lenders/${id}`, { method: 'DELETE' });
    loadAdminData();
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-off-white flex items-center justify-center font-body text-text-secondary">
        Checking session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-off-white flex items-center justify-center px-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md bg-pure-white border border-border-subtle rounded-2xl p-8 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-charcoal text-mint-primary flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-headline text-title-lg text-charcoal">SA Services Staff Portal</h1>
              <p className="font-body text-body-sm text-text-secondary">
                Protected administrative console
              </p>
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-md text-charcoal font-medium">Staff Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-md text-charcoal font-medium">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
            />
          </label>

          {authError && <p className="font-body text-body-sm text-red-700">{authError}</p>}

          <button
            type="submit"
            className="w-full rounded-full bg-charcoal text-pure-white py-3 font-body text-label-lg cursor-pointer"
          >
            Sign In
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-off-white text-charcoal">
      <header className="bg-charcoal text-pure-white px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-headline text-title-lg">SA Services Admin</span>
            <span className="ml-3 font-body text-body-sm text-mint-primary">{user.email}</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-pure-white/25 px-4 py-1.5 font-body text-label-md cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {analytics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Applications" value={analytics.totalApplications} />
            <StatCard label="Enquiries" value={analytics.totalEnquiries} />
            <StatCard label="Callback Requests" value={analytics.totalCallbacks} />
            <StatCard label="Active Lender Offers" value={analytics.totalLenders} />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'applications', label: 'Applications' },
            { id: 'enquiries', label: 'Enquiries & Callbacks' },
            { id: 'lenders', label: 'Lender Offers' },
            { id: 'integrations', label: 'Future Integrations' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-4 py-2 rounded-full font-body text-label-md cursor-pointer ${
                tab === item.id
                  ? 'bg-charcoal text-pure-white'
                  : 'bg-pure-white border border-border-subtle text-charcoal'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'applications' && (
          <div className="bg-pure-white border border-border-subtle rounded-2xl divide-y divide-border-subtle">
            {applications.length === 0 ? (
              <p className="p-6 font-body text-body-sm text-text-secondary">
                No applications recorded yet.
              </p>
            ) : (
              applications.map((app) => (
                <div
                  key={app._id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-headline text-title-md">
                      {app.referenceNumber} · {app.contact?.fullName}
                    </p>
                    <p className="font-body text-body-sm text-text-secondary">
                      {app.service} · {formatINR(app.requirements?.amount || 0)} ·{' '}
                      {app.contact?.mobile}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 items-center">
                    <select
                      defaultValue={app.status}
                      onChange={(e) =>
                        updateApplication(app._id, e.target.value, app.assignedConsultant)
                      }
                      className="rounded-lg border border-border-subtle bg-off-white px-3 py-1.5 font-body text-body-sm"
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'enquiries' && (
          <div className="bg-pure-white border border-border-subtle rounded-2xl divide-y divide-border-subtle">
            {enquiries.length === 0 ? (
              <p className="p-6 font-body text-body-sm text-text-secondary">
                No enquiries recorded yet.
              </p>
            ) : (
              enquiries.map((enq) => (
                <div
                  key={enq._id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-headline text-title-md">
                      {enq.referenceId} · {enq.fullName}
                    </p>
                    <p className="font-body text-body-sm text-text-secondary">
                      {enq.service} · {enq.mobile} · {enq.email}
                    </p>
                  </div>
                  <select
                    defaultValue={enq.status}
                    onChange={(e) => updateEnquiryStatus(enq._id, e.target.value)}
                    className="rounded-lg border border-border-subtle bg-off-white px-3 py-1.5 font-body text-body-sm"
                  >
                    <option value="New">New</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'lenders' && (
          <div className="space-y-6">
            <form
              onSubmit={addLender}
              className="bg-pure-white border border-border-subtle rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
            >
              <label className="flex flex-col gap-1">
                <span className="font-body text-label-sm">Bank Name</span>
                <input
                  required
                  value={newLender.bankName}
                  onChange={(e) => setNewLender({ ...newLender, bankName: e.target.value })}
                  className="rounded-lg border border-border-subtle bg-off-white px-3 py-2 text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-body text-label-sm">Bank Code</span>
                <input
                  required
                  value={newLender.bankCode}
                  onChange={(e) => setNewLender({ ...newLender, bankCode: e.target.value })}
                  className="rounded-lg border border-border-subtle bg-off-white px-3 py-2 text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-body text-label-sm">Interest Rate (%)</span>
                <input
                  type="number"
                  step="0.05"
                  required
                  value={newLender.interestRate}
                  onChange={(e) =>
                    setNewLender({ ...newLender, interestRate: Number(e.target.value) || 0 })
                  }
                  className="rounded-lg border border-border-subtle bg-off-white px-3 py-2 text-body-sm"
                />
              </label>
              <button
                type="submit"
                className="h-[38px] rounded-full bg-charcoal text-pure-white px-4 font-body text-label-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-mint-primary" />
                <span>Add Verified Offer</span>
              </button>
            </form>

            <div className="bg-pure-white border border-border-subtle rounded-2xl divide-y divide-border-subtle">
              {lenders.map((lender) => (
                <div key={lender._id} className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-headline text-title-md">
                      {lender.bankName} — {lender.category}
                    </p>
                    <p className="font-body text-body-sm text-text-secondary">
                      {lender.interestRate}% p.a. · Fee: {lender.processingFee}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteLender(lender._id)}
                    aria-label="Delete lender offer"
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'integrations' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FUTURE_INTEGRATIONS.map((item) => (
              <div
                key={item.id}
                className="bg-pure-white border border-border-subtle rounded-2xl p-6 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-headline text-title-md">{item.title}</h3>
                  <span className="rounded-full bg-off-white border border-border-subtle px-3 py-0.5 font-body text-label-sm text-text-secondary uppercase">
                    {item.status}
                  </span>
                </div>
                <p className="font-body text-body-sm text-text-secondary">{item.description}</p>
                <p className="font-body text-label-sm text-mint-deep">{item.complianceNote}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-pure-white border border-border-subtle rounded-2xl p-5">
      <span className="block font-body text-label-sm text-text-secondary">{label}</span>
      <span className="font-body font-semibold text-headline-md text-charcoal tabular-nums">{value}</span>
    </div>
  );
}
