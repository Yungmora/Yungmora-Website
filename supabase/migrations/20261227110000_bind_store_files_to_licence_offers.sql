CREATE UNIQUE INDEX IF NOT EXISTS store_product_licences_id_product_id_uidx
  ON public.store_product_licences (id, product_id);

CREATE UNIQUE INDEX IF NOT EXISTS store_product_licences_id_product_licence_type_uidx
  ON public.store_product_licences (id, product_id, licence_type_id);

CREATE UNIQUE INDEX IF NOT EXISTS store_product_files_id_product_id_uidx
  ON public.store_product_files (id, product_id);

ALTER TABLE public.store_order_items
  ADD COLUMN IF NOT EXISTS product_licence_id uuid;

ALTER TABLE public.store_entitlements
  ADD COLUMN IF NOT EXISTS product_licence_id uuid;

CREATE TABLE IF NOT EXISTS public.store_product_licence_files (
  product_id uuid NOT NULL,
  product_licence_id uuid NOT NULL,
  product_file_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_licence_id, product_file_id),
  CONSTRAINT store_product_licence_files_offer_product_fk
    FOREIGN KEY (product_licence_id, product_id)
    REFERENCES public.store_product_licences (id, product_id),
  CONSTRAINT store_product_licence_files_file_product_fk
    FOREIGN KEY (product_file_id, product_id)
    REFERENCES public.store_product_files (id, product_id)
    ON DELETE CASCADE
);

WITH unambiguous_offers AS (
  SELECT product_id, licence_type_id
  FROM public.store_product_licences
  GROUP BY product_id, licence_type_id
  HAVING COUNT(*) = 1
)
UPDATE public.store_order_items AS item
SET product_licence_id = offer.id
FROM public.store_product_licences AS offer
JOIN unambiguous_offers AS unambiguous
  ON unambiguous.product_id = offer.product_id
  AND unambiguous.licence_type_id = offer.licence_type_id
WHERE item.product_licence_id IS NULL
  AND item.product_id = offer.product_id
  AND item.licence_type_id = offer.licence_type_id;

WITH single_offer_products AS (
  SELECT product_id
  FROM public.store_product_licences
  GROUP BY product_id
  HAVING COUNT(*) = 1
)
INSERT INTO public.store_product_licence_files (
  product_id,
  product_licence_id,
  product_file_id
)
SELECT file.product_id, offer.id, file.id
FROM public.store_product_files AS file
JOIN single_offer_products AS single_offer
  ON single_offer.product_id = file.product_id
JOIN public.store_product_licences AS offer
  ON offer.product_id = file.product_id
ON CONFLICT DO NOTHING;

UPDATE public.store_entitlements AS entitlement
SET product_licence_id = item.product_licence_id
FROM public.store_order_items AS item
WHERE entitlement.product_licence_id IS NULL
  AND entitlement.order_item_id = item.id
  AND entitlement.product_id = item.product_id
  AND item.product_licence_id IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'store_order_items_offer_product_licence_fk'
      AND conrelid = 'public.store_order_items'::regclass
  ) THEN
    ALTER TABLE public.store_order_items
      ADD CONSTRAINT store_order_items_offer_product_licence_fk
      FOREIGN KEY (product_licence_id, product_id, licence_type_id)
      REFERENCES public.store_product_licences (id, product_id, licence_type_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'store_entitlements_offer_product_fk'
      AND conrelid = 'public.store_entitlements'::regclass
  ) THEN
    ALTER TABLE public.store_entitlements
      ADD CONSTRAINT store_entitlements_offer_product_fk
      FOREIGN KEY (product_licence_id, product_id)
      REFERENCES public.store_product_licences (id, product_id);
  END IF;
END
$$;

DO $$
DECLARE
  policy_record record;
BEGIN
  FOR policy_record IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'store_customers',
        'store_orders',
        'store_order_items',
        'store_payments',
        'store_entitlements',
        'store_download_logs',
        'store_product_files',
        'store_product_licence_files'
      )
  LOOP
    EXECUTE format(
      'DROP POLICY %I ON %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );
  END LOOP;
END
$$;

ALTER TABLE public.store_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_download_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_product_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_product_licence_files ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.store_customers,
  public.store_orders,
  public.store_order_items,
  public.store_payments,
  public.store_entitlements,
  public.store_download_logs
FROM anon, authenticated;

REVOKE ALL ON TABLE public.store_product_files FROM anon, authenticated;
REVOKE ALL ON TABLE public.store_product_licence_files
  FROM anon, authenticated;
GRANT ALL ON TABLE public.store_product_licence_files TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.store_product_files
  TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.store_product_licence_files
  TO authenticated;

CREATE POLICY store_product_files_admin_select
  ON public.store_product_files
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY store_product_files_admin_insert
  ON public.store_product_files
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY store_product_files_admin_update
  ON public.store_product_files
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY store_product_files_admin_delete
  ON public.store_product_files
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY store_product_licence_files_admin_select
  ON public.store_product_licence_files
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY store_product_licence_files_admin_insert
  ON public.store_product_licence_files
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY store_product_licence_files_admin_update
  ON public.store_product_licence_files
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY store_product_licence_files_admin_delete
  ON public.store_product_licence_files
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

UPDATE storage.buckets
SET public = false
WHERE id = 'digital-products';

DROP POLICY IF EXISTS digital_products_admin_select ON storage.objects;
DROP POLICY IF EXISTS digital_products_admin_insert ON storage.objects;
DROP POLICY IF EXISTS digital_products_admin_update ON storage.objects;
DROP POLICY IF EXISTS digital_products_admin_delete ON storage.objects;
DROP POLICY IF EXISTS digital_products_admin_boundary ON storage.objects;

CREATE POLICY digital_products_admin_select
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'digital-products'
    AND EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY digital_products_admin_insert
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'digital-products'
    AND EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY digital_products_admin_update
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'digital-products'
    AND EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    bucket_id = 'digital-products'
    AND EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY digital_products_admin_delete
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'digital-products'
    AND EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY digital_products_admin_boundary
  ON storage.objects
  AS RESTRICTIVE
  FOR ALL
  TO public
  USING (
    bucket_id <> 'digital-products'
    OR EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    bucket_id <> 'digital-products'
    OR EXISTS (
      SELECT 1
      FROM public.admin_users
      WHERE user_id = (SELECT auth.uid())
    )
  );
