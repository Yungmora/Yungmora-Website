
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

function makeReference(): string {
  return `YM_${crypto.randomUUID().replaceAll("-", "")}`;
}

function makeOrderNumber(): string {
  return `YM-${Date.now()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? value as Record<string, unknown>
    : {};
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
        const callbackUrl = body.callback_url;

let parsedCallbackUrl: URL;

try {
  parsedCallbackUrl = new URL(callbackUrl);
} catch {
  return jsonResponse(
    { success: false, message: "Invalid payment return URL." },
    400,
  );
}

const allowedOrigins = new Set([
  "https://yungmora-website.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

if (
  !allowedOrigins.has(parsedCallbackUrl.origin) ||
  parsedCallbackUrl.hash !== "#/store/payment-return"
) {
  return jsonResponse(
    { success: false, message: "Payment return URL is not permitted." },
    400,
  );
}

        const productId = body.product_id;
        const productLicenceId = body.product_licence_id;

        if (
          typeof productId !== "string" ||
          typeof productLicenceId !== "string"
        ) {
          return jsonResponse(
            {
              success: false,
              message: "Product and licence selection are required.",
            },
            400,
          );
        }

        const db = ctx.supabaseAdmin;
        const isRegistered = ctx.authMode === "user";

        const claims = asRecord(ctx.userClaims);
        const userMetadata = asRecord(claims.userMetadata);
        const userId = isRegistered && typeof claims.id === "string"
          ? claims.id
          : null;

        const email = isRegistered
          ? claims.email
          : body.email;

        const fullName = isRegistered
          ? typeof userMetadata.full_name === "string"
            ? userMetadata.full_name
            : typeof userMetadata.name === "string"
              ? userMetadata.name
              : typeof body.full_name === "string"
                ? body.full_name
                : ""
          : typeof body.full_name === "string"
            ? body.full_name
            : "";

        if (isRegistered && !userId) {
          return jsonResponse(
            { success: false, message: "Unable to identify the signed-in customer." },
            401,
          );
        }

        if (
          typeof email !== "string" ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
          return jsonResponse(
            { success: false, message: "A valid customer email is required." },
            400,
          );
        }

        if (!isRegistered && !fullName.trim()) {
          return jsonResponse(
            { success: false, message: "Please provide your full name." },
            400,
          );
        }

        // Confirm that the product exists and is published.
        const { data: product, error: productError } = await db
          .from("store_products")
          .select("id, name, slug, status")
          .eq("id", productId)
          .eq("status", "published")
          .maybeSingle();

        if (productError) throw productError;

        if (!product) {
          return jsonResponse(
            { success: false, message: "This product is unavailable." },
            404,
          );
        }

        // Find the selected product-specific licence offer.
        const { data: offer, error: offerError } = await db
          .from("store_product_licences")
          .select(
            "id, product_id, licence_type_id, price, currency, is_quote_only, is_active",
          )
          .eq("id", productLicenceId)
          .eq("product_id", product.id)
          .eq("is_active", true)
          .maybeSingle();

        if (offerError) throw offerError;

        if (!offer) {
          return jsonResponse(
            { success: false, message: "This licence option is unavailable." },
            404,
          );
        }

        if (offer.is_quote_only) {
          return jsonResponse(
            {
              success: false,
              message: "This licence requires a quotation and cannot be purchased directly.",
            },
            400,
          );
        }

        const { data: packageFiles, error: mappingError } = await db
          .from("store_product_licence_files")
          .select("product_file_id")
          .eq("product_id", product.id)
          .eq("product_licence_id", offer.id);

        if (mappingError) throw mappingError;

        const fileIds = (packageFiles ?? []).map(
          (mapping) => mapping.product_file_id,
        );
        const { data: deliverableFiles, error: fileError } =
          fileIds.length > 0
            ? await db
              .from("store_product_files")
              .select("id, storage_path")
              .in("id", fileIds)
              .eq("product_id", product.id)
              .eq("is_active", true)
            : { data: [], error: null };

        if (fileError) throw fileError;

        if (
          !deliverableFiles?.some(
            (file) =>
              typeof file.storage_path === "string" &&
              file.storage_path.trim().length > 0,
          )
        ) {
          return jsonResponse(
            {
              success: false,
              message: "The selected package is not yet available for download. Please choose another package or check back later.",
            },
            409,
          );
        }

        const price = Number(offer.price);
        const currency = String(offer.currency ?? "").toUpperCase();

        if (
          !Number.isFinite(price) ||
          price <= 0 ||
          currency !== "NGN"
        ) {
          return jsonResponse(
            {
              success: false,
              message: "This product does not have a valid NGN checkout price.",
            },
            400,
          );
        }

        const amountInKobo = Math.round(price * 100);

        if (!Number.isSafeInteger(amountInKobo) || amountInKobo <= 0) {
          return jsonResponse(
            { success: false, message: "Invalid payment amount." },
            400,
          );
        }

        // Confirm that the selected licence type is active.
        const { data: licence, error: licenceError } = await db
          .from("store_licence_types")
          .select(
            "id, code, name, duration_days, is_permanent, terms, is_active",
          )
          .eq("id", offer.licence_type_id)
          .eq("is_active", true)
          .maybeSingle();

        if (licenceError) throw licenceError;

        if (!licence) {
          return jsonResponse(
            { success: false, message: "The selected licence is unavailable." },
            404,
          );
        }

        // Find or create the store customer.
        let customer = null;

        if (isRegistered) {
          const { data, error } = await db
            .from("store_customers")
            .select("*")
            .eq("user_id", userId)
            .maybeSingle();

          if (error) throw error;

          customer = data;
        } else {
          const { data, error } = await db
            .from("store_customers")
            .select("*")
            .eq("email", email.trim().toLowerCase())
            .eq("customer_type", "guest")
            .is("user_id", null)
            .maybeSingle();

          if (error) throw error;

          customer = data;
        }

        if (customer) {
          const { data, error } = await db
            .from("store_customers")
            .update({
              email: email.trim().toLowerCase(),
              full_name: fullName.trim() || customer.full_name,
            })
            .eq("id", customer.id)
            .select("*")
            .single();

          if (error) throw error;

          customer = data;
        } else {
          const { data, error } = await db
            .from("store_customers")
            .insert({
              user_id: userId,
              email: email.trim().toLowerCase(),
              full_name: fullName.trim(),
              customer_type: isRegistered ? "registered" : "guest",
            })
            .select("*")
            .single();

          if (error) throw error;

          customer = data;
        }

        const reference = makeReference();
        const orderNumber = makeOrderNumber();

        // Create the order.
        const { data: order, error: orderError } = await db
          .from("store_orders")
          .insert({
            order_number: orderNumber,
            customer_id: customer.id,
            subtotal: price,
            discount_amount: 0,
            total_amount: price,
            currency,
            status: "pending",
          })
          .select("*")
          .single();

        if (orderError) throw orderError;

        // Save a snapshot of the product and licence purchased.
        const { data: orderItem, error: itemError } = await db
          .from("store_order_items")
          .insert({
            order_id: order.id,
            product_id: product.id,
            product_licence_id: offer.id,
            licence_type_id: licence.id,
            product_name: product.name,
            licence_name: licence.name,
            licence_terms_snapshot: licence.terms ?? "",
            quantity: 1,
            unit_price: price,
            currency,
            line_total: price,
          })
          .select("*")
          .single();

        if (itemError) throw itemError;

        // Create the pending payment record.
        const { data: payment, error: paymentError } = await db
          .from("store_payments")
          .insert({
            order_id: order.id,
            provider: "paystack",
            provider_reference: reference,
            amount: price,
            currency,
            status: "pending",
            provider_metadata: {
              order_number: orderNumber,
              product_id: product.id,
              product_licence_id: offer.id,
              licence_type_id: licence.id,
            },
          })
          .select("*")
          .single();

        if (paymentError) throw paymentError;

        // Initialize the transaction directly with Paystack.
        const paystackResponse = await fetch(
          "https://api.paystack.co/transaction/initialize",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${secret}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: email.trim().toLowerCase(),
             amount: amountInKobo,
currency,
reference,
callback_url: callbackUrl,
              metadata: {
                order_id: order.id,
                order_number: orderNumber,
                order_item_id: orderItem.id,
                customer_id: customer.id,
                customer_type: isRegistered ? "registered" : "guest",
              },
            }),
          },
        );

        const paystackResult = await paystackResponse.json();

        if (
          !paystackResponse.ok ||
          paystackResult.status !== true ||
          !paystackResult.data?.authorization_url
        ) {
          console.error(
            "Paystack initialization failed:",
            paystackResult.message ?? "Unknown Paystack error.",
          );

          await db
            .from("store_payments")
            .update({
              status: "failed",
              provider_metadata: {
                ...(
                  payment.provider_metadata &&
                  typeof payment.provider_metadata === "object"
                    ? payment.provider_metadata
                    : {}
                ),
                initialization_error: paystackResult.message ?? "Initialization failed.",
              },
            })
            .eq("id", payment.id);

          await db
            .from("store_orders")
            .update({ status: "failed" })
            .eq("id", order.id);

          return jsonResponse(
            {
              success: false,
              message: "Unable to start payment. Please try again.",
            },
            502,
          );
        }

        // Mark the order as awaiting payment.
        const { error: updateOrderError } = await db
          .from("store_orders")
          .update({ status: "awaiting_payment" })
          .eq("id", order.id);

        if (updateOrderError) throw updateOrderError;

        return jsonResponse({
          success: true,
          message: "Payment initialized successfully.",
          authorization_url: paystackResult.data.authorization_url,
          reference,
          order_id: order.id,
          order_number: orderNumber,
        });
      } catch (error) {
        console.error(
          "Payment initialization error:",
          error instanceof Error ? error.message : error,
        );

        return jsonResponse(
          {
            success: false,
            message: "Unable to initialize payment. Please try again.",
          },
          500,
        );
      }
    },
  ),
};
