const { User, validateUpdateUser } = require("../Models/User");
const asyncHandler = require("express-async-handler");
const bcrypt = require("bcryptjs");
const path = require("path");
const {
  cloudinaryUploadImage,
  cloudinaryRemoveImage,
  cloudinaryRemoveMultipleImage,
} = require("../utils/cloudinary");
const fs = require("fs");

module.exports.getFavorites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  // الحصول على العقارات التي أعجب بها المستخدم
  const properties = await Property.find({ likes: req.user.id })
    .populate("agent", "firstname lastname email phone")
    .select("-password");

  res.status(200).json(properties);
});

module.exports.addToFavorites = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;

  const property = await Property.findById(propertyId);
  if (!property) {
    return res.status(404).json({ message: "Property not found" });
  }

  // التحقق من أن المستخدم لم يضف العقار للمفضلة من قبل
  const isAlreadyLiked = property.likes.includes(req.user.id);

  if (isAlreadyLiked) {
    return res.status(400).json({ message: "Property already in favorites" });
  }

  // إضافة المستخدم لقائمة الإعجابات
  property.likes.push(req.user.id);
  await property.save();

  res.status(200).json({ message: "Property added to favorites", property });
});

module.exports.removeFromFavorites = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;

  const property = await Property.findById(propertyId);
  if (!property) {
    return res.status(404).json({ message: "Property not found" });
  }

  // إزالة المستخدم من قائمة الإعجابات
  property.likes = property.likes.filter(
    (userId) => userId.toString() !== req.user.id
  );
  await property.save();

  res
    .status(200)
    .json({ message: "Property removed from favorites", property });
});

module.exports.getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("-password");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  res.status(200).json(user);
});
/**
 *  @desc    Update User
 *  @route   /api/users/:id
 *  @method  PUT
 *  @access  private (only admin & user himself)
 */
module.exports.UpdateUserCtrl = asyncHandler(async (req, res) => {
  const { error } = validateUpdateUser(req.body);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  if (req.body.password) {
    const salt = await bcrypt.genSalt(10);
    req.body.password = await bcrypt.hash(req.body.password, salt);
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        firstname: req.body.firstname,
        lastname: req.body.lastname,
        email: req.body.email,
        password: req.body.password,
      },
    },
    { new: true }
  ).select("-password");

  res.status(200).json(updatedUser);
});
module.exports.getAllUsers = asyncHandler(async (req, res) => {
  const pagenum = req.query.pagenum;
  if (pagenum) {
    const limit = 5;
    skip = (pagenum - 1) * limit;
    const users = await User.find().skip(skip).limit(limit).select("-password");
    res.status(200).json(users);
  } else {
    const users = await User.find().select("-password");
    res.status(200).json(users);
  }
});
module.exports.getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .populate("Property")
    .select(["image title"]);
  if (user) res.status(200).json(user);
  else return res.status(404).json({ message: "user not found" });
});
module.exports.deleteUser = asyncHandler(async (req, res) => {
  let user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "user not found" });
  user = await User.findByIdAndDelete(req.params.id);
  const properties = await Property.find({ agent: user._id });
  const publicIds = properties?.map((properties) => properties.image.publicId);
  if (publicIds?.length > 0) {
    await cloudinaryRemoveMultipleImage(publicIds);
  }
  if (user.profilePhoto.publicId) {
    await cloudinaryRemoveImage(user.profilePhoto.publicId);
  }
  await Property.deleteMany({ agent: user._id });
  await Booking.deleteMany({ user: user._id });
  return res.status(200).json({ message: "here" });
});

module.exports.profilePhotoUploadCtrl = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(404).json({ message: "no file provided" });
  }
  const imagePath = path.join(__dirname, `../images/${req.file.filename}`);
  const result = await cloudinaryUploadImage(imagePath);

  const user = await User.findById(req.user.id);

  if (user.profilePhoto?.publicId !== null) {
    await cloudinaryRemoveImage(user.profilePhoto.publicId);
  }
  user.profilePhoto = {
    url: result.secure_url,
    publicId: result.public_id,
  };
  await user.save();
  res.status(200).json({
    message: "your profile photo uploaded successfully",
    profilePhoto: { url: result.secure_url, publicId: result.public_id },
  });
  fs.unlinkSync(imagePath);
});

// Get all agents
module.exports.getAllAgents = asyncHandler(async (req, res) => {
  const agents = await User.find({ role: "agent" })
    .select("-password")
    .populate({
      path: "Property",
      select: "title price image status",
    });

  // Add properties count and other stats for each agent
  const agentsWithStats = await Promise.all(
    agents.map(async (agent) => {
      // Get agent's properties
      const properties = await Property.find({ agent: agent._id });
      const propertyCount = properties.length;

      // Get booking statistics for the agent's properties
      const agentPropertyIds = properties.map((property) => property._id);
      const allBookings = await Booking.find({
        property: { $in: agentPropertyIds },
      });

      // Calculate booking stats
      const totalBookings = allBookings.length;
      const completedBookings = allBookings.filter(
        (booking) => booking.status === "completed"
      ).length;

      // Calculate success rate
      const successRate =
        totalBookings > 0 ? (completedBookings / totalBookings) * 100 : 0;

      // Get agent's reviews and calculate average rating
      const reviews = await Review.find({ agent: agent._id });
      const totalReviews = reviews.length;
      const averageRating =
        totalReviews > 0
          ? reviews.reduce((sum, review) => sum + review.rating, 0) /
            totalReviews
          : 0;

      return {
        ...agent.toObject(),
        propertiesCount: propertyCount,
        totalBookings: totalBookings,
        successRate: parseFloat(successRate.toFixed(1)),
        averageRating: parseFloat(averageRating.toFixed(1)),
        totalReviews: totalReviews,
      };
    })
  );

  res.status(200).json(agentsWithStats);
});

// Get agent by ID with properties
module.exports.getAgentById = asyncHandler(async (req, res) => {
  const agent = await User.findById(req.params.id)
    .select("-password")
    .populate({
      path: "Property",
      select: "title price image status location bedrooms bathrooms area",
    });

  if (!agent || agent.role !== "agent") {
    return res.status(404).json({ message: "Agent not found" });
  }

  res.status(200).json(agent);
});

// في نهاية ملف controllers/userController.js

// ===================================================================
// Get Public Agent Profile (Info, Properties, Reviews)
// GET /api/users/agent/:id/profile
// ===================================================================
module.exports.getAgentProfileCtrl = asyncHandler(async (req, res) => {
  const { id: agentId } = req.params;

  // 1. Get agent's basic info
  const agent = await User.findById(agentId).select("-password -isAdmin");
  if (!agent || agent.role !== "agent") {
    return res.status(404).json({ message: "Agent not found" });
  }

  // 2. Get agent's properties
  const properties = await Property.find({ agent: agentId });

  // 3. Get agent's reviews and calculate stats
  const reviews = await Review.find({ agent: agentId }).populate(
    "user",
    "firstname lastname"
  );
  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
      : 0;

  // 4. Get booking statistics for the agent's properties
  const agentPropertyIds = properties.map((property) => property._id);
  const allBookings = await Booking.find({
    property: { $in: agentPropertyIds },
  });

  // Calculate booking stats
  const totalBookings = allBookings.length;
  const completedBookings = allBookings.filter(
    (booking) => booking.status === "completed"
  ).length;
  const cancelledBookings = allBookings.filter(
    (booking) => booking.status === "cancelled"
  ).length;

  // Calculate success rate
  const successRate =
    totalBookings > 0 ? (completedBookings / totalBookings) * 100 : 0;

  res.status(200).json({
    agent: agent,
    properties: properties,
    reviews: reviews,
    stats: {
      totalProperties: properties.length,
      totalReviews: totalReviews,
      averageRating: parseFloat(averageRating.toFixed(1)),
      totalBookings: totalBookings,
      completedBookings: completedBookings,
      cancelledBookings: cancelledBookings,
      successRate: parseFloat(successRate.toFixed(1)),
    },
  });
});
