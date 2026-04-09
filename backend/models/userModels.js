import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },

    // Subscription/plan fields
    plan: {
      type: String,
      enum: ["free", "premium", "lifetime"],
      default: "free",
      index: true,
    },
    isPremium: {
      type: Boolean,
      default: false,
    },
    premiumSince: { type: Date },
    premiumExpiresAt: { type: Date },

    // Free trial logic
    trialStarted: { type: Date, default: null },
    trialUsed: { type: Boolean, default: false },
    isOnTrial: { type: Boolean, default: false },
    trialEndsAt: { type: Date, default: null },

    // Stripe-related metadata
    stripeCustomerId: { type: String, default: null },
    stripeSubscriptionId: { type: String, default: null },
    subscriptionStatus: {
      type: String,
      enum: [
        "incomplete",
        "incomplete_expired",
        "trialing",
        "active",
        "past_due",
        "canceled",
        "unpaid",
        null,
      ],
      default: null,
    },
    subscriptionCurrentPeriodEnd: { type: Date },
    subscriptionCurrentPeriodStart: { type: Date },
    subscriptionPriceId: { type: String, default: null },

    // Razorpay-related metadata
    razorpayCustomerId: { type: String, default: null },
    razorpaySubscriptionId: { type: String, default: null },

    // Payment provider
    paymentProvider: {
      type: String,
      enum: ["stripe", "razorpay"],
      default: "stripe"
    }
  },
  {
    timestamps: true,
  }
);

// Virtual field for checking if trial is active
UserSchema.virtual('isTrialActive').get(function() {
  if (!this.isOnTrial || !this.trialEndsAt) return false;
  return new Date() < this.trialEndsAt;
});

// Method to check if user has premium access (including trial and lifetime)
UserSchema.methods.hasPremiumAccess = function() {
  return this.isPremium || this.isTrialActive || this.plan === 'lifetime';
};

// Method to start free trial
UserSchema.methods.startFreeTrial = function() {
  if (this.trialUsed) {
    throw new Error('Free trial already used');
  }
  
  const now = new Date();
  const trialEnd = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000)); // 7 days
  
  this.trialStarted = now;
  this.trialUsed = true;
  this.isOnTrial = true;
  this.trialEndsAt = trialEnd;
  
  return this.save();
};

const User = mongoose.model("User", UserSchema);
export default User;