import mongoose from "mongoose";

const BillingHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    
    // Payment details
    paymentId: {
      type: String,
      required: true,
    },
    paymentProvider: {
      type: String,
      enum: ["stripe", "razorpay"],
      required: true,
    },
    
    // Transaction details
    amount: {
      type: Number,
      required: true, // In cents for Stripe, paise for Razorpay
    },
    currency: {
      type: String,
      required: true,
      default: "USD", // or INR for Razorpay
    },
    
    // Subscription details
    subscriptionId: {
      type: String,
      required: true,
    },
    planType: {
      type: String,
      enum: ["premium_monthly", "premium_yearly", "lifetime"],
      required: true,
    },
    
    // Status and type
    status: {
      type: String,
      enum: ["pending", "completed", "failed", "refunded"],
      required: true,
    },
    transactionType: {
      type: String,
      enum: ["subscription", "upgrade", "downgrade", "renewal"],
      required: true,
    },
    
    // Billing period
    billingPeriodStart: {
      type: Date,
      required: true,
    },
    billingPeriodEnd: {
      type: Date,
      required: true,
    },
    
    // Payment metadata
    paymentMethod: {
      type: String, // card, upi, netbanking, etc.
    },
    invoice: {
      invoiceId: String,
      invoiceUrl: String,
      downloadUrl: String,
    },
    
    // Additional details
    description: {
      type: String,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient queries
BillingHistorySchema.index({ userId: 1, createdAt: -1 });
BillingHistorySchema.index({ paymentId: 1, paymentProvider: 1 });

const BillingHistory = mongoose.model("BillingHistory", BillingHistorySchema);
export default BillingHistory;