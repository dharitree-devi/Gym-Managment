import React, { useMemo, useState } from 'react';
import {
  IndianRupee,
  Plus,
  Edit3,
  CreditCard,
  Receipt,
  Check,
  Wallet,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, DonutChart, HeroBanner, Input, KpiCard, Modal, Select, Table, Textarea } from '../components/ui';

export default function RevenuePlans() {
  const { plans, payments, members, savePlan, recordPayment, refundPayment } = useAuth();
  const toast = useToast();

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState({
    name: '',
    price: '',
    duration_days: '30',
    featuresText: '',
    popular: false,
  });

  const [payModalOpen, setPayModalOpen] = useState(false);
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [receiptPayment, setReceiptPayment] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [payForm, setPayForm] = useState({
    member_id: members[0] ? String(members[0].id) : '',
    plan_name: plans[0]?.name || '',
    amount: plans[0] ? String(plans[0].price) : '1499',
    payment_method: 'UPI',
    reference_no: '',
  });

  const openCreatePlan = () => {
    setEditingPlan(null);
    setPlanForm({ name: '', price: '', duration_days: '30', featuresText: '', popular: false });
    setPlanModalOpen(true);
  };

  const openEditPlan = (plan) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name,
      price: String(plan.price),
      duration_days: String(plan.duration_days),
      featuresText: (plan.features || []).join('\n'),
      popular: Boolean(plan.popular),
    });
    setPlanModalOpen(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    if (!planForm.name.trim() || !planForm.price) return;
    const features = planForm.featuresText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await savePlan({
        id: editingPlan?.id,
        name: planForm.name.trim(),
        price: Number(planForm.price),
        duration_days: Number(planForm.duration_days) || 30,
        popular: planForm.popular,
        features: features.length ? features : ['Full Gym Access', 'QR Attendance'],
      });
      toast.success(
        editingPlan ? `Updated plan "${planForm.name}".` : `Created plan "${planForm.name}".`
      );
      setPlanModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Could not save membership plan.');
    }
  };

  const handlePlanChangeForPayment = (planName) => {
    const matched = plans.find((p) => p.name === planName);
    setPayForm((prev) => ({
      ...prev,
      plan_name: planName,
      amount: matched ? String(matched.price) : prev.amount,
    }));
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const member = members.find((m) => String(m.id) === String(payForm.member_id));
    if (!member || !payForm.amount) return;

    setSubmitting(true);
    try {
      const numericAmount = Number(payForm.amount).toFixed(2);
      const created = await recordPayment({
        member_id: member.id,
        member_name: member.full_name,
        plan_name: payForm.plan_name,
        amount: numericAmount,
        payment_method: payForm.payment_method,
        reference_no:
          payForm.reference_no.trim() ||
          `${payForm.payment_method}-${Math.floor(100000 + Math.random() * 900000)}`,
      });
      toast.success(`Recorded ${created.payment_method} payment ₹${numericAmount} (#${created.id}).`);
      setPayModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Failed to record payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefund = async (payment) => {
    try {
      await refundPayment(payment.id, 'Refunded by Gym Admin');
      toast.info(`Payment #${payment.id} marked REFUNDED.`);
      setReceiptPayment(null);
    } catch (err) {
      toast.error(err.message || 'Could not refund payment.');
    }
  };

  const filteredPayments = useMemo(() => {
    if (methodFilter === 'ALL') return payments;
    return payments.filter((p) => p.payment_method === methodFilter);
  }, [payments, methodFilter]);

  const paidPayments = payments.filter((p) => p.status === 'PAID' || p.status === 'SUCCESS');
  const totalCollected = paidPayments.reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const upiTotal = paidPayments
    .filter((p) => p.payment_method === 'UPI')
    .reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const cashTotal = paidPayments
    .filter((p) => p.payment_method === 'CASH')
    .reduce((acc, p) => acc + Number(p.amount || 0), 0);

  const paymentColumns = [
    {
      key: 'id',
      header: 'Payment ID',
      render: (p) => <span className="font-mono font-bold text-[#14263D]">#{p.id}</span>,
    },
    {
      key: 'member_name',
      header: 'Member',
      render: (p) => (
        <div>
          <p className="font-bold text-[#14263D]">{p.member_name || `Member #${p.member_id}`}</p>
          <p className="text-[11px] text-slate-500">{p.plan_name || p.notes || 'Membership'}</p>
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
          ₹{Number(p.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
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
        >
          {p.status}
        </Badge>
      ),
    },
    {
      key: 'paid_at',
      header: 'Timestamp',
      render: (p) => (
        <span className="text-slate-500">
          {p.paid_at
            ? new Date(p.paid_at).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : '—'}
        </span>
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
      <HeroBanner
        compact
        imageSrc="/images/fitness-studio.jpg"
        imageAlt="Membership Plans and Payments"
        badge={<Badge tone="info" dot>Billing &amp; Tiers</Badge>}
        title="Membership Plans & Payments"
        subtitle="Configure gym subscription tiers and record Cash, UPI, Card POS, Bank Transfer & Online payments."
        actions={
          <>
            <Button variant="secondary" icon={Plus} onClick={openCreatePlan}>
              New Plan
            </Button>
            <Button
              variant="primary"
              icon={CreditCard}
              onClick={() => {
                setPayForm({
                  member_id: members[0] ? String(members[0].id) : '',
                  plan_name: plans[0]?.name || '',
                  amount: plans[0] ? String(plans[0].price) : '1499',
                  payment_method: 'UPI',
                  reference_no: '',
                });
                setPayModalOpen(true);
              }}
            >
              Record Payment
            </Button>
          </>
        }
      />

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <KpiCard
          label="Total Collected"
          value={`₹${totalCollected.toLocaleString('en-IN')}`}
          trend="Immutable ledger"
          icon={IndianRupee}
          accent="success"
        />
        <KpiCard
          label="UPI Collections"
          value={`₹${upiTotal.toLocaleString('en-IN')}`}
          trend="Verified UPI"
          trendTone="neutral"
          icon={Wallet}
          accent="teal"
        />
        <KpiCard
          label="Cash Collections"
          value={`₹${cashTotal.toLocaleString('en-IN')}`}
          trend="Front desk receipts"
          trendTone="neutral"
          icon={CreditCard}
          accent="blue"
        />
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const subscriberCount = members.filter((m) => m.membership_plan === plan.name).length;
          return (
            <div
              key={plan.id}
              className={`bg-white rounded-card flex flex-col justify-between relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                plan.popular
                  ? 'border-2 border-[#0F766E] shadow-md'
                  : 'border border-[#E2E8F0] shadow-xs'
              }`}
            >
              <div
                className={`h-1.5 w-full ${
                  plan.popular
                    ? 'bg-gradient-to-r from-[#0F766E] to-[#2563EB]'
                    : 'bg-gradient-to-r from-[#14263D] to-[#2563EB]'
                }`}
              />
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-bold text-sm text-[#14263D]">{plan.name}</h3>
                    {plan.popular ? (
                      <Badge tone="teal">POPULAR</Badge>
                    ) : (
                      <Badge tone="neutral">{plan.duration_days}d</Badge>
                    )}
                  </div>
                  <p className="text-3xl font-extrabold text-[#2563EB] mb-1">
                    ₹{Number(plan.price).toLocaleString('en-IN')}
                    <span className="text-xs text-slate-400 font-normal ml-1">
                      / {plan.duration_days} days
                    </span>
                  </p>
                  <p className="text-[11px] font-semibold text-[#0F766E] mb-4">
                    {subscriberCount} active subscribers
                  </p>
                  <ul className="text-xs text-slate-600 space-y-2 mb-6">
                    {(plan.features || (plan.description ? plan.description.split(',') : [])).map((f, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#15803D] flex-shrink-0" />
                        <span>{f.trim()}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Button
                  variant={plan.popular ? 'teal' : 'navy'}
                  icon={Edit3}
                  className="w-full"
                  onClick={() => openEditPlan(plan)}
                >
                  Edit Plan
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Payment Channel Mix Donut */}
      <Card
        title="Payment Channel Breakdown"
        subtitle="Distribution of verified payments across UPI, Cash, and Online channels"
      >
        <DonutChart
          centerLabel="Collected"
          centerValue={`₹${totalCollected.toLocaleString('en-IN')}`}
          segments={[
            { label: 'UPI', value: upiTotal, displayValue: `₹${upiTotal.toLocaleString('en-IN')}`, color: '#0F766E' },
            { label: 'Cash', value: cashTotal, displayValue: `₹${cashTotal.toLocaleString('en-IN')}`, color: '#2563EB' },
            {
              label: 'Card / Online',
              value: Math.max(0, totalCollected - upiTotal - cashTotal),
              displayValue: `₹${Math.max(0, totalCollected - upiTotal - cashTotal).toLocaleString('en-IN')}`,
              color: '#14263D',
            },
          ]}
        />
      </Card>

      {/* Immutable Payment History */}
      <Card
        title="Payment Transactions"
        subtitle="Aligned with POST /api/v1/payments/manual and GET /api/v1/payments/"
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
                { value: 'ONLINE', label: 'ONLINE' },
              ]}
            />
          </div>
        }
      >
        <Table
          columns={paymentColumns}
          data={filteredPayments}
          emptyTitle="No payments recorded"
          emptyDescription="Record a manual Cash/UPI payment to view transaction history."
          emptyActionLabel="Record Payment"
          onEmptyAction={() => setPayModalOpen(true)}
        />
      </Card>

      {/* Create/Edit Plan Modal */}
      <Modal
        isOpen={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={editingPlan ? `Edit ${editingPlan.name}` : 'Create Membership Plan'}
        icon={Edit3}
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <Input
            label="Plan Name"
            required
            value={planForm.name}
            onChange={(e) => setPlanForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g. Quarterly Transformation"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Price (INR)"
              type="number"
              required
              min="0"
              step="0.01"
              value={planForm.price}
              onChange={(e) => setPlanForm((p) => ({ ...p, price: e.target.value }))}
            />
            <Input
              label="Duration (Days)"
              type="number"
              required
              min="1"
              value={planForm.duration_days}
              onChange={(e) => setPlanForm((p) => ({ ...p, duration_days: e.target.value }))}
            />
          </div>
          <Textarea
            label="Features (One per line)"
            value={planForm.featuresText}
            onChange={(e) => setPlanForm((p) => ({ ...p, featuresText: e.target.value }))}
            placeholder={'Gym Floor Access\nDiet Plan Guidance\nQR Check-in'}
          />
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={planForm.popular}
              onChange={(e) => setPlanForm((p) => ({ ...p, popular: e.target.checked }))}
              className="rounded border-[#E2E8F0] text-[#0F766E]"
            />
            <span>Highlight as Popular Tier</span>
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="secondary" onClick={() => setPlanModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Plan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Record Manual Payment Modal */}
      <Modal
        isOpen={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        title="Record Manual Payment"
        subtitle="POST /api/v1/payments/manual with idempotency_key"
        icon={CreditCard}
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <Select
            label="Member"
            value={payForm.member_id}
            onChange={(e) => setPayForm((p) => ({ ...p, member_id: e.target.value }))}
            options={members.map((m) => ({
              value: String(m.id),
              label: `${m.full_name} (${m.member_code})`,
            }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Plan Reference"
              value={payForm.plan_name}
              onChange={(e) => handlePlanChangeForPayment(e.target.value)}
              options={plans.map((p) => ({ value: p.name, label: p.name }))}
            />
            <Input
              label="Amount (INR)"
              type="number"
              step="0.01"
              required
              value={payForm.amount}
              onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Payment Method"
              value={payForm.payment_method}
              onChange={(e) => setPayForm((p) => ({ ...p, payment_method: e.target.value }))}
              options={[
                { value: 'UPI', label: 'UPI' },
                { value: 'CASH', label: 'CASH' },
                { value: 'CARD_POS', label: 'CARD_POS' },
                { value: 'BANK_TRANSFER', label: 'BANK_TRANSFER' },
              ]}
            />
            <Input
              label="Reference No."
              value={payForm.reference_no}
              onChange={(e) => setPayForm((p) => ({ ...p, reference_no: e.target.value }))}
              placeholder="Auto-generated if blank"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="secondary" onClick={() => setPayModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="teal" loading={submitting}>
              Confirm &amp; Record
            </Button>
          </div>
        </form>
      </Modal>

      {/* Receipt Preview Modal */}
      <Modal
        isOpen={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        title={`Payment Receipt · #${receiptPayment?.id || ''}`}
        icon={Receipt}
        size="sm"
      >
        {receiptPayment && (
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Member</span>
                <span className="font-bold text-[#14263D]">
                  {receiptPayment.member_name || `Member #${receiptPayment.member_id}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Method</span>
                <Badge tone="teal">{receiptPayment.payment_method}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <Badge tone={receiptPayment.status === 'REFUNDED' ? 'danger' : 'success'}>
                  {receiptPayment.status}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Reference</span>
                <span className="font-mono text-[11px]">{receiptPayment.reference_no || '—'}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E2E8F0]">
                <span className="font-bold text-[#14263D]">Amount</span>
                <span className="text-base font-extrabold text-[#15803D]">
                  ₹{Number(receiptPayment.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              {(receiptPayment.status === 'PAID' || receiptPayment.status === 'SUCCESS') && (
                <Button
                  variant="dangerOutline"
                  icon={RotateCcw}
                  className="flex-1"
                  onClick={() => handleRefund(receiptPayment)}
                >
                  Refund
                </Button>
              )}
              <Button variant="primary" className="flex-1" onClick={() => setReceiptPayment(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
