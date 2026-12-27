
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";

function respond(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "GET") {
      return respond("Method not allowed.", 405);
    }

    try {
      // 1. Verify the authenticated user.
      const { data: authData, error: authError } =
        await ctx.supabase.auth.getUser();

      if (authError || !authData.user) {
        return respond("Authentication required.", 401);
      }

      const user = authData.user;

      if (!user.email_confirmed_at) {
        return respond("Please verify your email first.", 403);
      }

      // 2. Find store customers owned by this verified identity.
      const { data: registeredCustomer, error: customerError } =
        await ctx.supabaseAdmin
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
        console.error("Guest purchase lookup failed:", guestCustomersError);
        return respond("Unable to retrieve guest purchases.", 500);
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

      // 3. Retrieve orders belonging to those authenticated customer records.
      const { data: orders, error: ordersError } =
        await ctx.supabaseAdmin
          .from("store_orders")
          .select(`
            id,
            customer_id,
            order_number,
            subtotal,
            discount_amount,
            total_amount,
            currency,
            status,
            created_at,
            store_order_items (
              id,
              product_id,
              product_name,
              licence_name,
              quantity,
              unit_price,
              currency,
              line_total
            )
          `)
          .in("customer_id", customerIds)
          .order("created_at", { ascending: false });

      if (ordersError) {
        console.error("Purchase history lookup failed:", ordersError);
        return respond("Unable to retrieve purchase history.", 500);
      }

      const orderIds = (orders ?? []).map((order) => order.id);
      const items = (orders ?? []).flatMap((order) =>
        order.store_order_items ?? []
      );
      const itemIds = items.map((item) => item.id);
      const productIds = [...new Set(items.map((item) => item.product_id))];

      if (orderIds.length === 0 || itemIds.length === 0) {
        return Response.json({
          success: true,
          purchases: (orders ?? []).map(({ customer_id, ...order }) => ({
            ...order,
            payment_status: null,
            store_order_items: [],
          })),
        });
      }

      const [
        { data: payments, error: paymentsError },
        { data: entitlements, error: entitlementsError },
        { data: productFiles, error: filesError },
      ] = await Promise.all([
        ctx.supabaseAdmin
          .from("store_payments")
          .select(
            "order_id, provider, status, amount, currency, verified_at, created_at",
          )
          .in("order_id", orderIds)
          .order("created_at", { ascending: false }),
        ctx.supabaseAdmin
          .from("store_entitlements")
          .select(
            "id, customer_id, order_item_id, product_id, licence_name, starts_at, expires_at, status",
          )
          .in("order_item_id", itemIds)
          .in("customer_id", customerIds),
        ctx.supabaseAdmin
          .from("store_product_files")
          .select(
            "id, product_id, file_label, file_name, file_format, file_size_bytes, version, display_order",
          )
          .in("product_id", productIds)
          .eq("is_active", true)
          .order("display_order", { ascending: true }),
      ]);

      if (paymentsError) {
        console.error("Purchase payment lookup failed:", paymentsError);
        return respond("Unable to retrieve payment information.", 500);
      }

      if (entitlementsError) {
        console.error("Purchase entitlement lookup failed:", entitlementsError);
        return respond("Unable to retrieve purchase licences.", 500);
      }

      if (filesError) {
        console.error("Purchase file lookup failed:", filesError);
        return respond("Unable to retrieve download information.", 500);
      }

      const entitlementIds = (entitlements ?? []).map(
        (entitlement) => entitlement.id,
      );

      const { data: downloadLogs, error: downloadLogsError } =
        entitlementIds.length > 0
          ? await ctx.supabaseAdmin
            .from("store_download_logs")
            .select("id, entitlement_id, product_file_id, requested_at, status")
            .in("entitlement_id", entitlementIds)
            .order("requested_at", { ascending: false })
          : { data: [], error: null };

      if (downloadLogsError) {
        console.error("Purchase download history lookup failed:", downloadLogsError);
        return respond("Unable to retrieve download history.", 500);
      }

      const now = Date.now();

      const purchases = (orders ?? []).map((order) => {
        const { customer_id: orderCustomerId, ...orderDetails } = order;
        const orderPayments = (payments ?? []).filter(
          (payment) => payment.order_id === order.id,
        );
        const successfulPayment = orderPayments.find((payment) =>
          payment.status === "successful" &&
          payment.verified_at &&
          Number(payment.amount) === Number(order.total_amount) &&
          payment.currency === order.currency
        );
        const paymentStatus = successfulPayment?.status ??
          orderPayments[0]?.status ??
          null;

        return {
          ...orderDetails,
          payment_status: paymentStatus,
          store_order_items: (order.store_order_items ?? []).map((item) => {
            const entitlement = (entitlements ?? []).find(
              (record) =>
                record.order_item_id === item.id &&
                record.customer_id === orderCustomerId &&
                record.product_id === item.product_id,
            );
            const startsAt = entitlement?.starts_at
              ? Date.parse(entitlement.starts_at)
              : null;
            const expiresAt = entitlement?.expires_at
              ? Date.parse(entitlement.expires_at)
              : null;
            const entitlementIsCurrent = Boolean(
              entitlement?.status === "active" &&
              (startsAt === null ||
                (Number.isFinite(startsAt) && startsAt <= now)) &&
              (expiresAt === null ||
                (Number.isFinite(expiresAt) && expiresAt > now)),
            );
            const files = (productFiles ?? []).filter(
              (file) => file.product_id === item.product_id,
            );
            const downloadEligible = Boolean(
              order.status === "paid" &&
              successfulPayment &&
              entitlementIsCurrent &&
              files.length > 0,
            );

            return {
              ...item,
              entitlement: entitlement
                ? {
                  id: entitlement.id,
                  status: entitlement.status,
                  licence_name: entitlement.licence_name,
                  starts_at: entitlement.starts_at,
                  expires_at: entitlement.expires_at,
                }
                : null,
              download_eligible: downloadEligible,
              download_files: downloadEligible
                ? files.map((file) => ({
                  id: file.id,
                  file_label: file.file_label,
                  file_name: file.file_name,
                  file_format: file.file_format,
                  file_size_bytes: file.file_size_bytes,
                  version: file.version,
                }))
                : [],
              download_history: entitlement
                ? (downloadLogs ?? []).filter(
                  (log) =>
                    log.entitlement_id === entitlement.id &&
                    log.status === "authorized",
                )
                : [],
            };
          }),
        };
      });

      // 4. Return the customer's purchase history with server-derived eligibility.
      return Response.json({
        success: true,
        purchases,
      });

    } catch (error) {
      console.error("Purchase history error:", error);
      return respond(
        "An unexpected server error occurred.",
        500,
      );
    }
  }),
};
