import Stripe from "stripe";

let stripe: Stripe | null = null;

if (process.env.STRIPE_SECRET_KEY?.startsWith("sk_")) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
}

export function stripeAvailable() {
  return stripe !== null;
}

export async function createPaymentIntent(amountKurus: number, email: string, orderId: string) {
  if (!stripe) {
    return {
      mock: true as const,
      clientSecret: `mock_secret_${orderId}`,
      id: `pi_mock_${orderId}`,
    };
  }
  const amountTl = Math.round(amountKurus / 100);
  const pi = await stripe.paymentIntents.create({
    amount: amountTl,
    currency: "try",
    receipt_email: email,
    metadata: { orderId },
    automatic_payment_methods: { enabled: true, allow_redirects: "never" },
  });
  return { mock: false as const, clientSecret: pi.client_secret ?? "", id: pi.id };
}

export function getStripe() {
  return stripe;
}
