const mongoose = require("mongoose");
const Payment = require("../models/payment.model");
const Member = require("../models/member.model");
const Plan = require("../models/plan.model");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

// @desc    Record a payment and extend member expiry
// @route   POST /api/v1/payments
const createPayment = asyncHandler(async (req, res) => {
  const { memberId, planId, amount, method = "cash", notes = "" } = req.body;

  if (!memberId || !planId) {
    throw new ApiError(400, "memberId and planId are required");
  }

  if (
    !mongoose.isValidObjectId(memberId) ||
    !mongoose.isValidObjectId(planId)
  ) {
    throw new ApiError(400, "Invalid memberId or planId");
  }

  const [member, plan] = await Promise.all([
    Member.findById(memberId),
    Plan.findById(planId),
  ]);

  if (!member) {
    throw new ApiError(404, "Member not found");
  }
  if (!plan) {
    throw new ApiError(404, "Plan not found");
  }

  const paidAmount = amount !== undefined ? Number(amount) : Number(plan.price);
  if (Number.isNaN(paidAmount) || paidAmount < 0) {
    throw new ApiError(400, "Invalid payment amount");
  }

  const now = new Date();
  const baseDate =
    member.expiryDate && new Date(member.expiryDate) > now
      ? new Date(member.expiryDate)
      : now;

  const newExpiryDate = new Date(baseDate);
  newExpiryDate.setDate(
    newExpiryDate.getDate() + Number(plan.durationInDays || 30)
  );

  const payment = await Payment.create({
    member: member._id,
    plan: plan._id,
    amount: paidAmount,
    method,
    notes: notes.trim(),
    paidAt: now,
  });

  member.plan = plan._id;
  member.expiryDate = newExpiryDate;
  member.status = "active";
  await member.save();

  const populatedPayment = await Payment.findById(payment._id)
    .populate("member", "fullName phone expiryDate status")
    .populate("plan", "name durationInDays price");

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        populatedPayment,
        "Payment recorded and membership extended"
      )
    );
});

// @desc    Get payments (optional ?memberId= filter)
// @route   GET /api/v1/payments
const getPayments = asyncHandler(async (req, res) => {
  const { memberId } = req.query;
  const filter = {};

  if (memberId) {
    if (!mongoose.isValidObjectId(memberId)) {
      throw new ApiError(400, "Invalid memberId");
    }
    filter.member = memberId;
  }

  const payments = await Payment.find(filter)
    .populate("member", "fullName phone status")
    .populate("plan", "name durationInDays price")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, payments, "Payments fetched successfully"));
});

module.exports = {
  createPayment,
  getPayments,
};