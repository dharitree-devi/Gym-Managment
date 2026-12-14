import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard,
  CalendarClock,
  IndianRupee,
  Receipt,
  Check,
  ArrowLeft,
  Info,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { membershipPlansApi, membershipsApi, paymentsApi } from '../../api/endpoints';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  KpiCard,
  LoadingState,
  Modal,
  Select,
  Table,
} from '../../components/ui';

function formatDisplayDate(dateInput) {
  if (!dateInput) return '—';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function computeDaysRemaining(endDateInput) {
  if (!endDateInput) return null;
  const parsed = new Date(endDateInput);
  if (Number.isNaN(parsed.getTime())) return null;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const expiryStart = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  return Math.round((expiryStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
}

const DEFAULT_PLAN_CURRENCY = 'INR';

function formatCurrency(amount, currency = DEFAULT_PLAN_CURRENCY) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '—';
  const code = String(currency || DEFAULT_PLAN_CURRENCY).trim().toUpperCase();
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${code} ${num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

export default function CustomerMembership() {
  const {
    currentUser,
    activeGym,
    apiMode,
    isInitializing,
    members = [],
    plans = [],
    payments = [],
  } = useAuth();
  const navigate = useNavigate();

  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [liveMemberships, setLiveMemberships] = useState([]);
  const [livePlans, setLivePlans] = useState([]);
  const [livePayments, setLivePayments] = useState([]);

  const [methodFilter, setMethodFilter] = useState('ALL');
  const [receiptPayment, setReceiptPayment] = useState(null);

  const loadLiveData = useCallback(async () => {
    if (apiMode !== 'live' || !currentUser) return;
    setLiveLoading(true);
    setLiveError('');
    try {
      const [mRes, pRes, payRes] = await Promise.all([
        membershipsApi.list(),
        membershipPlansApi.list(true),
        paymentsApi.list(),
      ]);
      setLiveMemberships(Array.isArray(mRes.data) ? mRes.data : []);
      setLivePlans(Array.isArray(pRes.data) ? pRes.data : []);
      setLivePayments(Array.isArray(payRes.data) ? payRes.data : []);
    } catch (err) {
      setLiveError(err.message || 'Unable to load membership and payment records.');
    } finally {
      setLiveLoading(false);
    }
  }, [apiMode, currentUser]);

  useEffect(() => {
    if (apiMode === 'live' && currentUser) {
      loadLiveData();
    }
  }, [apiMode, currentUser, loadLiveData]);

  const demoMemberProfile = useMemo(() => {
    if (apiMode !== 'demo' || !currentUser) return null;
    return (
      members.find(
        (m) =>
          m.user_id === currentUser.id ||
          (m.email &&
            currentUser.email &&
            m.email.toLowerCase() === currentUser.email.toLowerCase())
      ) || null
    );
  }, [apiMode, members, currentUser]);

  const effectivePlans = apiMode === 'live' ? livePlans : plans;

  // Resolve current membership details accurately from live APIs or demoStore
  const currentMembership = useMemo(() => {
    if (apiMode === 'live') {
      const preferred =
        liveMemberships.find((m) => m.status === 'ACTIVE') || liveMemberships[0] || null;
      if (!preferred) return null;
      const matchedPlan = livePlans.find((p) => p.id === preferred.plan_id) || null;
      return {
        planName: matchedPlan?.name || `Plan #${preferred.plan_id}`,
        status: preferred.status,
        isActive: preferred.status === 'ACTIVE',
        startDate: preferred.start_at,
        endDate: preferred.end_at,
        price: preferred.price_snapshot ?? matchedPlan?.price ?? null,
        currency: DEFAULT_PLAN_CURRENCY,
        durationDays: matchedPlan?.duration_days ?? null,
        features: matchedPlan?.description
          ? matchedPlan.description.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      };
    }

    if (!demoMemberProfile) return null;
    const matchedPlan = plans.find((p) => p.name === demoMemberProfile.membership_plan) || null;
    return {
      planName: demoMemberProfile.membership_plan,
      status: demoMemberProfile.is_active ? 'ACTIVE' : 'INACTIVE',
      isActive: Boolean(demoMemberProfile.is_active),
      startDate: demoMemberProfile.membership_start,
      endDate: demoMemberProfile.membership_end,
      price: matchedPlan?.price ?? null,
      currency: matchedPlan?.currency || DEFAULT_PLAN_CURRENCY,
      durationDays: matchedPlan?.duration_days ?? null,
      features: matchedPlan?.features || [],
    };
  }, [apiMode, liveMemberships, livePlans, demoMemberProfile, plans]);

  // Filter payment history strictly to the logged-in customer
  const memberPayments = useMemo(() => {
    const source =
      apiMode === 'live'
        ? livePayments
        : demoMemberProfile
        ? payments.filter((p) => p.member_id === demoMemberProfile.id)
        : [];
    return [...source].sort((a, b) => {
      const tA = new Date(a.paid_at || a.created_at || 0).getTime();
      const tB = new Date(b.paid_at || b.created_at || 0).getTime();
      return tB - tA;
    });
  }, [apiMode, livePayments, payments, demoMemberProfile]);

  const filteredPayments = useMemo(() => {
    if (methodFilter === 'ALL') return memberPayments;
    return memberPayments.filter((p) => p.payment_method === methodFilter);
  }, [memberPayments, methodFilter]);

  const paidSummaryDisplay = useMemo(() => {
    const totalsByCurrency = new Map();
    memberPayments
      .filter((p) => p.status === 'PAID' || p.status === 'SUCCESS')
      .forEach((p) => {
        const amt = Number(p.amount || 0);
        if (!Number.isFinite(amt)) return;
        const cur = String(p.currency || DEFAULT_PLAN_CURRENCY).trim().toUpperCase();
        totalsByCurrency.set(cur, (totalsByCurrency.get(cur) || 0) + amt);
      });
    if (totalsByCurrency.size === 0) {
      return formatCurrency(0, DEFAULT_PLAN_CURRENCY);
    }
    return Array.from(totalsByCurrency.entries())
      .map(([cur, amt]) => formatCurrency(amt, cur))
      .join(' + ');
  }, [memberPayments]);

  if (isInitializing || (apiMode === 'live' && liveLoading)) {
    return <LoadingState message="Loading membership and payment details..." />;
  }

  if (!currentUser) {
    return (
      <ErrorState
        title="Customer Session Unavailable"
        message="Please sign in again to view your membership and payment history."
      />
    );
  }

  if (apiMode === 'live' && liveError) {
    return (
      <ErrorState
        title="Could Not Load Membership Data"
        message={liveError}
        onRetry={loadLiveData}
      />
    );
  }

  const daysRemaining = computeDaysRemaining(currentMembership?.endDate);
  const effectiveActive =
    Boolean(currentMembership?.isActive) && (daysRemaining === null || daysRemaining >= 0);

  const daysRemainingLabel =
    daysRemaining === null
      ? '—'
      : daysRemaining < 0
      ? 'Expired'
      : `${daysRemaining} days`;

  const daysRemainingTrend =
    daysRemaining === null
      ? 'No expiry date'
      : daysRemaining < 0
      ? `Expired ${Math.abs(daysRemaining)}d ago`
      : daysRemaining <= 7
      ? 'Renewal due soon'
      : `Expires ${formatDisplayDate(currentMembership?.endDate)}`;

  const paymentColumns = [
    {
      key: 'id',
      header: 'Payment ID',
      render: (p) => <span className="font-mono font-bold text-[#14263D]">#{p.id}</span>,
    },
    {
      key: 'paid_at',
      header: 'Payment Date',
      render: (p) => (
        <span className="text-slate-700 font-medium">
          {formatDisplayDate(p.paid_at || p.created_at)}
        </span>
      ),
    },
    {
      key: 'plan_name',
      header: 'Plan / Reference',
      render: (p) => (
        <div>
          <p className="font-semibold text-[#14263D]">{p.plan_name || p.notes || 'Membership'}</p>
          {p.reference_no && (
            <p className="text-[11px] text-slate-500 font-mono">{p.reference_no}</p>
          )}
        </div>
      ),
    },
    {
      key: 'payment_method',
      header: 'Method',
      render: (p) => (
        <Badge
          tone={
            p.payment_method === 'UPI'
              ? 'teal'
              : p.payment_method === 'CASH'
              ? 'neutral'
              : 'info'
          }
        >
          {p.payment_method}
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (p) => (
        <span className="font-bold text-[#14263D]">
          {formatCurrency(p.amount, p.currency || 'INR')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => (
        <Badge
          tone={
            p.status === 'PAID' || p.status === 'SUCCESS'
              ? 'success'
              : p.status === 'REFUNDED'
              ? 'danger'
              : 'warning'
          }
          dot
        >
          {p.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Receipt',
      align: 'right',
      render: (p) => (
        <Button size="sm" variant="secondary" icon={Receipt} onClick={() => setReceiptPayment(p)}>
          Receipt
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-[#14263D]">Membership &amp; Payments</h1>
            <Badge tone="teal" dot>
              {activeGym?.name || 'Gym Member'}
            </Badge>
            {apiMode === 'demo' && <Badge tone="warning">Demo Data</Badge>}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Review your active subscription, expiry timeline, available gym plans, and payment receipts
          </p>
        </div>

        <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/customer')}>
          Back to Overview
        </Button>
      </div>

      {/* Demonstration Mode Notice */}
      {apiMode === 'demo' && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
          <Info className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
          <span>
            <strong className="text-[#14263D]">Demonstration Mode:</strong> Displaying your existing
            local demo membership, gym plan catalog, and recorded payment history.
          </span>
        </div>
      )}

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Current Plan"
          value={currentMembership ? (effectiveActive ? 'Active' : currentMembership.status) : 'None'}
          trend={currentMembership?.planName || 'No active plan'}
          trendTone={effectiveActive ? 'success' : 'warning'}
          icon={CreditCard}
          accent="blue"
        />
        <KpiCard
          label="Days Remaining"
          value={daysRemainingLabel}
          trend={daysRemainingTrend}
          trendTone={
            daysRemaining === null
              ? 'neutral'
              : daysRemaining < 0
              ? 'danger'
              : daysRemaining <= 7
              ? 'warning'
              : 'success'
          }
          icon={CalendarClock}
          accent="teal"
        />
        <KpiCard
          label="Membership Price"
          value={
            currentMembership?.price != null
              ? formatCurrency(currentMembership.price, currentMembership.currency || DEFAULT_PLAN_CURRENCY)
              : '—'
          }
          trend={
            currentMembership?.durationDays
              ? `${currentMembership.durationDays} days cycle`
              : 'Plan pricing'
          }
          trendTone="neutral"
          icon={IndianRupee}
          accent="navy"
        />
        <KpiCard
          label="Total Paid"
          value={paidSummaryDisplay}
          trend={`${memberPayments.length} ${memberPayments.length === 1 ? 'receipt' : 'receipts'}`}
          trendTone="success"
          icon={Receipt}
          accent="success"
        />
      </div>

      {/* Current Membership + Renewal Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          className="lg:col-span-2"
          title="Current Membership Details"
          subtitle={
            apiMode === 'demo' && demoMemberProfile?.member_code
              ? `Member Code: ${demoMemberProfile.member_code} · ${activeGym?.name || 'Gym'}`
              : activeGym?.name || 'Gym Subscription'
          }
          action={
            currentMembership && (
              <Badge tone={effectiveActive ? 'success' : 'danger'} dot>
                {effectiveActive ? 'ACTIVE' : currentMembership.status}
              </Badge>
            )
          }
        >
          {currentMembership ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  Subscription Period
                </p>
                <p className="text-base font-bold text-[#14263D]">{currentMembership.planName}</p>
                <div className="text-xs text-slate-600 space-y-1">
                  <p>
                    Start Date:{' '}
                    <strong className="text-[#14263D]">
                      {formatDisplayDate(currentMembership.startDate)}
                    </strong>
                  </p>
                  <p>
                    Expiry Date:{' '}
                    <strong className="text-[#14263D]">
                      {formatDisplayDate(currentMembership.endDate)}
                    </strong>
                  </p>
                  <p>
                    Price:{' '}
                    <strong className="text-[#2563EB]">
                      {currentMembership.price != null
                        ? formatCurrency(
                            currentMembership.price,
                            currentMembership.currency || DEFAULT_PLAN_CURRENCY
                          )
                        : '—'}
                    </strong>
                    {currentMembership.durationDays ? ` / ${currentMembership.durationDays} days` : ''}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  Included Plan Benefits
                </p>
                {currentMembership.features.length > 0 ? (
                  <ul className="text-xs text-slate-600 space-y-1.5">
                    {currentMembership.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#15803D] flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">
                    Standard gym access included with your active subscription.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={CreditCard}
              title="No active membership found"
              description="Contact your gym administrator to activate a membership plan for your account."
            />
          )}
        </Card>

        <Card
          title="Renewal Information"
          subtitle="How renewals work for your account"
          action={<RefreshCw className="w-4 h-4 text-[#0F766E]" />}
        >
          <div className="space-y-3">
            <div className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                Current Renewal Status
              </p>
              <p className="text-xs font-bold text-[#14263D]">
                {currentMembership?.endDate
                  ? daysRemaining !== null && daysRemaining < 0
                    ? 'Membership Expired — Renewal Required'
                    : `Valid through ${formatDisplayDate(currentMembership.endDate)}`
                  : 'No expiry schedule available'}
              </p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Direct plan renewals (`POST /memberships/{'{id}'}/renew`) are processed by your Gym
                Admin at the front desk, or via online checkout when live payment gateway integration
                is enabled.
              </p>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 p-2.5 rounded-interactive bg-teal-50/60 border border-teal-200/70">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] flex-shrink-0 mt-0.5" />
              <span>
                Your existing membership history and payment receipts remain preserved across renewals.
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Available Gym Plans */}
      <Card
        title="Gym Membership Plans"
        subtitle={`Plans offered by ${activeGym?.name || 'your gym'}`}
      >
        {effectivePlans.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {effectivePlans.map((plan) => {
              const isCurrent = currentMembership?.planName === plan.name;
              const features =
                plan.features ||
                (plan.description
                  ? plan.description.split(',').map((s) => s.trim()).filter(Boolean)
                  : []);
              return (
                <div
                  key={plan.id}
                  className={`p-5 rounded-card bg-[#F8FAFC] flex flex-col justify-between border transition ${
                    isCurrent
                      ? 'border-2 border-[#0F766E] bg-white shadow-xs'
                      : 'border-[#E2E8F0]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h3 className="font-bold text-sm text-[#14263D]">{plan.name}</h3>
                      {isCurrent ? (
                        <Badge tone="teal" dot>
                          Current Plan
                        </Badge>
                      ) : (
                        <Badge tone="neutral">{plan.duration_days} days</Badge>
                      )}
                    </div>
                    <p className="text-2xl font-extrabold text-[#2563EB] mb-3">
                      {formatCurrency(plan.price, plan.currency || DEFAULT_PLAN_CURRENCY)}
                      <span className="text-xs text-slate-400 font-normal ml-1">
                        / {plan.duration_days}d
                      </span>
                    </p>
                    {features.length > 0 && (
                      <ul className="text-xs text-slate-600 space-y-1.5">
                        {features.map((f, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-[#15803D] flex-shrink-0" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={CreditCard}
            title="No membership plans listed"
            description="Active plans published by your gym will appear here."
          />
        )}
      </Card>

      {/* Personal Payment History */}
      <Card
        title="Payment History"
        subtitle={`Showing ${filteredPayments.length} of ${memberPayments.length} personal payment records`}
        noPadding
        action={
          <div className="w-44">
            <Select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Methods' },
                { value: 'UPI', label: 'UPI' },
                { value: 'CASH', label: 'CASH' },
                { value: 'CARD_POS', label: 'CARD_POS' },
                { value: 'BANK_TRANSFER', label: 'BANK_TRANSFER' },
                { value: 'ONLINE_SANDBOX', label: 'ONLINE_SANDBOX' },
                { value: 'ONLINE', label: 'ONLINE' },
              ]}
            />
          </div>
        }
      >
        <Table
          columns={paymentColumns}
          data={filteredPayments}
          emptyTitle={memberPayments.length === 0 ? 'No payments recorded yet' : 'No matching payments'}
          emptyDescription={
            memberPayments.length === 0
              ? 'Receipts for your gym membership payments will appear here once recorded.'
              : 'Reset the payment method filter to view all your recorded payments.'
          }
          emptyActionLabel={memberPayments.length > 0 ? 'Show All Methods' : undefined}
          onEmptyAction={memberPayments.length > 0 ? () => setMethodFilter('ALL') : undefined}
        />
      </Card>

      {/* Payment Receipt Modal */}
      <Modal
        isOpen={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        title={receiptPayment ? `Payment Receipt #${receiptPayment.id}` : 'Payment Receipt'}
        subtitle={
          receiptPayment
            ? `${activeGym?.name || 'Jovix Gym'} · ${apiMode === 'demo' ? 'Demo Record' : 'Verified Ledger'}`
            : ''
        }
        icon={Receipt}
        footer={
          <Button variant="secondary" onClick={() => setReceiptPayment(null)}>
            Close
          </Button>
        }
      >
        {receiptPayment && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status</span>
                <Badge
                  tone={
                    receiptPayment.status === 'PAID' || receiptPayment.status === 'SUCCESS'
                      ? 'success'
                      : receiptPayment.status === 'REFUNDED'
                      ? 'danger'
                      : 'warning'
                  }
                  dot
                >
                  {receiptPayment.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Amount</span>
                <span className="text-sm font-extrabold text-[#14263D]">
                  {formatCurrency(receiptPayment.amount, receiptPayment.currency || 'INR')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Plan / Notes</span>
                <span className="font-semibold text-[#14263D]">
                  {receiptPayment.plan_name || receiptPayment.notes || 'Membership'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Payment Method</span>
                <span className="font-semibold text-slate-700">{receiptPayment.payment_method}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Source</span>
                <span className="font-medium text-slate-600">
                  {receiptPayment.payment_source || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Reference No.</span>
                <span className="font-mono text-slate-700">
                  {receiptPayment.reference_no || receiptPayment.gateway_order_id || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Payment Date</span>
                <span className="text-slate-700">
                  {formatDisplayDate(receiptPayment.paid_at || receiptPayment.created_at)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
