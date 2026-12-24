const mongoose = require("mongoose");
const Attendance = require("../models/attendance.model");
const Member = require("../models/member.model");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

const checkInMember = asyncHandler(async (req, res) => {
  const memberId = req.body.memberId || req.body.member;

  if (!memberId || !mongoose.isValidObjectId(memberId)) {
    throw new ApiError(400, "Valid memberId is required");
  }

  const member = await Member.findById(memberId);
  if (!member) {
    throw new ApiError(404, "Member not found");
  }

  const openLog = await Attendance.findOne({
    member: member._id,
    checkOut: null,
  });

  if (openLog) {
    throw new ApiError(409, "Member is already checked in");
  }

  const log = await Attendance.create({
    member: member._id,
    checkIn: new Date(),
    checkOut: null,
  });

  const populated = await Attendance.findById(log._id).populate(
    "member",
    "fullName phone status"
  );

  return res
    .status(201)
    .json(new ApiResponse(201, populated, "Checked in successfully"));
});

const checkOutMember = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid attendance log ID");
  }

  const log = await Attendance.findById(id);
  if (!log) {
    throw new ApiError(404, "Attendance log not found");
  }

  if (log.checkOut) {
    throw new ApiError(400, "Already checked out");
  }

  log.checkOut = new Date();
  await log.save();

  const populated = await Attendance.findById(log._id).populate(
    "member",
    "fullName phone status"
  );

  return res
    .status(200)
    .json(new ApiResponse(200, populated, "Checked out successfully"));
});

const getAttendanceLogs = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.memberId && mongoose.isValidObjectId(req.query.memberId)) {
    filter.member = req.query.memberId;
  }

  const logs = await Attendance.find(filter)
    .populate("member", "fullName phone status")
    .sort({ checkIn: -1 })
    .limit(100);

  return res
    .status(200)
    .json(new ApiResponse(200, logs, "Attendance logs fetched"));
});

module.exports = {
  checkInMember,
  checkOutMember,
  getAttendanceLogs,
};