-- Orders: explicit deny-all to anon and authenticated roles for all commands.
-- Service role bypasses RLS and remains able to manage orders from server functions.
CREATE POLICY "Deny anon access to orders"
ON public.orders
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

CREATE POLICY "Deny anon access to order_items"
ON public.order_items
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);
