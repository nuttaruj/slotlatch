import type { BookingRecord, BookingRole } from "./types";

export const ROLE_LABELS: Record<BookingRole, string> = {
  admin: "Admin",
  staff: "Staff",
  customer: "Customer",
};

export function canConfirmBooking(role: BookingRole): boolean {
  return role === "admin" || role === "staff";
}

export function canCancelBooking(
  role: BookingRole,
  booking: Pick<BookingRecord, "customerName">,
  actingCustomerName = "Alex Chen"
): boolean {
  if (role === "admin") return true;
  if (role === "customer") {
    return (
      booking.customerName.trim().toLowerCase() ===
      actingCustomerName.trim().toLowerCase()
    );
  }
  return false;
}

export function canDeleteBooking(role: BookingRole): boolean {
  return role === "admin";
}

export function canResetTenant(role: BookingRole): boolean {
  return role === "admin";
}
