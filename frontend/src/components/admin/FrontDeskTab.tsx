import React, { useState } from "react";
import { BedDouble, Building2, LogIn, LogOut, Plus, UserCheck, XCircle } from "lucide-react";
import { StatusBadge } from "../ZemaBrand";
import { apiFetch, formatMoney } from "../../lib/api";
import type { Branch, Guest, Reservation, Room, RoomType } from "../../lib/types";

export function ReservationsSection({
  reservations,
  branches,
  roomTypes,
  guests,
  selectedBranchId,
  onRefresh,
  onNotify,
}: {
  reservations: Reservation[];
  branches: Branch[];
  roomTypes: RoomType[];
  guests: Guest[];
  selectedBranchId: string;
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [form, setForm] = useState({
    branch: selectedBranchId || String(branches[0]?.id || ""),
    room_type: "",
    guest: String(guests[0]?.id || ""),
    check_in_date: new Date().toISOString().split("T")[0],
    check_out_date: new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0],
    adults: 1,
    source: "WALK_IN",
    special_requests: "",
  });

  const branchRoomTypes = roomTypes.filter(
    (rt) => String(rt.branch) === String(form.branch || branches[0]?.id)
  );

  const visible = reservations.filter((r) => {
    if (selectedBranchId && String(r.branch) !== selectedBranchId) return false;
    if (statusFilter && r.status !== statusFilter) return false;
    return true;
  });

  const runAction = async (id: number, action: "check_in" | "check_out" | "cancel") => {
    try {
      await apiFetch(`/hotel/reservations/${id}/${action}/`, { method: "POST" });
      onNotify(`Reservation ${action.replace("_", "-")} completed.`);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Action failed.", true);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/hotel/reservations/", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          branch: Number(form.branch),
          room_type: Number(form.room_type || branchRoomTypes[0]?.id),
          guest: Number(form.guest),
          adults: Number(form.adults),
        }),
      });
      setShowModal(false);
      onNotify("Reservation created successfully.");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to create reservation.", true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="CHECKED_OUT">Checked Out</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#06234b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d346b]"
        >
          <Plus className="h-4 w-4 text-amber-400" />
          New Reservation
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Branch & Room</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono font-bold text-[#06234b]">{r.booking_code}</td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{r.guest_name}</div>
                  <div className="text-xs text-slate-500">{r.guest_phone}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium">{r.branch_name}</div>
                  <div className="text-xs text-slate-500">
                    {r.room_type_name} {r.room_number ? `• #${r.room_number}` : ""}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {r.check_in_date} → {r.check_out_date} ({r.nights}n)
                </td>
                <td className="px-4 py-3 font-semibold text-slate-800">
                  {formatMoney(r.invoice_total ?? r.total_room_amount)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge value={r.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    {(r.status === "CONFIRMED" || r.status === "PENDING") && (
                      <button
                        onClick={() => runAction(r.id, "check_in")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        Check In
                      </button>
                    )}
                    {r.status === "CHECKED_IN" && (
                      <button
                        onClick={() => runAction(r.id, "check_out")}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Check Out
                      </button>
                    )}
                    {(r.status === "CONFIRMED" || r.status === "PENDING") && (
                      <button
                        onClick={() => runAction(r.id, "cancel")}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#06234b]">New Front-Desk Reservation</h3>
            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <select
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value, room_type: "" })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <select
                value={form.room_type || branchRoomTypes[0]?.id || ""}
                onChange={(e) => setForm({ ...form, room_type: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {branchRoomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name} ({formatMoney(rt.base_price)}/night)
                  </option>
                ))}
              </select>
              <select
                value={form.guest}
                onChange={(e) => setForm({ ...form, guest: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {guests.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.full_name} ({g.phone})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={form.check_in_date}
                  onChange={(e) => setForm({ ...form, check_in_date: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={form.check_out_date}
                  onChange={(e) => setForm({ ...form, check_out_date: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="WALK_IN">Walk-in</option>
                  <option value="PHONE">Phone</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={form.adults}
                  onChange={(e) => setForm({ ...form, adults: Number(e.target.value) || 1 })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#d99b16] px-4 py-2 text-sm font-bold text-[#06234b]"
                >
                  Create Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function RoomsBranchesSection({
  branches,
  rooms,
  roomTypes,
  selectedBranchId,
  onRefresh,
  onNotify,
}: {
  branches: Branch[];
  rooms: Room[];
  roomTypes: RoomType[];
  selectedBranchId: string;
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [branchForm, setBranchForm] = useState({
    name: "",
    code: "",
    city: "",
    address: "",
    phone: "",
    description: "",
  });
  const [roomForm, setRoomForm] = useState({
    branch: selectedBranchId || String(branches[0]?.id || ""),
    room_type: String(roomTypes[0]?.id || ""),
    room_number: "",
    floor: "1",
  });

  const visibleRooms = rooms.filter(
    (r) => !selectedBranchId || String(r.branch) === selectedBranchId
  );

  const createBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/hotel/branches/", { method: "POST", body: JSON.stringify(branchForm) });
      setShowBranchForm(false);
      setBranchForm({ name: "", code: "", city: "", address: "", phone: "", description: "" });
      onNotify("New ZEMA branch added.");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to create branch.", true);
    }
  };

  const createRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/hotel/rooms/", {
        method: "POST",
        body: JSON.stringify({
          ...roomForm,
          branch: Number(roomForm.branch),
          room_type: Number(roomForm.room_type),
        }),
      });
      setShowRoomForm(false);
      setRoomForm({ ...roomForm, room_number: "" });
      onNotify("Room added.");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to create room.", true);
    }
  };

  const markClean = async (id: number) => {
    try {
      await apiFetch(`/hotel/rooms/${id}/mark_clean/`, { method: "POST" });
      onNotify("Room marked as Available.");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to update room.", true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-[#06234b]">ZEMA Branches</h3>
        <div className="flex gap-2">
          <button
            onClick={() => setShowBranchForm(!showBranchForm)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#06234b] hover:bg-slate-50"
          >
            <Building2 className="h-4 w-4 text-[#d99b16]" />
            Add Branch
          </button>
          <button
            onClick={() => setShowRoomForm(!showRoomForm)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#06234b] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0d346b]"
          >
            <BedDouble className="h-4 w-4 text-amber-400" />
            Add Room
          </button>
        </div>
      </div>

      {showBranchForm && (
        <form
          onSubmit={createBranch}
          className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-3"
        >
          <input
            required
            placeholder="Branch Name (e.g. ZEMA Adama)"
            value={branchForm.name}
            onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Code (e.g. ADAMA)"
            value={branchForm.code}
            onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value.toUpperCase() })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="City"
            value={branchForm.city}
            onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Address"
            value={branchForm.address}
            onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Phone"
            value={branchForm.phone}
            onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#d99b16] px-4 py-2 text-sm font-bold text-[#06234b]"
          >
            Save Branch
          </button>
        </form>
      )}

      {showRoomForm && (
        <form
          onSubmit={createRoom}
          className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-5"
        >
          <select
            value={roomForm.branch}
            onChange={(e) => setRoomForm({ ...roomForm, branch: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={roomForm.room_type}
            onChange={(e) => setRoomForm({ ...roomForm, room_type: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            {roomTypes
              .filter((rt) => String(rt.branch) === String(roomForm.branch))
              .map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.name}
                </option>
              ))}
          </select>
          <input
            required
            placeholder="Room # (e.g. 105)"
            value={roomForm.room_number}
            onChange={(e) => setRoomForm({ ...roomForm, room_number: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Floor"
            value={roomForm.floor}
            onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#d99b16] px-4 py-2 text-sm font-bold text-[#06234b]"
          >
            Save Room
          </button>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {branches.map((b) => (
          <div key={b.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-[#06234b]">
                {b.code}
              </span>
              <span className="text-xs font-medium text-slate-500">{b.total_rooms} rooms</span>
            </div>
            <h4 className="mt-2 text-lg font-bold text-[#06234b]">{b.name}</h4>
            <p className="text-xs text-slate-500">
              {b.city} • {b.phone}
            </p>
          </div>
        ))}
      </div>

      <h3 className="text-lg font-bold text-[#06234b]">Room Status Board</h3>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {visibleRooms.map((rm) => (
          <div
            key={rm.id}
            className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-lg font-extrabold text-[#06234b]">#{rm.room_number}</span>
                <StatusBadge value={rm.status} />
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-700">{rm.room_type_name}</p>
              <p className="text-xs text-slate-500">
                {rm.branch_name} • Floor {rm.floor}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
              <span className="font-semibold text-slate-600">{formatMoney(rm.base_price)}</span>
              {rm.status === "CLEANING" && (
                <button
                  onClick={() => markClean(rm.id)}
                  className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                >
                  Mark Clean
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GuestsSection({
  guests,
  onRefresh,
  onNotify,
}: {
  guests: Guest[];
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    id_type: "NATIONAL_ID",
    id_number: "",
    nationality: "Ethiopian",
    vip_status: false,
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/hotel/guests/", { method: "POST", body: JSON.stringify(form) });
      setShowAdd(false);
      setForm({
        full_name: "",
        phone: "",
        email: "",
        id_type: "NATIONAL_ID",
        id_number: "",
        nationality: "Ethiopian",
        vip_status: false,
      });
      onNotify("Guest registered.");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to register guest.", true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-[#06234b]">Guest Directory (CRM)</h3>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#06234b] px-4 py-2 text-sm font-semibold text-white"
        >
          <UserCheck className="h-4 w-4 text-amber-400" />
          Register Guest
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-3"
        >
          <input
            required
            placeholder="Full Name"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="ID / Passport Number"
            value={form.id_number}
            onChange={(e) => setForm({ ...form, id_number: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.vip_status}
              onChange={(e) => setForm({ ...form, vip_status: e.target.checked })}
            />
            VIP Guest
          </label>
          <button
            type="submit"
            className="rounded-xl bg-[#d99b16] px-4 py-2 text-sm font-bold text-[#06234b]"
          >
            Save Guest
          </button>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">ID / Nationality</th>
              <th className="px-4 py-3">Tier</th>
              <th className="px-4 py-3">Stays</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {guests.map((g) => (
              <tr key={g.id}>
                <td className="px-4 py-3 font-semibold text-[#06234b]">{g.full_name}</td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  <div>{g.phone}</div>
                  <div>{g.email}</div>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {g.id_type.replace("_", " ")} {g.id_number} • {g.nationality}
                </td>
                <td className="px-4 py-3">
                  {g.vip_status ? (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                      VIP
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">Standard</span>
                  )}
                </td>
                <td className="px-4 py-3 font-semibold">{g.reservations_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
