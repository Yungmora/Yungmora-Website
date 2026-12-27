
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";
import {
  fileBelongsToPurchasedOffer,
  getEntitlementTermState,
} from "../_shared/store-delivery.ts";

const BUCKET_NAME = "digital-products";
const SIGNED_URL_EXPIRY_SECONDS = 120;

function respond(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return respond("Method not allowed.", 405);
    }

    try {
      // 1. Verify the authenticated user.
      const {
        data: authData,
        error: authError,
      } = await ctx.supabase.auth.getUser();

      if (authError || !authData.user) {
        return respond("Authentication required.", 401);
      }

      const user = authData.user;

      if (!user.email_confirmed_at) {
        return respond("Please verify your email first.", 403);
      }

      // 2. Validate the requested IDs.
      const body = await req.json().catch(() => null);

      const entitlementId = body?.entitlement_id;
      const productFileId = body?.product_file_id;

      if (
        typeof entitlementId !== "string" ||
        typeof productFileId !== "string" ||
        !uuidPattern.test(entitlementId) ||
        !uuidPattern.test(productFileId)
      ) {
        return respond(
          "Valid entitlement and file IDs are required.",
          400,
        );
      }

      // 3. Resolve registered and guest purchases belonging to this identity.
      const {
        data: registeredCustomer,
        error: customerError,
      } = await ctx.supabaseAdmin
        .from("store_customers")
        .select("id")
        .eq("user_id", user.id)
        .eq("customer_type", "registered")
        .maybeSingle();

      if (customerError) {
        console.error("Customer lookup failed:", customerError);
        return respond("Unable to verify customer account.", 500);
      }

      const email = user.email?.trim().toLowerCase();
      const { data: guestCustomers, error: guestCustomersError } = email
        ? await ctx.supabaseAdmin
          .from("store_customers")
          .select("id")
          .eq("email", email)
          .eq("customer_type", "guest")
          .is("user_id", null)
        : { data: [], error: null };

      if (guestCustomersError) {
        console.error("Guest customer lookup failed:", guestCustomersError);
        return respond("Unable to verify guest purchase access.", 500);
      }

      const customerIds = [
        ...new Set([
          ...(registeredCustomer ? [registeredCustomer.id] : []),
          ...(guestCustomers ?? []).map((customer) => customer.id),
        ]),
      ];

      if (customerIds.length === 0) {
        return respond("Store customer account not found.", 403);
      }

      // 4. Verify entitlement ownership and licence status.
      const {
        data: entitlement,
        error: entitlementError,
      } = await ctx.supabaseAdmin
        .from("store_entitlements")
        .select(
          "id, customer_id, order_item_id, product_id, product_licence_id, starts_at, expires_at, status",
        )
        .eq("id", entitlementId)
        .in("customer_id", customerIds)
        .maybeSingle();

      if (entitlementError) {
        console.error("Entitlement lookup failed:", entitlementError);
        return respond("Unable to verify licence.", 500);
      }

      if (
        !entitlement ||
        !entitlement.product_id ||
        !entitlement.product_licence_id ||
        !entitlement.order_item_id
      ) {
        return respond("Active product entitlement not found.", 403);
      }

      // 5. Validate licence start and expiry dates.
      const now = Date.now();
      const entitlementTermState = getEntitlementTermState(entitlement, now);

      if (entitlementTermState === "inactive") {
        return respond("Active product entitlement not found.", 403);
      }

      if (entitlementTermState === "not_started") {
        return respond("Your licence is not active yet.", 403);
      }

      if (entitlementTermState === "expired") {
        return respond("Your product licence has expired.", 403);
      }

      // 6. Verify that the original order item belongs to this product.
      const {
        data: orderItem,
        error: itemError,
      } = await ctx.supabaseAdmin
        .from("store_order_items")
        .select("id, order_id, product_id, product_licence_id")
        .eq("id", entitlement.order_item_id)
        .eq("product_id", entitlement.product_id)
        .maybeSingle();

      if (itemError) {
        console.error("Order item lookup failed:", itemError);
        return respond("Unable to verify purchase.", 500);
      }

      if (
        !orderItem ||
        !orderItem.product_licence_id ||
        orderItem.product_licence_id !== entitlement.product_licence_id
      ) {
        return respond("Purchase record could not be verified.", 403);
      }

      // 7. Verify that the order belongs to this same customer.
      const {
        data: order,
        error: orderError,
      } = await ctx.supabaseAdmin
        .from("store_orders")
        .select("id, customer_id, status, total_amount, currency")
        .eq("id", orderItem.order_id)
        .eq("customer_id", entitlement.customer_id)
        .maybeSingle();

      if (orderError) {
        console.error("Order lookup failed:", orderError);
        return respond("Unable to verify order.", 500);
      }

      if (!order) {
        return respond("Purchase record could not be verified.", 403);
      }

      const {
        data: fileMapping,
        error: fileMappingError,
      } = await ctx.supabaseAdmin
        .from("store_product_licence_files")
        .select("product_id, product_licence_id, product_file_id")
        .eq("product_id", entitlement.product_id)
        .eq("product_licence_id", entitlement.product_licence_id)
        .eq("product_file_id", productFileId)
        .maybeSingle();

      if (fileMappingError) {
        console.error("Package file mapping lookup failed:", fileMappingError);
        return respond("Unable to verify package file.", 500);
      }

      if (!fileMapping) {
        return respond(
          "This file is not included in your purchased package.",
          403,
        );
      }

      if (order.status !== "paid") {
        return respond(
          "This order has not been confirmed as paid.",
          403,
        );
      }

      // 8. Verify successful payment, amount, currency and verification time.
      const {
        data: payments,
        error: paymentError,
      } = await ctx.supabaseAdmin
        .from("store_payments")
        .select("id")
        .eq("order_id", order.id)
        .eq("status", "successful")
        .eq("amount", order.total_amount)
        .eq("currency", order.currency)
        .not("verified_at", "is", null)
        .limit(1);

      if (paymentError) {
        console.error("Payment lookup failed:", paymentError);
        return respond("Unable to verify payment.", 500);
      }

      if (!payments || payments.length === 0) {
        return respond(
          "A matching verified payment is required.",
          403,
        );
      }

      // 9. Confirm that the requested file belongs to the purchased product.
      const {
        data: productFile,
        error: fileError,
      } = await ctx.supabaseAdmin
        .from("store_product_files")
        .select(
          "id, product_id, storage_path, file_name, is_active",
        )
        .eq("id", productFileId)
        .maybeSingle();

      if (fileError) {
        console.error("Product file lookup failed:", fileError);
        return respond("Unable to verify product file.", 500);
      }

      if (
        !productFile ||
        !productFile.is_active ||
        !productFile.storage_path?.trim()
      ) {
        return respond(
          "The purchased package is not yet available for download.",
          404,
        );
      }

      if (
        !fileBelongsToPurchasedOffer(
          productFile,
          fileMapping,
          orderItem,
        )
      ) {
        return respond(
          "This file is not included in your purchased package.",
          403,
        );
      }

      // 10. Create a temporary URL from the private storage bucket.
      const {
        data: signedData,
        error: signedError,
      } = await ctx.supabaseAdmin.storage
        .from(BUCKET_NAME)
        .createSignedUrl(
          productFile.storage_path,
          SIGNED_URL_EXPIRY_SECONDS,
          { download: productFile.file_name || true },
        );

      if (signedError || !signedData?.signedUrl) {
        console.error("Signed URL creation failed:", signedError);
        return respond("Unable to generate download link.", 500);
      }

      // 11. Record the authorized download request.
      const {
        data: downloadLog,
        error: logError,
      } = await ctx.supabaseAdmin
        .from("store_download_logs")
        .insert({
          entitlement_id: entitlement.id,
          customer_id: entitlement.customer_id,
          product_id: entitlement.product_id,
          product_file_id: productFile.id,
          status: "authorized",
        })
        .select("id, requested_at")
        .single();

      if (logError) {
        console.error("Download logging failed:", logError);
        return respond("Unable to authorize download.", 500);
      }

      // 12. Return the temporary download URL.
      return Response.json({
        success: true,
        download_url: signedData.signedUrl,
        expires_in: SIGNED_URL_EXPIRY_SECONDS,
        download_log_id: downloadLog.id,
        authorized_at: downloadLog.requested_at,
      });

    } catch (error) {
      console.error("Download authorization error:", error);

      return respond(
        "An unexpected server error occurred.",
        500,
      );
    }
  }),
};
