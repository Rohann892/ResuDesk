import express from "express";
import Stripe from "stripe";
import Razorpay from "razorpay";
import crypto from "crypto";
import { protect } from "../middleware/authMiddleware.js";
import { checkoutLimiter } from "../middleware/rateLimiters.js";
import User from "../models/userModels.js";
import BillingHistory from "../models/billingModels.js";

const router = express.Router();

// Initialize payment providers with better error handling
let stripe = null;
let razorpay = null;

// Initialize Stripe only if keys are available
if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== "sk_test_123") {
  try {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2024-06-20",
    });
    console.log("✅ Stripe initialized successfully");
  } catch (error) {
    console.error("❌ Failed to initialize Stripe:", error.message);
  }
} else {
  console.log("⚠️ Stripe not initialized - missing or invalid STRIPE_SECRET_KEY");
}

// Initialize Razorpay only if keys are available  
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  try {
    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    console.log("✅ Razorpay initialized successfully");
  } catch (error) {
    console.error("❌ Failed to initialize Razorpay:", error.message);
  }
} else {
  console.log("⚠️ Razorpay not initialized - missing environment variables");
}

// SUBSCRIPTION PLANS CONFIGURATION
const SUBSCRIPTION_PLANS = {
  stripe: {
    monthly: {
      priceId: process.env.STRIPE_MONTHLY_PRICE_ID || "price_monthly_test",
      amount: 999, // $9.99
      currency: "USD",
      interval: "month"
    },
    yearly: {
      priceId: process.env.STRIPE_YEARLY_PRICE_ID || "price_yearly_test", 
      amount: 9999, // $99.99
      currency: "USD",
      interval: "year"
    },
    lifetime: {
      priceId: process.env.STRIPE_LIFETIME_PRICE_ID || "price_lifetime_test",
      amount: 2900, // $29.00
      currency: "USD",
      interval: "one_time"
    }
  },
  razorpay: {
    monthly: {
      planId: process.env.RAZORPAY_MONTHLY_PLAN_ID || "plan_monthly_test",
      amount: 79900, // ₹799
      currency: "INR",
      interval: "monthly"
    },
    yearly: {
      planId: process.env.RAZORPAY_YEARLY_PLAN_ID || "plan_yearly_test",
      amount: 799900, // ₹7999
      currency: "INR", 
      interval: "yearly"
    },
    lifetime: {
      amount: 229000, // ₹2290 (approximately $29)
      currency: "INR",
      interval: "one_time"
    }
  }
};

// ============== STRIPE ROUTES ==============

// POST /api/billing/stripe/checkout
router.post("/stripe/checkout", protect, checkoutLimiter, async (req, res) => {
  try {
    const { planType = "monthly", successUrl, cancelUrl } = req.body;
    const user = req.user;

    console.log(`[Stripe Checkout] User: ${user._id}, Plan: ${planType}`);
    console.log(`[Stripe Checkout] Stripe Instance: ${stripe ? 'Available' : 'Not Available'}`);
    
    // Check if Stripe is properly initialized
    if (!stripe) {
      console.log("❌ Stripe not available, returning error");
      return res.status(500).json({ 
        message: "Stripe payment is currently unavailable. Please try Razorpay payment instead.",
        suggestedProvider: "razorpay"
      });
    }
    
    if (!SUBSCRIPTION_PLANS.stripe[planType]) {
      return res.status(400).json({ message: "Invalid plan type" });
    }

    const plan = SUBSCRIPTION_PLANS.stripe[planType];
    console.log(`[Stripe Checkout] Plan details:`, plan);

    // Create or retrieve Stripe customer
    let stripeCustomer;
    if (user.stripeCustomerId) {
      try {
        stripeCustomer = await stripe.customers.retrieve(user.stripeCustomerId);
      } catch (error) {
        console.log("Creating new Stripe customer after retrieval failed");
        stripeCustomer = null;
      }
    }

    if (!stripeCustomer) {
      stripeCustomer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: { userId: user._id.toString() }
      });

      // Update user with Stripe customer ID
      await User.findByIdAndUpdate(user._id, { 
        stripeCustomerId: stripeCustomer.id,
        paymentProvider: "stripe"
      });
    }

    const sessionConfig = {
      customer: stripeCustomer.id,
      payment_method_types: ["card"],
      line_items: [{
        price: plan.priceId,
        quantity: 1,
      }],
      success_url: successUrl || `${process.env.FRONTEND_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/billing/cancel`,
      metadata: {
        userId: user._id.toString(),
        planType,
        provider: "stripe"
      }
    };

    // Set mode based on plan type
    if (planType === "lifetime") {
      sessionConfig.mode = "payment";
    } else {
      sessionConfig.mode = "subscription";
      sessionConfig.trial_period_days = user.trialUsed ? 0 : 7; // 7-day trial for new users
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    return res.status(200).json({ 
      url: session.url, 
      sessionId: session.id,
      provider: "stripe"
    });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return res.status(500).json({ 
      message: "Failed to create checkout session", 
      error: err.message 
    });
  }
});

// POST /api/billing/stripe/webhook
router.post("/stripe/webhook", express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error("Stripe webhook secret not configured");
    return res.status(400).send("Webhook secret not configured");
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    await handleStripeWebhook(event);
    res.json({ received: true });
  } catch (err) {
    console.error("Error handling stripe webhook:", err);
    res.status(500).json({ error: "Webhook handling failed" });
  }
});

// ============== RAZORPAY ROUTES ==============

// GET /api/billing/razorpay/config - Debug endpoint to check configuration
router.get("/razorpay/config", protect, async (req, res) => {
  try {
    console.log("[Razorpay Config Check] Environment variables check:");
    console.log("RAZORPAY_KEY_ID:", process.env.RAZORPAY_KEY_ID ? 'SET' : 'NOT SET');
    console.log("RAZORPAY_KEY_SECRET:", process.env.RAZORPAY_KEY_SECRET ? 'SET' : 'NOT SET');
    console.log("NODE_ENV:", process.env.NODE_ENV);

    const config = {
      keyIdPresent: !!process.env.RAZORPAY_KEY_ID,
      keySecretPresent: !!process.env.RAZORPAY_KEY_SECRET,
      environment: process.env.NODE_ENV,
      razorpayInstanceCreated: !!razorpay,
      stripeInstanceCreated: !!stripe,
      subscriptionPlansLoaded: !!SUBSCRIPTION_PLANS?.razorpay,
      stripeKeyPresent: !!process.env.STRIPE_SECRET_KEY
    };

    if (process.env.NODE_ENV === 'development') {
      config.keyIdValue = process.env.RAZORPAY_KEY_ID;
      config.keySecretPreview = process.env.RAZORPAY_KEY_SECRET ? 
        process.env.RAZORPAY_KEY_SECRET.substring(0, 10) + '...' : 'NOT SET';
    }

    res.json(config);
  } catch (error) {
    console.error("Config check error:", error);
    res.status(500).json({ 
      error: "Config check failed", 
      message: error.message 
    });
  }
});

// POST /api/billing/razorpay/checkout
router.post("/razorpay/checkout", protect, checkoutLimiter, async (req, res) => {
  try {
    const { planType = "monthly" } = req.body;
    const user = req.user;

    console.log(`[Razorpay Checkout] User: ${user._id}, Plan: ${planType}`);
    console.log(`[Razorpay Checkout] Razorpay Instance: ${razorpay ? 'Available' : 'Not Available'}`);

    // Check if Razorpay is properly initialized
    if (!razorpay) {
      console.log("❌ Razorpay not available, missing environment variables");
      return res.status(500).json({ 
        message: "Razorpay payment is currently unavailable. Please ensure environment variables are configured.",
        details: {
          keyIdPresent: !!process.env.RAZORPAY_KEY_ID,
          keySecretPresent: !!process.env.RAZORPAY_KEY_SECRET
        }
      });
    }

    if (!SUBSCRIPTION_PLANS.razorpay[planType]) {
      return res.status(400).json({ message: "Invalid plan type" });
    }

    const plan = SUBSCRIPTION_PLANS.razorpay[planType];

    // Create Razorpay customer if doesn't exist
    let razorpayCustomer;
    if (user.razorpayCustomerId) {
      try {
        razorpayCustomer = await razorpay.customers.fetch(user.razorpayCustomerId);
      } catch (error) {
        console.log("Creating new Razorpay customer");
        razorpayCustomer = null;
      }
    }

    if (!razorpayCustomer) {
      try {
        razorpayCustomer = await razorpay.customers.create({
          name: user.name,
          email: user.email,
          contact: user.phone || '',
        });

        await User.findByIdAndUpdate(user._id, { 
          razorpayCustomerId: razorpayCustomer.id,
          paymentProvider: "razorpay"
        });
      } catch (customerError) {
        // If customer already exists with this email, find the existing customer
        if (customerError.error && customerError.error.description && 
            customerError.error.description.includes('Customer already exists')) {
          console.log("Customer exists, fetching existing customer details");
          
          // For lifetime orders, we don't need a customer ID, so we can proceed without it
          if (planType === "lifetime") {
            console.log("Proceeding with lifetime order without customer");
            razorpayCustomer = null;
          } else {
            // For subscriptions, we need to handle this differently
            throw new Error("Customer already exists. Please contact support.");
          }
        } else {
          throw customerError;
        }
      }
    }

    // Handle lifetime payment differently
    if (planType === "lifetime") {
      console.log("Creating Razorpay order for lifetime plan:", {
        amount: plan.amount,
        currency: plan.currency,
        userId: user._id
      });

      const order = await razorpay.orders.create({
        amount: plan.amount,
        currency: plan.currency,
        receipt: `lt_${user._id.toString().slice(-8)}_${Date.now().toString().slice(-6)}`,
        notes: {
          userId: user._id.toString(),
          planType: "lifetime",
          provider: "razorpay"
        }
      });

      console.log("Razorpay order created successfully:", order.id);

      return res.status(200).json({
        orderId: order.id,
        planType,
        amount: plan.amount,
        currency: plan.currency,
        provider: "razorpay",
        key: process.env.RAZORPAY_KEY_ID,
        userEmail: user.email,
        userName: user.name
      });
    }

    // Create subscription for recurring plans
    const subscription = await razorpay.subscriptions.create({
      plan_id: plan.planId,
      customer_id: razorpayCustomer.id,
      quantity: 1,
      total_count: planType === "yearly" ? 12 : 1,
      addons: [],
      notes: {
        userId: user._id.toString(),
        planType,
        provider: "razorpay"
      }
    });

    return res.status(200).json({
      subscriptionId: subscription.id,
      planType,
      amount: plan.amount,
      currency: plan.currency,
      provider: "razorpay",
      key: process.env.RAZORPAY_KEY_ID
    });
  } catch (err) {
    console.error("Razorpay checkout error:", err);
    console.error("Error details:", {
      message: err.message,
      stack: err.stack,
      statusCode: err.statusCode,
      error: err.error
    });
    
    return res.status(500).json({ 
      message: "Failed to create subscription", 
      error: err.message,
      details: process.env.NODE_ENV === 'development' ? {
        statusCode: err.statusCode,
        description: err.error?.description || 'No description available'
      } : undefined
    });
  }
});

// POST /api/billing/razorpay/webhook
router.post("/razorpay/webhook", async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const receivedSignature = req.headers['x-razorpay-signature'];

  if (!webhookSecret) {
    return res.status(400).send("Webhook secret not configured");
  }

  const body = JSON.stringify(req.body);
  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(body)
    .digest('hex');

  if (receivedSignature !== expectedSignature) {
    return res.status(400).send("Invalid signature");
  }

  try {
    await handleRazorpayWebhook(req.body);
    res.json({ status: 'success' });
  } catch (err) {
    console.error("Error handling razorpay webhook:", err);
    res.status(500).json({ error: "Webhook handling failed" });
  }
});

// POST /api/billing/razorpay/verify
router.post("/razorpay/verify", protect, async (req, res) => {
  try {
    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature,
      planType 
    } = req.body;

    console.log(`[Razorpay Verify] Order ID: ${razorpay_order_id}`);
    console.log(`[Razorpay Verify] Payment ID: ${razorpay_payment_id}`);
    console.log(`[Razorpay Verify] Signature: ${razorpay_signature}`);
    console.log(`[Razorpay Verify] Plan Type: ${planType}`);

    // Verify payment signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest("hex");

    console.log(`[Razorpay Verify] Expected Signature: ${expectedSignature}`);
    console.log(`[Razorpay Verify] Received Signature: ${razorpay_signature}`);

    if (expectedSignature !== razorpay_signature) {
      console.error(`[Razorpay Verify] Signature mismatch! Expected: ${expectedSignature}, Got: ${razorpay_signature}`);
      return res.status(400).json({ message: "Payment verification failed" });
    }

    // Fetch payment details to confirm (with error handling for test scenarios)
    let payment = null;
    let paymentAmount = null;
    let paymentCurrency = 'INR';

    try {
      payment = await razorpay.payments.fetch(razorpay_payment_id);
      console.log(`[Razorpay Verify] Payment Status: ${payment.status}`);
      
      if (payment.status !== 'captured' && payment.status !== 'authorized') {
        console.error(`[Razorpay Verify] Payment not captured/authorized. Status: ${payment.status}`);
        return res.status(400).json({ 
          message: "Payment not captured", 
          status: payment.status 
        });
      }

      paymentAmount = payment.amount;
      paymentCurrency = payment.currency.toUpperCase();
      
    } catch (fetchError) {
      console.warn(`[Razorpay Verify] Could not fetch payment details: ${fetchError.message}`);
      console.log(`[Razorpay Verify] This might be a test payment - proceeding with verification based on signature`);
      
      // For test scenarios, use default values
      const planInfo = SUBSCRIPTION_PLANS.razorpay[planType];
      paymentAmount = planInfo ? planInfo.amount : 22900;
      paymentCurrency = 'INR';
    }

    const user = await User.findById(req.user._id);

    // Update user to lifetime plan
    if (planType === 'lifetime') {
      console.log(`[Razorpay Verify] Upgrading user ${user.email} to lifetime plan`);
      
      await User.findByIdAndUpdate(user._id, {
        plan: 'lifetime',
        isPremium: true,
        premiumSince: new Date(),
        paymentProvider: 'razorpay'
      });

      // Create billing history record
      await BillingHistory.create({
        userId: user._id,
        paymentId: razorpay_payment_id,
        paymentProvider: 'razorpay',
        amount: paymentAmount,
        currency: paymentCurrency,
        subscriptionId: razorpay_order_id,
        planType: 'lifetime',
        status: 'completed',
        transactionType: 'subscription',
        billingPeriodStart: new Date(),
        billingPeriodEnd: new Date('2099-12-31'), // Lifetime
        paymentMethod: payment?.method || 'razorpay',
        description: 'Lifetime Plan Purchase'
      });

      console.log(`[Razorpay Verify] Lifetime plan activated successfully for user ${user.email}`);

      return res.status(200).json({
        message: "Lifetime plan activated successfully",
        plan: "lifetime",
        isPremium: true,
        user: {
          email: user.email,
          plan: 'lifetime',
          isPremium: true
        }
      });
    }

    res.status(400).json({ message: "Invalid plan type" });
  } catch (err) {
    console.error("Razorpay verification error:", err);
    return res.status(500).json({ 
      message: "Payment verification failed", 
      error: err.message 
    });
  }
});

// ============== SUBSCRIPTION MANAGEMENT ==============

// POST /api/billing/start-trial
router.post("/start-trial", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (user.trialUsed) {
      return res.status(400).json({ 
        message: "Free trial already used",
        trialUsed: true
      });
    }

    if (user.isPremium) {
      return res.status(400).json({ 
        message: "Already have premium access"
      });
    }

    await user.startFreeTrial();

    res.status(200).json({
      message: "7-day free trial started successfully",
      trialEndsAt: user.trialEndsAt,
      isOnTrial: true
    });
  } catch (err) {
    console.error("Start trial error:", err);
    res.status(500).json({ 
      message: "Failed to start trial", 
      error: err.message 
    });
  }
});

// GET /api/billing/subscription
router.get("/subscription", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    const subscriptionInfo = {
      plan: user.plan,
      isPremium: user.isPremium,
      subscriptionStatus: user.subscriptionStatus,
      currentPeriodEnd: user.subscriptionCurrentPeriodEnd,
      currentPeriodStart: user.subscriptionCurrentPeriodStart,
      paymentProvider: user.paymentProvider,
      
      // Trial info
      isOnTrial: user.isOnTrial,
      trialUsed: user.trialUsed,
      trialEndsAt: user.trialEndsAt,
      isTrialActive: user.isTrialActive,
      canStartTrial: !user.trialUsed && !user.isPremium,
      
      // Access status
      hasPremiumAccess: user.hasPremiumAccess(),
      
      // Days left calculation
      daysLeft: user.subscriptionCurrentPeriodEnd 
        ? Math.ceil((user.subscriptionCurrentPeriodEnd - new Date()) / (1000 * 60 * 60 * 24))
        : 0,
      trialDaysLeft: user.isTrialActive
        ? Math.ceil((user.trialEndsAt - new Date()) / (1000 * 60 * 60 * 24))
        : 0
    };

    res.status(200).json(subscriptionInfo);
  } catch (err) {
    console.error("Get subscription error:", err);
    res.status(500).json({ 
      message: "Failed to get subscription info", 
      error: err.message 
    });
  }
});

// POST /api/billing/cancel
router.post("/cancel", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user.stripeSubscriptionId && !user.razorpaySubscriptionId) {
      return res.status(400).json({ 
        message: "No active subscription found" 
      });
    }

    if (user.paymentProvider === "stripe" && user.stripeSubscriptionId) {
      await stripe.subscriptions.update(user.stripeSubscriptionId, {
        cancel_at_period_end: true
      });
    } else if (user.paymentProvider === "razorpay" && user.razorpaySubscriptionId) {
      await razorpay.subscriptions.cancel(user.razorpaySubscriptionId, false);
    }

    // Update user status
    await User.findByIdAndUpdate(user._id, {
      subscriptionStatus: "canceled"
    });

    res.status(200).json({ 
      message: "Subscription cancelled successfully",
      willEndAt: user.subscriptionCurrentPeriodEnd
    });
  } catch (err) {
    console.error("Cancel subscription error:", err);
    res.status(500).json({ 
      message: "Failed to cancel subscription", 
      error: err.message 
    });
  }
});

// GET /api/billing/history
router.get("/history", protect, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const billingHistory = await BillingHistory.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await BillingHistory.countDocuments({ userId: req.user._id });

    res.status(200).json({
      history: billingHistory,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error("Get billing history error:", err);
    res.status(500).json({ 
      message: "Failed to get billing history", 
      error: err.message 
    });
  }
});

// ============== WEBHOOK HANDLERS ==============

async function handleStripeWebhook(event) {
  const { type, data } = event;
  const object = data.object;

  console.log(`Handling Stripe webhook: ${type}`);

  switch (type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
      await handleStripeSubscriptionUpdate(object);
      break;
    
    case 'customer.subscription.deleted':
      await handleStripeSubscriptionCancelled(object);
      break;
    
    case 'checkout.session.completed':
      await handleStripeCheckoutCompleted(object);
      break;
    
    case 'invoice.payment_succeeded':
      await handleStripePaymentSucceeded(object);
      break;
    
    case 'invoice.payment_failed':
      await handleStripePaymentFailed(object);
      break;
    
    default:
      console.log(`Unhandled Stripe event type: ${type}`);
  }
}

async function handleStripeSubscriptionUpdate(subscription) {
  try {
    const user = await User.findOne({ stripeCustomerId: subscription.customer });
    if (!user) {
      console.error("User not found for Stripe customer:", subscription.customer);
      return;
    }

    const updates = {
      stripeSubscriptionId: subscription.id,
      subscriptionStatus: subscription.status,
      subscriptionCurrentPeriodStart: new Date(subscription.current_period_start * 1000),
      subscriptionCurrentPeriodEnd: new Date(subscription.current_period_end * 1000),
      subscriptionPriceId: subscription.items.data[0]?.price.id
    };

    // Handle premium status
    if (subscription.status === 'active' || subscription.status === 'trialing') {
      updates.isPremium = true;
      updates.plan = 'premium';
      updates.premiumSince = updates.premiumSince || new Date();
      
      // End trial if subscription is active
      if (subscription.status === 'active' && user.isOnTrial) {
        updates.isOnTrial = false;
      }
    } else {
      updates.isPremium = false;
      updates.plan = 'free';
    }

    await User.findByIdAndUpdate(user._id, updates);
  } catch (err) {
    console.error("Error handling stripe subscription update:", err);
  }
}

async function handleStripeSubscriptionCancelled(subscription) {
  try {
    const user = await User.findOne({ stripeSubscriptionId: subscription.id });
    if (!user) return;

    await User.findByIdAndUpdate(user._id, {
      isPremium: false,
      plan: 'free',
      subscriptionStatus: 'canceled',
      stripeSubscriptionId: null
    });
  } catch (err) {
    console.error("Error handling stripe subscription cancelled:", err);
  }
}

async function handleStripeCheckoutCompleted(session) {
  try {
    const user = await User.findOne({ stripeCustomerId: session.customer });
    if (!user) {
      console.error("User not found for Stripe customer:", session.customer);
      return;
    }

    // Handle lifetime payment
    if (session.mode === 'payment' && session.metadata?.planType === 'lifetime') {
      await User.findByIdAndUpdate(user._id, {
        plan: 'lifetime',
        isPremium: true,
        premiumSince: new Date(),
        paymentProvider: 'stripe'
      });

      // Create billing history record
      await BillingHistory.create({
        userId: user._id,
        paymentId: session.payment_intent,
        paymentProvider: 'stripe',
        amount: session.amount_total,
        currency: session.currency.toUpperCase(),
        subscriptionId: session.id,
        planType: 'lifetime',
        status: 'completed',
        transactionType: 'subscription',
        billingPeriodStart: new Date(),
        billingPeriodEnd: new Date('2099-12-31'), // Lifetime
        paymentMethod: 'card',
        description: 'Lifetime Plan Purchase'
      });

      console.log(`Lifetime plan activated for user: ${user._id}`);
    }
  } catch (err) {
    console.error("Error handling stripe checkout completed:", err);
  }
}

async function handleStripePaymentSucceeded(invoice) {
  try {
    const user = await User.findOne({ stripeCustomerId: invoice.customer });
    if (!user) return;

    // Create billing history record
    await BillingHistory.create({
      userId: user._id,
      paymentId: invoice.payment_intent,
      paymentProvider: 'stripe',
      amount: invoice.amount_paid,
      currency: invoice.currency.toUpperCase(),
      subscriptionId: invoice.subscription,
      planType: invoice.lines.data[0]?.price?.recurring?.interval === 'year' ? 'premium_yearly' : 'premium_monthly',
      status: 'completed',
      transactionType: 'subscription',
      billingPeriodStart: new Date(invoice.lines.data[0]?.period?.start * 1000),
      billingPeriodEnd: new Date(invoice.lines.data[0]?.period?.end * 1000),
      paymentMethod: 'card',
      invoice: {
        invoiceId: invoice.id,
        invoiceUrl: invoice.hosted_invoice_url,
        downloadUrl: invoice.invoice_pdf
      },
      description: `Premium subscription - ${invoice.lines.data[0]?.description}`
    });
  } catch (err) {
    console.error("Error handling stripe payment succeeded:", err);
  }
}

async function handleStripePaymentFailed(invoice) {
  try {
    const user = await User.findOne({ stripeCustomerId: invoice.customer });
    if (!user) return;

    await BillingHistory.create({
      userId: user._id,
      paymentId: invoice.payment_intent,
      paymentProvider: 'stripe',
      amount: invoice.amount_due,
      currency: invoice.currency.toUpperCase(),
      subscriptionId: invoice.subscription,
      planType: invoice.lines.data[0]?.price?.recurring?.interval === 'year' ? 'premium_yearly' : 'premium_monthly',
      status: 'failed',
      transactionType: 'subscription',
      billingPeriodStart: new Date(invoice.lines.data[0]?.period?.start * 1000),
      billingPeriodEnd: new Date(invoice.lines.data[0]?.period?.end * 1000),
      description: `Failed payment - ${invoice.lines.data[0]?.description}`
    });
  } catch (err) {
    console.error("Error handling stripe payment failed:", err);
  }
}

async function handleRazorpayWebhook(payload) {
  const { event, contains, payload: data } = payload;
  
  console.log(`Handling Razorpay webhook: ${event}`);
  
  switch (event) {
    case 'subscription.activated':
    case 'subscription.updated':
      if (contains.includes('subscription')) {
        await handleRazorpaySubscriptionUpdate(data.subscription.entity);
      }
      break;
      
    case 'subscription.cancelled':
      if (contains.includes('subscription')) {
        await handleRazorpaySubscriptionCancelled(data.subscription.entity);
      }
      break;
      
    case 'payment.captured':
      if (contains.includes('payment')) {
        await handleRazorpayPaymentSuccess(data.payment.entity);
      }
      break;
      
    case 'payment.failed':
      if (contains.includes('payment')) {
        await handleRazorpayPaymentFailed(data.payment.entity);
      }
      break;
      
    default:
      console.log(`Unhandled Razorpay event: ${event}`);
  }
}

async function handleRazorpaySubscriptionUpdate(subscription) {
  try {
    const user = await User.findOne({ razorpayCustomerId: subscription.customer_id });
    if (!user) return;

    const updates = {
      razorpaySubscriptionId: subscription.id,
      subscriptionStatus: subscription.status,
      subscriptionCurrentPeriodStart: new Date(subscription.current_start * 1000),
      subscriptionCurrentPeriodEnd: new Date(subscription.current_end * 1000)
    };

    if (subscription.status === 'active') {
      updates.isPremium = true;
      updates.plan = 'premium';
      updates.premiumSince = updates.premiumSince || new Date();
    }

    await User.findByIdAndUpdate(user._id, updates);
  } catch (err) {
    console.error("Error handling razorpay subscription update:", err);
  }
}

async function handleRazorpaySubscriptionCancelled(subscription) {
  try {
    const user = await User.findOne({ razorpaySubscriptionId: subscription.id });
    if (!user) return;

    await User.findByIdAndUpdate(user._id, {
      isPremium: false,
      plan: 'free',
      subscriptionStatus: 'canceled',
      razorpaySubscriptionId: null
    });
  } catch (err) {
    console.error("Error handling razorpay subscription cancelled:", err);
  }
}

async function handleRazorpayPaymentSuccess(payment) {
  try {
    console.log("Razorpay payment succeeded:", payment.id);
    
    // Check if this is a lifetime payment by looking at the order notes
    const order = await razorpay.orders.fetch(payment.order_id);
    
    if (order.notes && order.notes.planType === 'lifetime' && order.notes.userId) {
      console.log("Processing lifetime payment for user:", order.notes.userId);
      
      const user = await User.findById(order.notes.userId);
      if (!user) {
        console.error("User not found for lifetime payment:", order.notes.userId);
        return;
      }

      // Update user to lifetime plan
      await User.findByIdAndUpdate(user._id, {
        plan: 'lifetime',
        isPremium: true,
        premiumSince: new Date(),
        paymentProvider: 'razorpay'
      });

      // Create billing history record
      await BillingHistory.create({
        userId: user._id,
        paymentId: payment.id,
        paymentProvider: 'razorpay',
        amount: payment.amount,
        currency: payment.currency.toUpperCase(),
        subscriptionId: payment.order_id,
        planType: 'lifetime',
        status: 'completed',
        transactionType: 'subscription',
        billingPeriodStart: new Date(),
        billingPeriodEnd: new Date('2099-12-31'), // Lifetime
        paymentMethod: payment.method,
        description: 'Lifetime Plan Purchase (Webhook)'
      });

      console.log(`Lifetime plan activated for user ${user.email} via webhook`);
    }
    
  } catch (err) {
    console.error("Error handling razorpay payment success:", err);
  }
}

async function handleRazorpayPaymentFailed(payment) {
  try {
    // Implementation for Razorpay payment failure
    console.log("Razorpay payment failed:", payment.id);
  } catch (err) {
    console.error("Error handling razorpay payment failed:", err);
  }
}

export default router;