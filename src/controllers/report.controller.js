const Member = require("../models/member.model");
const Payment = require("../models/payment.model");
const Attendance = require("../models/attendance.model");
const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");

const getDashboardSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const nextWeek = new Date(now);
  nextWeek.setDate(now.getDate() + 7);

  const [totalMembers, activeMembers, expiringSoon, todayAttendance, payments] =
    await Promise.all([
      Member.countDocuments(),
      Member.countDocuments({ status: "active" }),
      Member.countDocuments({ expiryDate: { $gte: now, $lte: nextWeek } }),
      Attendance.countDocuments({ checkIn: { $gte: startOfDay } }),
      Payment.find({}, "amount"),
    ]);

  const totalRevenue = payments.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        totalMembers,
        activeMembers,
        expiringSoon,
        todayAttendance,
        totalRevenue,
      },
      "Dashboard summary fetched"
    )
  );
});

const exportMembersCsv = asyncHandler(async (req, res) => {
  const members = await Member.find()
    .populate("plan", "name price")
    .sort({ createdAt: -1 });

  const escapeCsv = (value) => {
    const str = String(value ?? "");
    return `"${str.replace(/"/g, '""')}"`;
  };

  const headers = ["Full Name", "Phone", "Email", "Plan", "Status", "Expiry Date"];
  const rows = members.map((m) => [
    escapeCsv(m.fullName),
    escapeCsv(m.phone),
    escapeCsv(m.email),
    escapeCsv(m.plan?.name || ""),
    escapeCsv(m.status),
    escapeCsv(m.expiryDate ? new Date(m.expiryDate).toISOString().slice(0, 10) : ""),
  ]);

  const csv = [headers.map(escapeCsv).join(","), ...rows.map((r) => r.join(","))].join(
    "\n"
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="members.csv"');
  return res.status(200).send(csv);
});

module.exports = {
  getDashboardSummary,
  exportMembersCsv,
};