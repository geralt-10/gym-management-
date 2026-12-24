const jwt = require("jsonwebtoken");
const Admin = require("../models/admin.model");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

const generateToken = (adminId) => {
  return jwt.sign({ id: adminId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

const registerAdmin = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, "Name, email, and password are required");
  }

  const existingAdmin = await Admin.findOne({ email: email.toLowerCase() });
  if (existingAdmin) {
    throw new ApiError(409, "Admin with this email already exists");
  }

  const admin = await Admin.create({ name, email, password });
  const token = generateToken(admin._id);

  res.status(201).json(
    new ApiResponse(
      201,
      {
        admin: { _id: admin._id, name: admin.name, email: admin.email },
        token,
      },
      "Admin registered successfully"
    )
  );
});

const loginAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  const admin = await Admin.findOne({ email: email.toLowerCase() });
  if (!admin) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isMatch = await admin.isPasswordCorrect(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = generateToken(admin._id);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        admin: { _id: admin._id, name: admin.name, email: admin.email },
        token,
      },
      "Login successful"
    )
  );
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, req.admin, "Admin profile fetched"));
});

module.exports = { registerAdmin, loginAdmin, getMe };