#!/usr/bin/env node

import dotenv from 'dotenv';
import Stripe from 'stripe';

// Load environment variables
dotenv.config();

console.log('🚀 Setting up Stripe products and prices...\n');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20',
});

async function createStripeProducts() {
  try {
    // Create AI Resume Builder product
    const product = await stripe.products.create({
      name: 'AI Resume Builder',
      description: 'Professional AI-powered resume builder with unlimited access',
      type: 'service',
    });

    console.log('✅ Product created:', product.id);

    // Create Lifetime Plan Price
    const lifetimePrice = await stripe.prices.create({
      product: product.id,
      unit_amount: 2900, // $29.00
      currency: 'usd',
      nickname: 'Lifetime Plan',
      metadata: {
        plan_type: 'lifetime'
      }
    });

    // Create Monthly Plan Price  
    const monthlyPrice = await stripe.prices.create({
      product: product.id,
      unit_amount: 999, // $9.99
      currency: 'usd',
      recurring: {
        interval: 'month'
      },
      nickname: 'Monthly Plan',
      metadata: {
        plan_type: 'monthly'
      }
    });

    // Create Yearly Plan Price
    const yearlyPrice = await stripe.prices.create({
      product: product.id,
      unit_amount: 9900, // $99.00
      currency: 'usd',
      recurring: {
        interval: 'year'
      },
      nickname: 'Yearly Plan',
      metadata: {
        plan_type: 'yearly'
      }
    });

    console.log('\n🎉 Successfully created all prices:');
    console.log(`Lifetime Price ID: ${lifetimePrice.id}`);
    console.log(`Monthly Price ID: ${monthlyPrice.id}`);
    console.log(`Yearly Price ID: ${yearlyPrice.id}`);

    console.log('\n📝 Update your .env file with these values:');
    console.log(`STRIPE_LIFETIME_PRICE_ID=${lifetimePrice.id}`);
    console.log(`STRIPE_MONTHLY_PRICE_ID=${monthlyPrice.id}`);
    console.log(`STRIPE_YEARLY_PRICE_ID=${yearlyPrice.id}`);

    return {
      lifetime: lifetimePrice.id,
      monthly: monthlyPrice.id,
      yearly: yearlyPrice.id
    };

  } catch (error) {
    console.error('❌ Error creating Stripe products:', error.message);
    throw error;
  }
}

createStripeProducts().catch(console.error);