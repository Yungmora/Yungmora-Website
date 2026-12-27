import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

const PAYSTACK_API = "https://api.paystack.co";
const SIGNATURE_TOLERANCE_SECONDS = 300;

const encoder = new TextEncoder();

function jsonResponse(
  message: string,
  status = 200,
) {
  return Response.json({ success: status === 200, message }, { status });
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (
    !/^[0-9a-f]{128}$/i.test(a) ||
    !/^[0-9a-f]{128}$/i.test(b)
  ) {
    return false;
  }

  let difference = 0;

  for (let i = 0; i < a.length; i++) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return difference === 0;
}

async function createHmac(
  secret: string,
  message: Uint8Array,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );

  const messageBuffer = new ArrayBuffer(message.byteLength);
  new Uint8Array(messageBuffer).set(message);

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    messageBuffer,
  );

  return bytesToHex(new Uint8Array(signature));
}

function combineBytes(
  first: Uint8Array,
  second: Uint8Array,
): Uint8Array {
  const result = new Uint8Array(first.length + second.length);

  result.set(first, 0);
  result.set(second, first.length);

  return result;
}

async function verifyNewSignature(
  rawBody: Uint8Array,
  header: string,
  signingSecret: string,
): Promise<boolean> {
  let timestamp: number | null = null;
  const signatures: string[] = [];

  for (const part of header.split(",")) {
    const separator = part.indexOf("=");

    if (separator === -1) continue;

    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();

    if (name === "t") {
      if (timestamp !== null || !/^\d+$/.test(value)) {
        return false;
      }

      timestamp = Number(value);
    }

    if (name === "v1") {
      const colon = value.indexOf(":");

      if (colon === -1) continue;

      const keyId = value.slice(0, colon);
      const signature = value.slice(colon + 1);

      if (
        !keyId.startsWith("whk_") ||
        !/^[0-9a-f]{128}$/i.test(signature)
      ) {
        continue;
      }

      signatures.push(signature);
    }
  }

  if (timestamp === null || signatures.length === 0) {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);

  if (Math.abs(now - timestamp) > SIGNATURE_TOLERANCE_SECONDS) {
    return false;
  }

  const timestampBytes = encoder.encode(`${timestamp}.`);
  const signedMessage = combineBytes(timestampBytes, rawBody);

  const expected = await createHmac(
    signingSecret,
    signedMessage,
  );

  return signatures.some((signature) => constantTimeEqual(expected, signature));
}

async function verifyLegacySignature(
  rawBody: Uint8Array,
  signature: string,
  secretKey: string,
): Promise<boolean> {
  if (!/^[0-9a-f]{128}$/i.test(signature)) {
    return false;
  }

  const expected = await createHmac(secretKey, rawBody);

  return constantTimeEqual(expected, signature);
}

function getPaystackReference(value: unknown): string | null {
  if (typeof value !== "string") return null;

  if (!/^YM_[a-fA-F0-9]{32}$/.test(value)) {
    return null;
  }

  return value;
}

async function verifyPaystackTransaction(
  reference: string,
  secretKey: string,
) {
  const response = await fetch(
    `${PAYSTACK_API}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        Accept: "application/json",
      },
    },
  );

  if (!response.ok) {
    throw new Error(
      `Paystack verification API returned HTTP ${response.status}`,
    );
  }

  const result = await response.json();

  if (!result.status || !result.data) {
    throw new Error(
      result.message || "Paystack transaction verification failed.",
    );
  }

  return result.data;
}

export default {
  fetch: withSupabase(
    { auth: "none" },
    async (req, ctx) => {
      if (req.method !== "POST") {
        return jsonResponse("Method not allowed.", 405);
      }

      const secretKey = Deno.env.get("PAYSTACK_TEST_SECRET_KEY");
      const signingSecret = Deno.env.get(
        "PAYSTACK_TEST_WEBHOOK_SIGNING_SECRET",
      );

      if (!secretKey) {
        console.error("PAYSTACK_TEST_SECRET_KEY is missing.");
        return jsonResponse(
          "Payment service configuration error.",
          500,
        );
      }

      if (!signingSecret) {
        console.error(
          "PAYSTACK_TEST_WEBHOOK_SIGNING_SECRET is missing.",
        );
        return jsonResponse(
          "Webhook signing configuration error.",
          500,
        );
      }

      try {
        // Read the exact original bytes before parsing JSON.
        const rawBody = new Uint8Array(await req.arrayBuffer());

        const newSignature = req.headers.get("Paystack-Signature");
        const legacySignature = req.headers.get(
          "x-paystack-signature",
        );

        let signatureValid = false;

        // Prefer the timestamped signing-secret method.
        if (newSignature) {
          signatureValid = await verifyNewSignature(
            rawBody,
            newSignature,
            signingSecret,
          );

          // Do not downgrade when a new signature is present but invalid.
          if (!signatureValid) {
            return jsonResponse(
              "Invalid Paystack webhook signature.",
              401,
            );
          }
        } else if (legacySignature) {
          // Temporary compatibility during the header transition.
          signatureValid = await verifyLegacySignature(
            rawBody,
            legacySignature,
            secretKey,
          );

          if (!signatureValid) {
            return jsonResponse(
              "Invalid legacy webhook signature.",
              401,
            );
          }
        } else {
          return jsonResponse(
            "Missing Paystack webhook signature.",
            401,
          );
        }

        if (!signatureValid) {
          return jsonResponse(
            "Webhook signature verification failed.",
            401,
          );
        }

        let event: Record<string, unknown>;

        try {
          event = JSON.parse(
            new TextDecoder().decode(rawBody),
          );
        } catch {
          return jsonResponse("Invalid webhook JSON.", 400);
        }

        // We only fulfil successful charges.
        if (event.event !== "charge.success") {
          return jsonResponse(
            "Event received; no action required.",
          );
        }

        const eventData = event.data as
          | Record<string, unknown>
          | undefined;

        const reference = getPaystackReference(
          eventData?.reference,
        );

        if (!reference) {
          console.error(
            "Successful event has an invalid or missing reference.",
          );

          return jsonResponse(
            "Invalid transaction reference.",
            400,
          );
        }

        const admin = ctx.supabaseAdmin;

        // Find the payment created by our checkout function.
        const { data: payment, error: paymentError } = await admin
          .from("store_payments")
          .select("*")
          .eq("provider", "paystack")
          .eq("provider_reference", reference)
          .maybeSingle();

        if (paymentError) {
          console.error(
            "Payment lookup failed:",
            paymentError.message,
          );

          return jsonResponse(
            "Unable to retrieve payment record.",
            500,
          );
        }

        if (!payment) {
          console.warn("No matching store payment:", reference);

          return jsonResponse(
            "Transaction not found; event acknowledged.",
          );
        }

        const { data: order, error: orderError } = await admin
          .from("store_orders")
          .select("*")
          .eq("id", payment.order_id)
          .maybeSingle();

        if (orderError || !order) {
          console.error(
            "Order lookup failed:",
            orderError?.message,
          );

          return jsonResponse(
            "Unable to retrieve order.",
            500,
          );
        }

        const eligiblePaymentStatuses = [
          "pending",
          "successful",
        ];
        const eligibleOrderStatuses = [
          "pending",
          "awaiting_payment",
          "paid",
        ];

        if (
          !eligiblePaymentStatuses.includes(payment.status) ||
          !eligibleOrderStatuses.includes(order.status)
        ) {
          console.error(
            "Refusing to fulfil payment for an ineligible order state:",
            {
              reference,
              paymentStatus: payment.status,
              orderStatus: order.status,
            },
          );

          return jsonResponse(
            "Payment or order is not eligible for fulfilment.",
            409,
          );
        }

        // Independently verify the transaction with Paystack.
        const transaction = await verifyPaystackTransaction(
          reference,
          secretKey,
        );

        if (
          transaction.status !== "success" ||
          transaction.reference !== reference
        ) {
          console.error(
            "Paystack transaction is not successful or reference does not match.",
          );

          return jsonResponse(
            "Transaction verification failed.",
            400,
          );
        }

        const paymentAmount = Number(payment.amount);
        const orderAmount = Number(order.total_amount);
        const transactionAmount = Number(transaction.amount);

        if (
          !Number.isFinite(paymentAmount) ||
          !Number.isFinite(orderAmount) ||
          transactionAmount !== Math.round(paymentAmount * 100) ||
          transactionAmount !== Math.round(orderAmount * 100)
        ) {
          console.error("Payment amount mismatch:", {
            reference,
            transactionAmount,
            paymentAmount,
            orderAmount,
          });

          return jsonResponse(
            "Payment amount does not match the order.",
            400,
          );
        }

        if (
          transaction.currency !== payment.currency ||
          transaction.currency !== order.currency
        ) {
          console.error(
            "Payment currency mismatch:",
            reference,
          );

          return jsonResponse(
            "Payment currency does not match the order.",
            400,
          );
        }

        // Retrieve the items belonging to this order.
        const { data: orderItems, error: itemsError } = await admin
          .from("store_order_items")
          .select("*")
          .eq("order_id", order.id);

        if (itemsError) {
          console.error(
            "Order items lookup failed:",
            itemsError.message,
          );

          return jsonResponse(
            "Unable to retrieve order items.",
            500,
          );
        }

        if (!orderItems || orderItems.length === 0) {
          console.error("Order has no items:", order.id);

          return jsonResponse(
            "Order contains no items.",
            500,
          );
        }

        const entitlements = [];

        for (const item of orderItems) {
          if (!item.licence_type_id) {
            console.error(
              "Order item has no licence type:",
              item.id,
            );

            return jsonResponse(
              "Order item licence information is missing.",
              500,
            );
          }

          const { data: licence, error: licenceError } = await admin
            .from("store_licence_types")
            .select("*")
            .eq("id", item.licence_type_id)
            .maybeSingle();

          if (licenceError || !licence) {
            console.error(
              "Licence lookup failed:",
              licenceError?.message,
            );

            return jsonResponse(
              "Unable to retrieve licence information.",
              500,
            );
          }

          const startsAt = new Date();
          let expiresAt: string | null = null;

          // Permanent and custom licences do not expire automatically.
          // Time-limited licences require a valid positive duration.
          if (
            !licence.is_permanent &&
            !licence.is_custom
          ) {
            const duration = Number(licence.duration_days);

            if (
              licence.duration_days === null ||
              licence.duration_days === undefined ||
              !Number.isInteger(duration) ||
              duration <= 0
            ) {
              console.error("Invalid licence duration:", {
                licenceId: licence.id,
                durationDays: licence.duration_days,
              });

              return jsonResponse(
                "Invalid licence duration.",
                500,
              );
            }

            expiresAt = new Date(
              startsAt.getTime() +
                duration * 24 * 60 * 60 * 1000,
            ).toISOString();
          }

          entitlements.push({
            customer_id: order.customer_id,
            order_item_id: item.id,
            product_id: item.product_id,
            product_licence_id: item.product_licence_id,
            licence_name: item.licence_name,
            starts_at: startsAt.toISOString(),
            expires_at: expiresAt,
            status: "active",
          });
        }

        // Create entitlements idempotently.
        const { error: entitlementError } = await admin
          .from("store_entitlements")
          .upsert(entitlements, {
            onConflict: "order_item_id",
            ignoreDuplicates: true,
          });

        if (entitlementError) {
          console.error(
            "Entitlement creation failed:",
            entitlementError.message,
          );

          return jsonResponse(
            "Unable to create customer entitlements.",
            500,
          );
        }

        const previousMetadata = payment.provider_metadata &&
            typeof payment.provider_metadata === "object"
          ? payment.provider_metadata
          : {};

        // Mark the payment successful.
        const { error: updatePaymentError } = await admin
          .from("store_payments")
          .update({
            status: "successful",
            verified_at: new Date().toISOString(),
            provider_metadata: {
              ...previousMetadata,
              webhook_verified: true,
              webhook_event: event.event,
              paystack_transaction_id: transaction.id ?? null,
              paystack_channel: transaction.channel ?? null,
            },
          })
          .eq("id", payment.id);

        if (updatePaymentError) {
          console.error(
            "Payment update failed:",
            updatePaymentError.message,
          );

          return jsonResponse(
            "Unable to update payment record.",
            500,
          );
        }

        // Mark the order as paid.
        const { error: updateOrderError } = await admin
          .from("store_orders")
          .update({ status: "paid" })
          .eq("id", order.id);

        if (updateOrderError) {
          console.error(
            "Order update failed:",
            updateOrderError.message,
          );

          return jsonResponse(
            "Unable to update order status.",
            500,
          );
        }

        console.log(
          "Paystack payment successfully fulfilled:",
          reference,
        );

        return Response.json({
          success: true,
          message: "Payment verified and entitlements processed.",
          reference,
          order_id: order.id,
        });
      } catch (error) {
        console.error(
          "Paystack webhook processing error:",
          error instanceof Error ? error.message : error,
        );

        // A server error allows Paystack to retry delivery.
        return jsonResponse(
          "Webhook processing failed. Please retry.",
          500,
        );
      }
    },
  ),
};
