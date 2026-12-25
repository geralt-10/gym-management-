const mongoose = require("mongoose");
const PlanModel = require("../models/plan.model");
const asyncHandler = require("../utils/asyncHandler");
const ApiErrorModule = require("../utils/ApiError");
const ApiResponseModule = require("../utils/ApiResponse");

const Plan = PlanModel?.Plan || PlanModel;
const ApiError = ApiErrorModule?.ApiError || ApiErrorModule;
const ApiResponse = ApiResponseModule?.ApiResponse || ApiResponseModule;

// @desc    Create a new membership plan
// @route   POST /api/v1/plans
const createPlan = asyncHandler(async (req, res) => {
  const { name, durationInDays, price, description } = req.body;

  if (!name?.trim() || durationInDays === undefined || price === undefined) {
    throw new ApiError(400, "name, durationInDays, and price are required");
  }

  if (Number(durationInDays) <= 0 || Number(price) < 0) {
    throw new ApiError(
      400,
      "durationInDays must be greater than 0 and price must be 0 or more"
    );
  }

  const existingPlan = await Plan.findOne({ name: name.trim() });
  if (existingPlan) {
    throw new ApiError(409, "A plan with this name already exists");
  }

  const plan = await Plan.create({
    name: name.trim(),
    durationInDays: Number(durationInDays),
    price: Number(price),
    description: description?.trim() || "",
  });

  return res
    .status(201)
    .json(new ApiResponse(201, plan, "Plan created successfully"));
});

// @desc    Get all plans (optional ?active=true filter)
// @route   GET /api/v1/plans
const getPlans = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.active === "true") {
    filter.isActive = true;
  }

  const plans = await Plan.find(filter).sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, plans, "Plans fetched successfully"));
});

// @desc    Update a plan
// @route   PATCH /api/v1/plans/:id
const updatePlan = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid plan ID");
  }

  const { name, durationInDays, price, description } = req.body;
  const updates = {};

  if (name !== undefined) updates.name = name.trim();
  if (durationInDays !== undefined) {
    if (Number(durationInDays) <= 0) {
      throw new ApiError(400, "durationInDays must be greater than 0");
    }
    updates.durationInDays = Number(durationInDays);
  }
  if (price !== undefined) {
    if (Number(price) < 0) {
      throw new ApiError(400, "price must be 0 or more");
    }
    updates.price = Number(price);
  }
  if (description !== undefined) updates.description = description.trim();

  const updatedPlan = await Plan.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!updatedPlan) {
    throw new ApiError(404, "Plan not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, updatedPlan, "Plan updated successfully"));
});

// @desc    Toggle plan active/inactive status
// @route   PATCH /api/v1/plans/:id/toggle
const togglePlanStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid plan ID");
  }

  const plan = await Plan.findById(id);
  if (!plan) {
    throw new ApiError(404, "Plan not found");
  }

  plan.isActive = !plan.isActive;
  await plan.save();

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        plan,
        `Plan ${plan.isActive ? "activated" : "deactivated"} successfully`
      )
    );
});

module.exports = {
  createPlan,
  getPlans,
  updatePlan,
  togglePlanStatus,
};