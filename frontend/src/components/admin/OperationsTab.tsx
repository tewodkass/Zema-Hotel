import React, { useState } from "react";
import { Check, Package, Plus, Sparkles, UtensilsCrossed, Wallet } from "lucide-react";
import { StatusBadge } from "../ZemaBrand";
import { apiFetch, formatMoney } from "../../lib/api";
import type {
  Branch,
  Expense,
  HousekeepingTask,
  InventoryItem,
  MenuItem,
  Reservation,
  RestaurantOrder,
} from "../../lib/types";

export function HousekeepingSection({
  tasks,
  onRefresh,
  onNotify,
}: {
  tasks: HousekeepingTask[];
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const markDone = async (id: number) => {
    try {
      await apiFetch(`/operations/housekeeping/${id}/complete/`, { method: "POST" });
      onNotify("Housekeeping completed and room set to Available.");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to complete task.", true);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-[#06234b]">Housekeeping Queue</h3>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {tasks.map((t) => (
          <div
            key={t.id}
            className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#06234b]">
                  {t.branch_name} • Room #{t.room_number}
                </span>
                <StatusBadge value={t.status} />
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs">
                <StatusBadge value={t.priority} />
                <span className="text-slate-600">{t.task_type.replace(/_/g, " ")}</span>
              </div>
              {t.notes && <p className="mt-2 text-xs text-slate-500">{t.notes}</p>}
            </div>
            {t.status !== "DONE" && (
              <button
                onClick={() => markDone(t.id)}
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                Mark Cleaned & Ready
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function RestaurantSection({
  branches,
  menuItems,
  orders,
  reservations,
  selectedBranchId,
  onRefresh,
  onNotify,
}: {
  branches: Branch[];
  menuItems: MenuItem[];
  orders: RestaurantOrder[];
  reservations: Reservation[];
  selectedBranchId: string;
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [branchId, setBranchId] = useState(selectedBranchId || String(branches[0]?.id || ""));
  const [tableNumber, setTableNumber] = useState("");
  const [reservationId, setReservationId] = useState("");
  const [cart, setCart] = useState<Record<number, number>>({});

  const activeBranchMenu = menuItems.filter(
    (m) => (!branchId || String(m.branch) === branchId) && m.is_available
  );
  const checkedInRes = reservations.filter(
    (r) => r.status === "CHECKED_IN" && (!branchId || String(r.branch) === branchId)
  );

  const addQty = (id: number, delta: number) => {
    setCart((prev) => {
      const next = (prev[id] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const order_items = Object.entries(cart).map(([menu_item, quantity]) => ({
      menu_item: Number(menu_item),
      quantity,
    }));
    if (order_items.length === 0) {
      onNotify("Select at least one menu item.", true);
      return;
    }
    try {
      await apiFetch("/operations/restaurant-orders/", {
        method: "POST",
        body: JSON.stringify({
          branch: Number(branchId || branches[0]?.id),
          table_number: tableNumber || (reservationId ? "Room Service" : "Table 1"),
          reservation: reservationId ? Number(reservationId) : null,
          status: "PENDING",
          order_items,
        }),
      });
      setCart({});
      setTableNumber("");
      setReservationId("");
      onNotify("Restaurant order placed" + (reservationId ? " & charged to room invoice!" : "!"));
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Order failed.", true);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h3 className="flex items-center gap-2 text-lg font-bold text-[#06234b]">
            <UtensilsCrossed className="h-5 w-5 text-[#d99b16]" />
            New Restaurant / Room Service Order
          </h3>
          <form onSubmit={submitOrder} className="mt-4 space-y-3">
            <select
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setCart({});
              }}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Table # (e.g. T-4)"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={reservationId}
                onChange={(e) => setReservationId(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">Direct Dine-In</option>
                {checkedInRes.map((r) => (
                  <option key={r.id} value={r.id}>
                    Charge Room #{r.room_number} ({r.guest_name})
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {activeBranchMenu.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
                >
                  <div>
                    <div className="font-semibold text-[#06234b]">{item.name}</div>
                    <div className="text-xs text-slate-500">{formatMoney(item.price)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addQty(item.id, -1)}
                      className="h-7 w-7 rounded-lg bg-white font-bold ring-1 ring-slate-200"
                    >
                      -
                    </button>
                    <span className="w-5 text-center font-bold">{cart[item.id] || 0}</span>
                    <button
                      type="button"
                      onClick={() => addQty(item.id, 1)}
                      className="h-7 w-7 rounded-lg bg-[#06234b] font-bold text-white"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#d99b16] py-2.5 text-sm font-bold text-[#06234b] hover:bg-[#f2b729]"
            >
              Submit Order
            </button>
          </form>
        </div>
      </div>

      <div className="space-y-3 lg:col-span-7">
        <h3 className="text-lg font-bold text-[#06234b]">Active & Recent Orders</h3>
        {orders.map((o) => (
          <div
            key={o.id}
            className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-sm font-bold text-[#06234b]">
                  {o.order_number}
                </span>
                <span className="ml-2 text-xs text-slate-500">
                  {o.branch_name} • {o.table_number}
                  {o.room_number ? ` • Charged to Room #${o.room_number}` : ""}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge value={o.status} />
                <span className="font-bold text-[#06234b]">{formatMoney(o.total_amount)}</span>
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-600">
              {o.items.map((it) => `${it.quantity}× ${it.menu_item_name}`).join(" • ")}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InventoryExpensesSection({
  branches,
  inventory,
  expenses,
  onRefresh,
  onNotify,
}: {
  branches: Branch[];
  inventory: InventoryItem[];
  expenses: Expense[];
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [expForm, setExpForm] = useState({
    branch: String(branches[0]?.id || ""),
    category: "SUPPLIES",
    title: "",
    amount: "",
  });

  const adjustStock = async (id: number, delta: number) => {
    try {
      await apiFetch(`/operations/inventory/${id}/adjust/`, {
        method: "POST",
        body: JSON.stringify({ delta }),
      });
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Stock update failed.", true);
    }
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/operations/expenses/", {
        method: "POST",
        body: JSON.stringify({
          ...expForm,
          branch: Number(expForm.branch || branches[0]?.id),
          amount: Number(expForm.amount),
        }),
      });
      setExpForm({ ...expForm, title: "", amount: "" });
      onNotify("Expense recorded.");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to add expense.", true);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <h3 className="flex items-center gap-2 text-lg font-bold text-[#06234b]">
          <Package className="h-5 w-5 text-[#d99b16]" />
          Inventory & Stock Alerts
        </h3>
        <div className="space-y-2">
          {inventory.map((item) => (
            <div
              key={item.id}
              className={`flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ${
                item.is_low_stock ? "ring-rose-300 bg-rose-50/40" : "ring-slate-200"
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#06234b]">{item.name}</span>
                  {item.is_low_stock && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      LOW STOCK
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500">
                  {item.branch_name} • SKU {item.sku} • Reorder ≤ {item.reorder_level} {item.unit}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => adjustStock(item.id, -1)}
                  className="h-8 w-8 rounded-lg border border-slate-200 bg-white font-bold"
                >
                  -
                </button>
                <span className="min-w-16 text-center text-sm font-bold">
                  {item.quantity} {item.unit}
                </span>
                <button
                  onClick={() => adjustStock(item.id, 5)}
                  className="h-8 rounded-lg bg-[#06234b] px-2.5 text-xs font-bold text-white"
                >
                  +5
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="flex items-center gap-2 text-lg font-bold text-[#06234b]">
          <Wallet className="h-5 w-5 text-[#d99b16]" />
          Branch Expenses
        </h3>
        <form
          onSubmit={addExpense}
          className="grid gap-2 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2"
        >
          <select
            value={expForm.branch}
            onChange={(e) => setExpForm({ ...expForm, branch: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={expForm.category}
            onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="SUPPLIES">Supplies</option>
            <option value="UTILITIES">Utilities</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="PAYROLL">Payroll</option>
            <option value="OTHER">Other</option>
          </select>
          <input
            required
            placeholder="Expense title"
            value={expForm.title}
            onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              required
              type="number"
              min="1"
              step="0.01"
              placeholder="Amount (ETB)"
              value={expForm.amount}
              onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#d99b16] px-3 py-2 text-xs font-bold text-[#06234b]"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {expenses.map((ex) => (
            <div
              key={ex.id}
              className="flex items-center justify-between rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200"
            >
              <div>
                <div className="font-semibold text-[#06234b]">{ex.title}</div>
                <div className="text-xs text-slate-500">
                  {ex.branch_name} • {ex.category} • {ex.expense_date}
                </div>
              </div>
              <span className="font-bold text-rose-700">-{formatMoney(ex.amount)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
