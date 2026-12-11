import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  BedDouble,
  Building2,
  CalendarCheck,
  ExternalLink,
  LogOut,
  Package,
  Receipt,
  Shield,
  Sparkles,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { ThemeLangControls, ZemaLogo } from "../components/ZemaBrand";
import {
  GuestsSection,
  ReservationsSection,
  RoomsBranchesSection,
} from "../components/admin/FrontDeskTab";
import {
  HousekeepingSection,
  InventoryExpensesSection,
  RestaurantSection,
} from "../components/admin/OperationsTab";
import { BillingSection, StaffRolesSection } from "../components/admin/FinanceStaffTab";
import { apiFetch, extractList, formatMoney } from "../lib/api";
import { useAuth } from "../lib/auth";
import { usePreferences } from "../lib/preferences";
import type {
  Branch,
  DashboardReport,
  Expense,
  Guest,
  HousekeepingTask,
  InventoryItem,
  Invoice,
  MenuItem,
  Reservation,
  RestaurantOrder,
  Room,
  RoomType,
  User,
} from "../lib/types";

type TabId =
  | "overview"
  | "reservations"
  | "rooms"
  | "guests"
  | "billing"
  | "housekeeping"
  | "restaurant"
  | "inventory"
  | "staff";

export function AdminDashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const { t } = usePreferences();
  const navigate = useNavigate();

  const [tab, setTab] = useState<TabId>("overview");
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  const [report, setReport] = useState<DashboardReport | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [housekeeping, setHousekeeping] = useState<HousekeepingTask[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [employees, setEmployees] = useState<User[]>([]);

  const notify = (msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    try {
      const bQuery = selectedBranchId ? `?branch=${selectedBranchId}` : "";
      const [rep, br, rt, rm, res, hk, menu, ord, inv] = await Promise.all([
        apiFetch<DashboardReport>(`/reports/dashboard/${bQuery}`),
        apiFetch<{ results?: Branch[] } | Branch[]>("/hotel/branches/"),
        apiFetch<{ results?: RoomType[] } | RoomType[]>("/hotel/room-types/"),
        apiFetch<{ results?: Room[] } | Room[]>("/hotel/rooms/"),
        apiFetch<{ results?: Reservation[] } | Reservation[]>("/hotel/reservations/"),
        apiFetch<{ results?: HousekeepingTask[] } | HousekeepingTask[]>("/operations/housekeeping/"),
        apiFetch<{ results?: MenuItem[] } | MenuItem[]>("/operations/menu/"),
        apiFetch<{ results?: RestaurantOrder[] } | RestaurantOrder[]>("/operations/restaurant-orders/"),
        apiFetch<{ results?: InventoryItem[] } | InventoryItem[]>("/operations/inventory/"),
      ]);
      setReport(rep);
      setBranches(extractList(br));
      setRoomTypes(extractList(rt));
      setRooms(extractList(rm));
      setReservations(extractList(res));
      setHousekeeping(extractList(hk));
      setMenuItems(extractList(menu));
      setOrders(extractList(ord));
      setInventory(extractList(inv));

      const [gList, invList, expList, empList] = await Promise.allSettled([
        apiFetch<{ results?: Guest[] } | Guest[]>("/hotel/guests/"),
        apiFetch<{ results?: Invoice[] } | Invoice[]>("/billing/invoices/"),
        apiFetch<{ results?: Expense[] } | Expense[]>("/operations/expenses/"),
        apiFetch<{ results?: User[] } | User[]>("/auth/employees/"),
      ]);
      if (gList.status === "fulfilled") setGuests(extractList(gList.value));
      if (invList.status === "fulfilled") setInvoices(extractList(invList.value));
      if (expList.status === "fulfilled") setExpenses(extractList(expList.value));
      if (empList.status === "fulfilled") setEmployees(extractList(empList.value));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed loading dashboard.", true);
    }
  };

  useEffect(() => {
    if (!authLoading && (!user || user.role === "CUSTOMER")) {
      navigate("/login");
    } else if (user) {
      loadAll();
    }
  }, [authLoading, user, selectedBranchId]);

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#06234b] text-white">
        Loading ZEMA Management Portal...
      </div>
    );
  }

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: t.navOverview, icon: <BarChart3 className="h-4 w-4" /> },
    { id: "reservations", label: t.navReservations, icon: <CalendarCheck className="h-4 w-4" /> },
    { id: "rooms", label: t.navRooms, icon: <BedDouble className="h-4 w-4" /> },
    { id: "guests", label: t.navGuests, icon: <Users className="h-4 w-4" /> },
    { id: "billing", label: t.navBilling, icon: <Receipt className="h-4 w-4" /> },
    { id: "housekeeping", label: t.navHousekeeping, icon: <Sparkles className="h-4 w-4" /> },
    { id: "restaurant", label: t.navRestaurant, icon: <UtensilsCrossed className="h-4 w-4" /> },
    { id: "inventory", label: t.navInventory, icon: <Package className="h-4 w-4" /> },
    { id: "staff", label: t.navStaff, icon: <Shield className="h-4 w-4" /> },
  ];

  return (
    <div className="admin-shell min-h-screen bg-slate-100 transition-colors duration-300 dark:bg-slate-950 lg:flex">
      {/* Sidebar */}
      <aside className="flex w-full flex-col justify-between bg-[#06234b] text-white dark:bg-slate-900 dark:border-r dark:border-slate-800 lg:min-h-screen lg:w-64 lg:shrink-0">
        <div>
          <div className="border-b border-white/10 p-4">
            <ZemaLogo />
          </div>
          <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  tab === item.id
                    ? "bg-[#d99b16] font-bold text-[#06234b] shadow"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden border-t border-white/10 p-4 lg:block">
          <div className="text-xs font-semibold text-amber-300">{user.role_display}</div>
          <div className="text-sm font-bold">
            {user.first_name} {user.last_name}
          </div>
          <div className="mt-3 flex flex-col gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-white/20"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t.customerPortalLink}
            </Link>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.signOut}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h1 className="text-xl font-extrabold text-[#06234b] dark:text-white">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ZEMA Hotel Operations • {user.branch_name || "HQ Multi-Branch Control"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ThemeLangControls variant="surface" />
            {user.role === "OWNER" && (
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-[#06234b] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">{t.allBranchesOpt}</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </header>

        <main className="p-6">
          {toast && (
            <div
              className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold shadow-sm ${
                toast.isError
                  ? "bg-rose-50 text-rose-800 ring-1 ring-rose-300 dark:bg-rose-950/60 dark:text-rose-200"
                  : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200"
              }`}
            >
              {toast.msg}
            </div>
          )}

          {tab === "overview" && report && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                  <div className="text-xs font-bold uppercase text-slate-400">
                    {t.occupancyRate}
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-[#06234b]">
                    {report.rooms.occupancy_rate}%
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {report.rooms.occupied} occupied / {report.rooms.total} rooms (
                    {report.rooms.cleaning} cleaning)
                  </div>
                </div>

                <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                  <div className="text-xs font-bold uppercase text-slate-400">
                    {t.collectedRevenue}
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatMoney(report.finance.total_collected)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Outstanding: {formatMoney(report.finance.outstanding_balance)}
                  </div>
                </div>

                <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                  <div className="text-xs font-bold uppercase text-slate-400">{t.netProfit}</div>
                  <div className="mt-2 text-2xl font-extrabold text-[#06234b]">
                    {formatMoney(report.finance.net_profit)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Expenses: {formatMoney(report.finance.total_expenses)}
                  </div>
                </div>

                <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                  <div className="text-xs font-bold uppercase text-slate-400">
                    {t.activeReservations}
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-[#d99b16]">
                    {report.reservations.active}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {report.reservations.today_check_ins} check-in(s) today •{" "}
                    {report.alerts.pending_housekeeping} housekeeping open
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-[#06234b]">
                  <Building2 className="h-5 w-5 text-[#d99b16]" />
                  {t.branchComparison}
                </h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Branch</th>
                        <th className="px-4 py-2.5">Occupancy</th>
                        <th className="px-4 py-2.5">Collected Revenue</th>
                        <th className="px-4 py-2.5">Expenses</th>
                        <th className="px-4 py-2.5">Net Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.branches.map((b) => (
                        <tr key={b.id}>
                          <td className="px-4 py-3 font-bold text-[#06234b]">
                            {b.name}{" "}
                            <span className="text-xs font-normal text-slate-500">({b.city})</span>
                          </td>
                          <td className="px-4 py-3">
                            {b.occupancy_rate}% ({b.occupied_rooms}/{b.total_rooms})
                          </td>
                          <td className="px-4 py-3 font-semibold text-emerald-600 dark:text-emerald-400">
                            {formatMoney(b.collected_revenue)}
                          </td>
                          <td className="px-4 py-3 text-rose-600 dark:text-rose-400">
                            {formatMoney(b.expenses)}
                          </td>
                          <td className="px-4 py-3 font-bold text-[#06234b]">
                            {formatMoney(b.net_profit)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {report.alerts.low_stock_count > 0 && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950/40">
                  <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
                    <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    {t.lowStockAlerts} ({report.alerts.low_stock_count})
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-amber-900 dark:text-amber-200">
                    {report.alerts.low_stock_items.map((it) => (
                      <span
                        key={it.id}
                        className="rounded-lg bg-white px-3 py-1 font-semibold ring-1 ring-amber-300 dark:bg-slate-900 dark:ring-amber-700"
                      >
                        {it.branch__name}: {it.name} ({it.quantity} {it.unit})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "reservations" && (
            <ReservationsSection
              reservations={reservations}
              branches={branches}
              roomTypes={roomTypes}
              guests={guests}
              selectedBranchId={selectedBranchId}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "rooms" && (
            <RoomsBranchesSection
              branches={branches}
              rooms={rooms}
              roomTypes={roomTypes}
              selectedBranchId={selectedBranchId}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "guests" && (
            <GuestsSection guests={guests} onRefresh={loadAll} onNotify={notify} />
          )}

          {tab === "billing" && (
            <BillingSection
              invoices={invoices}
              selectedBranchId={selectedBranchId}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "housekeeping" && (
            <HousekeepingSection tasks={housekeeping} onRefresh={loadAll} onNotify={notify} />
          )}

          {tab === "restaurant" && (
            <RestaurantSection
              branches={branches}
              menuItems={menuItems}
              orders={orders}
              reservations={reservations}
              selectedBranchId={selectedBranchId}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "inventory" && (
            <InventoryExpensesSection
              branches={branches}
              inventory={inventory}
              expenses={expenses}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "staff" && (
            <StaffRolesSection
              employees={employees}
              branches={branches}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}
        </main>
      </div>
    </div>
  );
}
