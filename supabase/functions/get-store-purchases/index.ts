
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

      // 2. Find the registered store customer.
      const { data: customer, error: customerError } =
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

      if (!customer) {
        return respond("Store customer account not found.", 403);
      }

      // 3. Retrieve only this customer's orders.
      const { data: orders, error: ordersError } =
        await ctx.supabaseAdmin
          .from("store_orders")
          .select(`
            id,
            order_number,
            subtotal,
            discount_amount,
            total_amount,
            currency,
            status,
            created_at,
            store_order_items (
              id,
              product_name,
              licence_name,
              quantity,
              unit_price,
              currency,
              line_total
            )
          `)
          .eq("customer_id", customer.id)
          .order("created_at", { ascending: false });

      if (ordersError) {
        console.error("Purchase history lookup failed:", ordersError);
        return respond("Unable to retrieve purchase history.", 500);
      }

      // 4. Return the customer's purchase history.
      return Response.json({
        success: true,
        purchases: orders ?? [],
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
