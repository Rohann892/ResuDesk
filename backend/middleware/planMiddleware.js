import Resume from "../models/resumeModels.js";
import User from "../models/userModels.js";

// Enforce plan limits: Free -> max 1 resume; Premium/Trial -> unlimited
export const enforcePlanLimits = async (req, res, next) => {
  try {
    const user = req.user; // set by auth middleware
    if (!user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    // Get fresh user data to check trial status
    const freshUser = await User.findById(user._id);
    if (!freshUser) {
      return res.status(401).json({ message: "User not found" });
    }

    // Check if user has premium access (including active trial and lifetime)
    if (freshUser.hasPremiumAccess() || freshUser.plan === "premium" || freshUser.plan === "lifetime" || freshUser.isPremium === true) {
      return next();
    }

    // Check if trial has expired
    if (freshUser.isOnTrial && freshUser.trialEndsAt && new Date() > freshUser.trialEndsAt) {
      // Trial expired - update user status
      freshUser.isOnTrial = false;
      await freshUser.save();
    }

    // Free plan: allow only 3 resumes
    const count = await Resume.countDocuments({ userId: user._id });
    if (count >= 3) {
      return res.status(403).json({
        message: "Free plan limit reached. You have created 3 resumes. Upgrade to Lifetime plan for $29 to create unlimited resumes.",
        limit: 3,
        current: count,
        plan: freshUser.plan || "free",
        canStartTrial: !freshUser.trialUsed,
        trialDaysLeft: freshUser.isTrialActive ? Math.ceil((freshUser.trialEndsAt - new Date()) / (1000 * 60 * 60 * 24)) : 0,
        shouldRedirectToPayment: true
      });
    }

    return next();
  } catch (err) {
    console.error("Plan enforcement error:", err);
    return res.status(500).json({ message: "Failed to enforce plan limits", error: err.message });
  }
};

// Middleware to check premium access (including trial)
export const requiresPremium = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    // Get fresh user data
    const freshUser = await User.findById(user._id);
    if (!freshUser) {
      return res.status(401).json({ message: "User not found" });
    }

    // Check if user has premium access
    if (freshUser.hasPremiumAccess() || freshUser.plan === "premium" || freshUser.plan === "lifetime" || freshUser.isPremium === true) {
      return next();
    }

    return res.status(403).json({
      message: "Premium access required. Start your free trial or upgrade to Premium.",
      plan: freshUser.plan || "free",
      canStartTrial: !freshUser.trialUsed,
      trialDaysLeft: freshUser.isTrialActive ? Math.ceil((freshUser.trialEndsAt - new Date()) / (1000 * 60 * 60 * 24)) : 0
    });
  } catch (err) {
    console.error("Premium access check error:", err);
    return res.status(500).json({ message: "Failed to check premium access", error: err.message });
  }
};