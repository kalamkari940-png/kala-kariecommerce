/**
 * Client-Side Razorpay Gateway Integration
 * Opens the authentic Razorpay checkout modal and captures customer transaction signatures.
 */

export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.error("Failed to load Razorpay SDK from https://checkout.razorpay.com/v1/checkout.js");
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

/**
 * Opens Razorpay Checkout Modal
 * @param {Object} [params]
 * @param {string} [params.key]
 * @param {string} [params.orderId]
 * @param {number} [params.amount]
 * @param {string} [params.currency]
 * @param {string} [params.name]
 * @param {string} [params.description]
 * @param {{ name?: string, email?: string, contact?: string }} [params.prefill]
 * @param {string} [params.themeColor]
 * @returns {Promise<{ razorpay_order_id: string, razorpay_payment_id: string, razorpay_signature: string }>}
 */
export async function openRazorpayCheckout({
  key,
  orderId,
  amount,
  currency = "INR",
  name = "Kalamkari Atelier",
  description = "Bespoke Couture Order",
  prefill = {},
  themeColor = "#1c2d27"
} = {}) {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error("Razorpay payment gateway SDK could not be loaded. Please verify your internet connection.");
  }

  const effectiveKey = key || import.meta.env.VITE_RAZORPAY_KEY_ID || "";

  if (!effectiveKey) {
    throw new Error("Razorpay Key ID is missing. Please ensure VITE_RAZORPAY_KEY_ID or server key is configured.");
  }

  // Validate order_id format (must start with order_ and not be a mock order id)
  const validOrderId = (orderId && typeof orderId === "string" && orderId.startsWith("order_") && !orderId.startsWith("order_local_"))
    ? orderId
    : undefined;

  return new Promise((resolve, reject) => {
    let paymentCompleted = false;

    const options = {
      key: effectiveKey,
      amount: String(amount), // amount in paise
      currency,
      name,
      description,
      order_id: validOrderId,
      prefill: {
        name: prefill.name || "",
        email: prefill.email || "",
        contact: prefill.contact || ""
      },
      theme: {
        color: themeColor
      },
      modal: {
        confirm_close: true,
        ondismiss: function () {
          if (!paymentCompleted) {
            reject(new Error("Payment was cancelled. Your shopping bag is intact and no funds were deducted."));
          }
        }
      },
      handler: function (response) {
        paymentCompleted = true;
        if (!response.razorpay_payment_id) {
          reject(new Error("Payment response was missing transaction identifiers from Razorpay."));
          return;
        }
        resolve({
          razorpay_order_id: response.razorpay_order_id || orderId || "",
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature || ""
        });
      }
    };

    try {
      const rzp = new window.Razorpay(options);

      rzp.on("payment.failed", function (response) {
        paymentCompleted = true;
        const errDetail = response.error?.description || response.error?.reason || "Payment was declined by your bank/gateway.";
        reject(new Error(`Payment Failed: ${errDetail}`));
      });

      rzp.open();
    } catch (err) {
      reject(new Error(`Failed to initialize Razorpay checkout: ${err?.message || "Unknown error"}`));
    }
  });
}
