const mongoose = require("mongoose");
const Member = require("../models/member.model");
const Plan = require("../models/plan.model");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

const PLAN_PRESETS = {
  monthly: {
    name: "2k monthly",
    durationInDays: 30,
    price: 2000,
    isActive: true,
  },
  quarterly: {
    name: "5k - 3 month",
    durationInDays: 90,
    price: 5000,
    isActive: true,
  },
  yearly: {
    name: "10k yearly",
    durationInDays: 365,
    price: 10000,
    isActive: true,
  },
};

async function resolvePresetPlan(planKey = "monthly") {
  const preset = PLAN_PRESETS[planKey] || PLAN_PRESETS.monthly;
  const plan = await Plan.findOneAndUpdate(
    { name: preset.name },
    {
      $setOnInsert: {
        name: preset.name,
        durationInDays: preset.durationInDays,
        price: preset.price,
        isActive: true,
      },
    },
    { new: true, upsert: true }
  );
  return { plan, preset };
}

// @desc    Add a new gym member
// @route   POST /api/v1/members
const createMember = asyncHandler(async (req, res) => {
  const MemberModel = Member?.Member || Member;
  const PlanModel = Plan?.Plan || Plan;

  if (!MemberModel || typeof MemberModel.findOne !== "function") {
    throw new ApiError(500, "Member model export check karo");
  }
  if (!PlanModel || typeof PlanModel.findOneAndUpdate !== "function") {
    throw new ApiError(500, "Plan model export check karo");
  }

  const memberName = (req.body.name || req.body.fullName || "").trim();
  const phone = (req.body.phone || "").trim();
  const email = (req.body.email || "").trim().toLowerCase();
  const { planKey = "monthly", startDate } = req.body;

  if (!memberName || !phone) {
    throw new ApiError(400, "name and phone are required");
  }

  const existingMember = await MemberModel.findOne({ phone });
  if (existingMember) {
    throw new ApiError(409, "A member with this phone number already exists");
  }

  const joinDate = startDate ? new Date(startDate) : new Date();
  if (Number.isNaN(joinDate.getTime())) {
    throw new ApiError(400, "Invalid startDate");
  }

  const { plan, preset } = await resolvePresetPlan(planKey);

  const expiryDate = new Date(joinDate);
  expiryDate.setDate(expiryDate.getDate() + Number(preset.durationInDays || 30));

  const member = await MemberModel.create({
    name: memberName,
    phone,
    email,
    plan: plan._id,
    planLabel: preset.name,
    joinDate,
    expiryDate,
    status: "active",
  });

  const populatedMember = await MemberModel.findById(member._id).populate(
    "plan",
    "name durationInDays price"
  );

  return res
    .status(201)
    .json(new ApiResponse(201, populatedMember, "Member added successfully"));
});

// @desc    Get all members (search by name/phone, filter by status)
// @route   GET /api/v1/members
const getMembers = asyncHandler(async (req, res) => {
  const { search = "", status = "" } = req.query;
  const filter = {};

  if (status) {
    filter.status = status;
  }

  if (search.trim()) {
    const regex = new RegExp(search.trim(), "i");
    filter.$or = [{ name: regex }, { phone: regex }, { email: regex }];
  }

  const members = await Member.find(filter)
    .populate("plan", "name durationInDays price")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, members, "Members fetched successfully"));
});

// @desc    Get single member by ID
// @route   GET /api/v1/members/:id
const getMemberById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid member ID");
  }

  const member = await Member.findById(id).populate(
    "plan",
    "name durationInDays price"
  );

  if (!member) {
    throw new ApiError(404, "Member not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, member, "Member fetched successfully"));
});

// @desc    Update member profile or status
// @route   PATCH /api/v1/members/:id
const updateMember = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid member ID");
  }

  const { name, fullName, phone, email, status } = req.body;
  const updates = {};

  const nextName = name ?? fullName;
  if (nextName !== undefined) updates.name = String(nextName).trim();
  if (phone !== undefined) updates.phone = String(phone).trim();
  if (email !== undefined) updates.email = String(email).trim().toLowerCase();
  if (status !== undefined) updates.status = status;

  const updatedMember = await Member.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).populate("plan", "name durationInDays price");

  if (!updatedMember) {
    throw new ApiError(404, "Member not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, updatedMember, "Member updated successfully"));
});

// @desc    Delete a gym member
// @route   DELETE /api/v1/members/:id
const deleteMember = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid member ID");
  }

  const deleted = await Member.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, "Member not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { _id: deleted._id }, "Member deleted successfully"));
});

// @desc    Get members expiring within N days (default 7)
// @route   GET /api/v1/members/expiring
const getExpiringMembers = asyncHandler(async (req, res) => {
  const MemberModel = Member?.Member || Member;
  if (!MemberModel || typeof MemberModel.find !== "function") {
    throw new ApiError(500, "Member model export check karo (member.model.js)");
  }

  const days = Math.max(1, Number(req.query.days) || 7);
  const now = new Date();
  const cutoff = new Date();
  cutoff.setDate(now.getDate() + days);

  const members = await MemberModel.find({
    expiryDate: { $gte: now, $lte: cutoff },
  })
    .populate("plan", "name durationInDays price")
    .sort({ expiryDate: 1 });

  return res
    .status(200)
    .json(new ApiResponse(200, members, "Expiring members fetched"));
});

module.exports = {
  createMember,
  getMembers,
  getMemberById,
  updateMember,
  deleteMember,
  getExpiringMembers,
};