import { redirect } from "next/navigation";

// Trang lịch đã chuyển về /xmas
export default function XmasLichRedirect() {
  redirect("/xmas");
}
