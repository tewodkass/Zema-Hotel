export type UserRole =
  | "OWNER"
  | "BRANCH_MANAGER"
  | "RECEPTIONIST"
  | "CASHIER"
  | "HOUSEKEEPER"
  | "WAITER"
  | "CUSTOMER";

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  role: UserRole;
  role_display: string;
  branch: number | null;
  branch_name?: string;
  job_title: string;
  monthly_salary: string;
  is_active: boolean;
}

export interface HotelProfile {
  id: number;
  name: string;
  amharic_name: string;
  tagline: string;
  currency: string;
  tax_rate: string;
  free_cancellation_hours: number;
  late_cancellation_fee_percent: string;
  support_email: string;
  support_phone: string;
}

export interface RoomType {
  id: number;
  branch: number;
  branch_name?: string;
  name: string;
  code: string;
  description: string;
  base_price: string;
  max_adults: number;
  max_children: number;
  bed_type: string;
  size_sqm: number;
  amenities: string[];
  image_url: string;
  is_active: boolean;
  total_rooms: number;
  available_rooms?: number;
}

export interface Branch {
  id: number;
  name: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  description: string;
  star_rating: number;
  check_in_time: string;
  check_out_time: string;
  image_url: string;
  is_active: boolean;
  total_rooms: number;
  room_types: RoomType[];
}

export interface Room {
  id: number;
  branch: number;
  branch_name: string;
  room_type: number;
  room_type_name: string;
  base_price: string;
  room_number: string;
  floor: string;
  status: "AVAILABLE" | "OCCUPIED" | "CLEANING" | "MAINTENANCE";
  notes: string;
}

export interface Guest {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  id_type: "NATIONAL_ID" | "PASSPORT" | "DRIVER_LICENSE";
  id_number: string;
  nationality: string;
  vip_status: boolean;
  notes: string;
  reservations_count: number;
}

export interface Reservation {
  id: number;
  booking_code: string;
  branch: number;
  branch_name: string;
  room_type: number;
  room_type_name: string;
  room: number | null;
  room_number?: string;
  guest: number;
  guest_name: string;
  guest_phone: string;
  guest_email: string;
  check_in_date: string;
  check_out_date: string;
  adults: number;
  children: number;
  status: "PENDING" | "CONFIRMED" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED";
  source: "PORTAL" | "WALK_IN" | "PHONE";
  nightly_rate: string;
  nights: number;
  total_room_amount: string;
  cancellation_fee: string;
  special_requests: string;
  invoice_id?: number;
  invoice_status?: string;
  invoice_total?: string;
  invoice_paid?: string;
  created_at: string;
}

export interface Payment {
  id: number;
  invoice: number;
  amount: string;
  method: "CASH" | "CARD" | "BANK_TRANSFER" | "MOBILE_MONEY";
  method_display: string;
  reference_number: string;
  received_by_name?: string;
  notes: string;
  paid_at: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  reservation: number;
  booking_code: string;
  branch: number;
  branch_name: string;
  guest: number;
  guest_name: string;
  guest_phone: string;
  room_number?: string;
  room_charges: string;
  restaurant_charges: string;
  other_charges: string;
  discount_amount: string;
  tax_rate: string;
  tax_amount: string;
  total_amount: string;
  paid_amount: string;
  balance_due: string;
  status: "UNPAID" | "PARTIAL" | "PAID" | "REFUNDED";
  payments: Payment[];
  created_at: string;
}

export interface HousekeepingTask {
  id: number;
  branch: number;
  branch_name: string;
  room: number;
  room_number: string;
  assigned_to: number | null;
  assigned_to_name?: string;
  task_type: string;
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  status: "PENDING" | "IN_PROGRESS" | "DONE";
  notes: string;
  created_at: string;
}

export interface MenuItem {
  id: number;
  branch: number;
  branch_name: string;
  name: string;
  category: "FOOD" | "BEVERAGE" | "DESSERT" | "ROOM_SERVICE";
  description: string;
  price: string;
  is_available: boolean;
}

export interface RestaurantOrder {
  id: number;
  branch: number;
  branch_name: string;
  order_number: string;
  table_number: string;
  reservation: number | null;
  booking_code?: string;
  room_number?: string;
  guest_name: string;
  status: "PENDING" | "PREPARING" | "SERVED" | "BILLED" | "CANCELLED";
  total_amount: string;
  items: {
    id: number;
    menu_item: number;
    menu_item_name: string;
    quantity: number;
    unit_price: string;
    subtotal: string;
  }[];
  created_at: string;
}

export interface InventoryItem {
  id: number;
  branch: number;
  branch_name: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  quantity: string;
  reorder_level: string;
  unit_cost: string;
  is_low_stock: boolean;
}

export interface Expense {
  id: number;
  branch: number;
  branch_name: string;
  category: string;
  title: string;
  amount: string;
  expense_date: string;
  recorded_by_name?: string;
  notes: string;
}

export interface DashboardReport {
  rooms: {
    total: number;
    occupied: number;
    available: number;
    cleaning: number;
    maintenance: number;
    occupancy_rate: number;
  };
  reservations: {
    active: number;
    checked_in: number;
    today_check_ins: number;
    today_check_outs: number;
  };
  finance: {
    total_billed: number;
    total_collected: number;
    outstanding_balance: number;
    restaurant_revenue: number;
    total_expenses: number;
    net_profit: number;
  };
  alerts: {
    pending_housekeeping: number;
    low_stock_count: number;
    low_stock_items: {
      id: number;
      name: string;
      sku: string;
      quantity: string;
      reorder_level: string;
      unit: string;
      branch__name: string;
    }[];
  };
  branches: {
    id: number;
    name: string;
    code: string;
    city: string;
    total_rooms: number;
    occupied_rooms: number;
    occupancy_rate: number;
    collected_revenue: number;
    expenses: number;
    net_profit: number;
  }[];
}
