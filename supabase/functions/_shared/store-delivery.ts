export type PurchasedOffer = {
  product_id: string;
  product_licence_id: string | null;
};

export type DownloadableFile = {
  id: string;
  product_id: string;
  storage_path: string | null;
  is_active: boolean;
};

export type PackageFileMapping = {
  product_id: string;
  product_licence_id: string;
  product_file_id: string;
};

export type EntitlementTerm = {
  status: string | null;
  starts_at: string | null;
  expires_at: string | null;
};

export function getEntitlementTermState(
  entitlement: EntitlementTerm,
  now: number,
): "inactive" | "not_started" | "expired" | "active" {
  if (entitlement.status !== "active") return "inactive";

  if (entitlement.starts_at) {
    const startsAt = Date.parse(entitlement.starts_at);
    if (!Number.isFinite(startsAt) || startsAt > now) return "not_started";
  }

  if (entitlement.expires_at) {
    const expiresAt = Date.parse(entitlement.expires_at);
    if (!Number.isFinite(expiresAt) || expiresAt <= now) return "expired";
  }

  return "active";
}

export function fileBelongsToPurchasedOffer(
  file: DownloadableFile,
  mapping: PackageFileMapping,
  offer: PurchasedOffer,
): boolean {
  return Boolean(
    offer.product_licence_id &&
      file.is_active &&
      file.storage_path?.trim() &&
      mapping.product_id === offer.product_id &&
      mapping.product_licence_id === offer.product_licence_id &&
      mapping.product_file_id === file.id &&
      file.product_id === mapping.product_id,
  );
}
