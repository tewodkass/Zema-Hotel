import React, { useState } from "react";
import { CreditCard, Printer, Receipt, Shield, UserPlus } from "lucide-react";
import { StatusBadge } from "../ZemaBrand";
import { apiFetch, formatMoney } from "../../lib/api";
import type { Branch, Invoice, User } from "../../lib/types";

export function BillingSection({
  invoices,
  selectedBranchId,
  onRefresh,
  onNotify,
}: {
  invoices: Invoice[];
  selectedBranchId: string;
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [payForm, setPayForm] = useState({
    amount: "",
    method: "MOBILE_MONEY",
    reference_number: "",
  });

  const visible = invoices.filter(
    (inv) => !selectedBranchId || String(inv.branch) === selectedBranchId
  );

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;
    try {
      await apiFetch("/billing/payments/", {
        method: "POST",
        body: JSON.stringify({
          invoice: payingInvoice.id,
          amount: Number(payForm.amount),
          method: payForm.method,
          reference_number: payForm.reference_number,
        }),
      });
      setPayingInvoice(null);
      onNotify("Payment recorded and invoice updated.");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Payment failed.", true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-lg font-bold text-[#06234b]">
          <Receipt className="h-5 w-5 text-[#d99b16]" />
          Invoices & Payments
        </h3>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#06234b] hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" />
          Print Statement
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Guest / Booking</th>
              <th className="px-4 py-3">Room + Dining + Tax</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Balance Due</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.map((inv) => (
              <tr key={inv.id}>
                <td className="px-4 py-3 font-mono font-bold text-[#06234b]">
                  {inv.invoice_number}
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold">{inv.guest_name}</div>
                  <div className="text-xs text-slate-500">
                    {inv.booking_code} • {inv.branch_name}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  Room {formatMoney(inv.room_charges)} + Food {formatMoney(inv.restaurant_charges)}{" "}
                  + Tax {formatMoney(inv.tax_amount)}
                </td>
                <td className="px-4 py-3 font-bold text-slate-900">
                  {formatMoney(inv.total_amount)}
                </td>
                <td className="px-4 py-3 font-bold text-rose-700">
                  {formatMoney(inv.balance_due)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge value={inv.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  {Number(inv.balance_due) > 0 && (
                    <button
                      onClick={() => {
                        setPayingInvoice(inv);
                        setPayForm({
                          amount: String(inv.balance_due),
                          method: "MOBILE_MONEY",
                          reference_number: "",
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#06234b] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0d346b]"
                    >
                      <CreditCard className="h-3.5 w-3.5 text-amber-400" />
                      Record Payment
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {payingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#06234b]">
              Record Payment • {payingInvoice.invoice_number}
            </h3>
            <p className="text-xs text-slate-500">
              {payingInvoice.guest_name} • Balance Due: {formatMoney(payingInvoice.balance_due)}
            </p>
            <form onSubmit={handlePay} className="mt-4 space-y-3">
              <input
                type="number"
                step="0.01"
                required
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={payForm.method}
                onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="MOBILE_MONEY">Mobile Money (Telebirr / CBE Birr)</option>
                <option value="CASH">Cash</option>
                <option value="CARD">Card (POS)</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </select>
              <input
                placeholder="Transaction Reference (optional)"
                value={payForm.reference_number}
                onChange={(e) => setPayForm({ ...payForm, reference_number: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingInvoice(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#d99b16] px-4 py-2 text-sm font-bold text-[#06234b]"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function StaffRolesSection({
  employees,
  branches,
  onRefresh,
  onNotify,
}: {
  employees: User[];
  branches: Branch[];
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    phone: "",
    role: "RECEPTIONIST",
    branch: String(branches[0]?.id || ""),
    job_title: "",
    monthly_salary: "15000",
    password: "Zema@2026",
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/auth/employees/", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          branch: form.branch ? Number(form.branch) : null,
          monthly_salary: Number(form.monthly_salary || 0),
        }),
      });
      setShowAdd(false);
      setForm({ ...form, username: "", email: "", first_name: "", last_name: "", job_title: "" });
      onNotify("Employee added with assigned role permissions.");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to add employee.", true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-lg font-bold text-[#06234b]">
          <Shield className="h-5 w-5 text-[#d99b16]" />
          Employees, Roles & Permissions
        </h3>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#06234b] px-4 py-2 text-sm font-semibold text-white"
        >
          <UserPlus className="h-4 w-4 text-amber-400" />
          Add Staff Member
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-3"
        >
          <input
            required
            placeholder="First Name"
            value={form.first_name}
            onChange={(e) => setForm({ ...form, first_name: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Last Name"
            value={form.last_name}
            onChange={(e) => setForm({ ...form, last_name: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            type="email"
            placeholder="Email (@zema.et)"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="BRANCH_MANAGER">Branch Manager</option>
            <option value="RECEPTIONIST">Receptionist</option>
            <option value="CASHIER">Cashier</option>
            <option value="HOUSEKEEPER">Housekeeper</option>
            <option value="WAITER">Waiter / Restaurant</option>
            <option value="OWNER">Owner / HQ Admin</option>
          </select>
          <select
            value={form.branch}
            onChange={(e) => setForm({ ...form, branch: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">All Branches (HQ)</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <input
            placeholder="Job Title"
            value={form.job_title}
            onChange={(e) => setForm({ ...form, job_title: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="number"
            placeholder="Monthly Salary"
            value={form.monthly_salary}
            onChange={(e) => setForm({ ...form, monthly_salary: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#d99b16] px-4 py-2 text-sm font-bold text-[#06234b]"
          >
            Create Employee
          </button>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Staff Member</th>
              <th className="px-4 py-3">Role / Permission</th>
              <th className="px-4 py-3">Branch</th>
              <th className="px-4 py-3">Salary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {employees.map((emp) => (
              <tr key={emp.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold text-[#06234b]">
                    {emp.first_name} {emp.last_name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {emp.email} • {emp.job_title}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-[#06234b]/10 px-2.5 py-1 text-xs font-bold text-[#06234b]">
                    {emp.role_display}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{emp.branch_name || "HQ (All Branches)"}</td>
                <td className="px-4 py-3 font-semibold">{formatMoney(emp.monthly_salary)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
