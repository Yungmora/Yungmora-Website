
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";

function respond(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return respond("Method not allowed.", 405);
    }

    try {
      const { data, error } = await ctx.supabase.auth.getUser();

      if (error || !data.user) {
        return respond("Authentication required.", 401);
      }

      const user = data.user;

      if (!user.email_confirmed_at) {
        return respond("Please verify your email first.", 403);
      }

      const { data: customer, error: customerError } =
        await ctx.supabaseAdmin
          .from("store_customers")
          .select("id, customer_type")
          .eq("user_id", user.id)
          .eq("customer_type", "registered")
          .maybeSingle();

      if (customerError) {
        console.error("Customer verification failed:", customerError);
        return respond("Unable to verify store account.", 500);
      }

      if (!customer) {
        const email = user.email?.trim().toLowerCase();

        if (!email) {
          return respond("Store customer account not found.", 403);
        }

        const { data: guestCustomer, error: guestCustomerError } =
          await ctx.supabaseAdmin
            .from("store_customers")
            .select("id, customer_type")
            .eq("email", email)
            .eq("customer_type", "guest")
            .is("user_id", null)
            .limit(1)
            .maybeSingle();

        if (guestCustomerError) {
          console.error("Guest purchase lookup failed:", guestCustomerError);
          return respond("Unable to verify guest purchase access.", 500);
        }

        if (!guestCustomer) {
          return respond("Store customer account not found.", 403);
        }

        return Response.json({
          success: true,
          customer_id: guestCustomer.id,
          customer_type: guestCustomer.customer_type,
        });
      }

      return Response.json({
        success: true,
        customer_id: customer.id,
        customer_type: customer.customer_type,
      });
    } catch (error) {
      console.error("Unexpected verification error:", error);
      return respond("An unexpected server error occurred.", 500);
    }
  }),
};
