
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
): Response {
  return Response.json(body, {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export default {
  fetch: withSupabase(
    { auth: ["user", "publishable"] },
    async (req, ctx) => {
      if (req.method !== "POST") {
        return jsonResponse(
          { success: false, message: "Method not allowed." },
          405,
        );
      }

      const secret = Deno.env.get("PAYSTACK_TEST_SECRET_KEY");

      if (!secret) {
        console.error("PAYSTACK_TEST_SECRET_KEY is missing.");

        return jsonResponse(
          { success: false, message: "Payment service is not configured." },
          500,
        );
      }

      try {
        const body = await req.json();
        const reference = body.reference;

        if (
          typeof reference !== "string" ||
          !/^YM_[a-fA-F0-9]{32}$/.test(reference)
        ) {
          return jsonResponse(
            { success: false, message: "Invalid payment reference." },
            400,
          );
        }

        const db = ctx.supabaseAdmin;
        const isRegistered = ctx.authMode === "user";
        const userId = ctx.userClaims?.id;

        // Find the payment record created during checkout.
        const { data: payment, error: paymentError } = await db
          .from("store_payments")
          .select("*")
          .eq("provider", "paystack")
          .eq("provider_reference", reference)
          .maybeSingle();

        if (paymentError) throw paymentError;

        if (!payment) {
          return jsonResponse(
            { success: false, message: "Payment record not found." },
            404,
          );
        }

        // Load the associated order and customer.
        const { data: order, error: orderError } = await db
          .from("store_orders")
          .select("*")
          .eq("id", payment.order_id)
          .maybeSingle();

        if (orderError) throw orderError;

        if (!order) {
          return jsonResponse(
            { success: false, message: "Order not found." },
            404,
          );
        }

        const { data: customer, error: customerError } = await db
          .from("store_customers")
          .select("id, user_id, email, customer_type")
          .eq("id", order.customer_id)
          .maybeSingle();

        if (customerError) throw customerError;

        if (!customer) {
          return jsonResponse(
            { success: false, message: "Customer record not found." },
            404,
          );
        }

        // A logged-in customer may only verify their own registered order.
        if (isRegistered) {
          if (
            !userId ||
            customer.customer_type !== "registered" ||
            customer.user_id !== userId
          ) {
            return jsonResponse(
              { success: false, message: "You are not authorized to verify this order." },
              403,
            );
          }
        } else if (
          customer.customer_type !== "guest" ||
          customer.user_id !== null
        ) {
          return jsonResponse(
            { success: false, message: "Please sign in to verify this order." },
            403,
          );
        }

        // Verify the transaction directly with Paystack.
        const paystackResponse = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${secret}`,
              "Content-Type": "application/json",
            },
          },
        );

        const paystackResult = await paystackResponse.json();

        if (
          !paystackResponse.ok ||
          paystackResult.status !== true ||
          !paystackResult.data
        ) {
          console.error(
            "Paystack verification request failed:",
            paystackResult.message ?? "Unknown Paystack error.",
          );

          return jsonResponse(
            { success: false, message: "Unable to verify payment with Paystack." },
            502,
          );
        }

        const transaction = paystackResult.data;

        if (transaction.reference !== reference) {
          return jsonResponse(
            { success: false, message: "Payment reference does not match." },
            400,
          );
        }

        if (transaction.status !== "success") {
          return jsonResponse(
            {
              success: false,
              payment_status: transaction.status,
              message: "Paystack has not confirmed a successful payment.",
            },
            409,
          );
        }

        const expectedAmount = Math.round(Number(payment.amount) * 100);
        const orderAmount = Math.round(Number(order.total_amount) * 100);
        const paidAmount = Number(transaction.amount);
        const expectedCurrency = String(payment.currency).toUpperCase();

        if (
          !Number.isSafeInteger(expectedAmount) ||
          expectedAmount <= 0 ||
          paidAmount !== expectedAmount ||
          orderAmount !== expectedAmount
        ) {
          console.error("Payment amount mismatch.", {
            reference,
            expectedAmount,
            orderAmount,
            paidAmount,
          });

          return jsonResponse(
            { success: false, message: "Payment amount does not match the order." },
            400,
          );
        }

        if (
          String(transaction.currency).toUpperCase() !== expectedCurrency ||
          String(order.currency).toUpperCase() !== expectedCurrency
        ) {
          return jsonResponse(
            { success: false, message: "Payment currency does not match the order." },
            400,
          );
        }

        // Load the purchased items.
        const { data: items, error: itemsError } = await db
          .from("store_order_items")
          .select("*")
          .eq("order_id", order.id);

        if (itemsError) throw itemsError;

        if (!items || items.length === 0) {
          throw new Error("The order has no purchased items.");
        }

        const now = new Date();
        const nowIso = now.toISOString();
        const entitlements = [];

        // Build the licence entitlements from the saved order items.
        for (const item of items) {
          if (!item.licence_type_id) {
            throw new Error(
              `Missing licence type for order item ${item.id}.`,
            );
          }

          const { data: licence, error: licenceError } = await db
            .from("store_licence_types")
            .select(
              "id, name, duration_days, is_permanent, is_custom",
            )
            .eq("id", item.licence_type_id)
            .maybeSingle();

          if (licenceError) throw licenceError;

          if (!licence) {
            throw new Error(
              `Licence type not found for order item ${item.id}.`,
            );
          }

          let expiresAt: string | null = null;

          if (!licence.is_permanent && !licence.is_custom) {
            const days = Number(licence.duration_days);

            if (!Number.isInteger(days) || days <= 0) {
              throw new Error(
                `Invalid licence duration for order item ${item.id}.`,
              );
            }

            const expiry = new Date(now.getTime());
            expiry.setUTCDate(expiry.getUTCDate() + days);
            expiresAt = expiry.toISOString();
          }

          entitlements.push({
            customer_id: customer.id,
            order_item_id: item.id,
            product_id: item.product_id,
            product_licence_id: item.product_licence_id,
            licence_name: item.licence_name || licence.name,
            starts_at: nowIso,
            expires_at: expiresAt,
            status: "active",
          });
        }

        // Save entitlements first. Repeated verification cannot duplicate them.
        const { error: entitlementError } = await db
          .from("store_entitlements")
          .upsert(entitlements, {
            onConflict: "order_item_id",
            ignoreDuplicates: true,
          });

        if (entitlementError) throw entitlementError;

        // Mark the payment and order as paid only after verification succeeds.
        const existingMetadata =
          payment.provider_metadata &&
          typeof payment.provider_metadata === "object"
            ? payment.provider_metadata
            : {};

        const { error: updatePaymentError } = await db
          .from("store_payments")
          .update({
            status: "successful",
            verified_at: nowIso,
            provider_metadata: {
              ...existingMetadata,
              verified: true,
              verified_at: nowIso,
              paystack_transaction_id: transaction.id ?? null,
              paystack_channel: transaction.channel ?? null,
            },
          })
          .eq("id", payment.id);

        if (updatePaymentError) throw updatePaymentError;

        const { error: updateOrderError } = await db
          .from("store_orders")
          .update({ status: "paid" })
          .eq("id", order.id);

        if (updateOrderError) throw updateOrderError;

        return jsonResponse({
          success: true,
          message: "Payment verified successfully.",
          reference,
          order_id: order.id,
          order_number: order.order_number,
          payment_status: "successful",
        });
      } catch (error) {
        console.error(
          "Payment verification error:",
          error instanceof Error ? error.message : error,
        );

        return jsonResponse(
          {
            success: false,
            message: "Unable to complete payment verification. Please try again.",
          },
          500,
        );
      }
    },
  ),
};
