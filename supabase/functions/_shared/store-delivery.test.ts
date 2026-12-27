import { assert, assertEquals } from "jsr:@std/assert";
import {
  fileBelongsToPurchasedOffer,
  getEntitlementTermState,
  type DownloadableFile,
  type PackageFileMapping,
  type PurchasedOffer,
} from "./store-delivery.ts";

const basicOffer: PurchasedOffer = {
  product_id: "product-1",
  product_licence_id: "offer-basic",
};

const exclusiveOffer: PurchasedOffer = {
  product_id: "product-1",
  product_licence_id: "offer-exclusive",
};

function packageFile(
  productLicenceId: string,
  storagePath: string | null = `${productLicenceId}.zip`,
): DownloadableFile {
  return {
    id: `file-${productLicenceId}`,
    product_id: "product-1",
    storage_path: storagePath,
    is_active: true,
  };
}

function mapping(
  productLicenceId: string,
  fileId = `file-${productLicenceId}`,
): PackageFileMapping {
  return {
    product_id: "product-1",
    product_licence_id: productLicenceId,
    product_file_id: fileId,
  };
}

Deno.test("Basic purchase authorizes only the Basic file", () => {
  assert(
    fileBelongsToPurchasedOffer(
      packageFile("offer-basic"),
      mapping("offer-basic"),
      basicOffer,
    ),
  );
  assert(
    !fileBelongsToPurchasedOffer(
      packageFile("offer-exclusive"),
      mapping("offer-exclusive"),
      basicOffer,
    ),
  );
});

Deno.test("Exclusive purchase authorizes its uploaded Exclusive file", () => {
  assert(
    fileBelongsToPurchasedOffer(
      packageFile("offer-exclusive"),
      mapping("offer-exclusive"),
      exclusiveOffer,
    ),
  );
});

Deno.test("Exclusive purchase without its file has no downloadable file", () => {
  const uploadedFiles = [packageFile("offer-basic")];
  const availableFiles = uploadedFiles.filter((file) =>
    fileBelongsToPurchasedOffer(
      file,
      mapping("offer-basic"),
      exclusiveOffer,
    )
  );

  assertEquals(availableFiles, []);
});

Deno.test("Exclusive file is denied to Basic and Basic file to Exclusive", () => {
  assert(
    !fileBelongsToPurchasedOffer(
      packageFile("offer-exclusive"),
      mapping("offer-exclusive"),
      basicOffer,
    ),
  );
  assert(
    !fileBelongsToPurchasedOffer(
      packageFile("offer-basic"),
      mapping("offer-basic"),
      exclusiveOffer,
    ),
  );
});

Deno.test("inactive or missing-path files are not deliverable", () => {
  const inactive = { ...packageFile("offer-basic"), is_active: false };
  const missingPath = packageFile("offer-basic", "  ");

  assert(!fileBelongsToPurchasedOffer(inactive, mapping("offer-basic"), basicOffer));
  assert(
    !fileBelongsToPurchasedOffer(
      missingPath,
      mapping("offer-basic"),
      basicOffer,
    ),
  );
});

Deno.test("one intended deliverable may be mapped to multiple offers", () => {
  const sharedFile = packageFile("shared");
  const basicMapping = mapping("offer-basic", sharedFile.id);
  const permanentMapping = mapping("offer-permanent", sharedFile.id);
  const permanentOffer: PurchasedOffer = {
    product_id: "product-1",
    product_licence_id: "offer-permanent",
  };

  assert(fileBelongsToPurchasedOffer(sharedFile, basicMapping, basicOffer));
  assert(
    fileBelongsToPurchasedOffer(
      sharedFile,
      permanentMapping,
      permanentOffer,
    ),
  );
  assert(
    !fileBelongsToPurchasedOffer(
      sharedFile,
      basicMapping,
      permanentOffer,
    ),
  );
});

Deno.test("Basic, Standard, Premium, Exclusive and licence variants stay isolated", () => {
  const offers: Array<{ product_id: string; product_licence_id: string }> = [
    { product_id: "product-1", product_licence_id: "basic-time-limited" },
    { product_id: "product-1", product_licence_id: "basic-permanent" },
    { product_id: "product-1", product_licence_id: "standard-time-limited" },
    { product_id: "product-1", product_licence_id: "premium-permanent" },
    { product_id: "product-1", product_licence_id: "exclusive-time-limited" },
  ];

  for (const offer of offers) {
    const file = packageFile(offer.product_licence_id);
    const assigned = mapping(offer.product_licence_id);

    for (const candidate of offers) {
      assertEquals(
        fileBelongsToPurchasedOffer(file, assigned, candidate),
        candidate.product_licence_id === offer.product_licence_id,
        `${offer.product_licence_id} file must not serve ${candidate.product_licence_id}`,
      );
    }
  }
});

Deno.test("manipulated product, offer or file IDs cannot authorize a different file", () => {
  const file = packageFile("offer-basic");

  assert(
    !fileBelongsToPurchasedOffer(
      { ...file, product_id: "product-2" },
      mapping("offer-basic"),
      basicOffer,
    ),
  );
  assert(
    !fileBelongsToPurchasedOffer(
      file,
      mapping("offer-exclusive", file.id),
      basicOffer,
    ),
  );
  assert(
    !fileBelongsToPurchasedOffer(
      file,
      mapping("offer-basic", "different-file-id"),
      basicOffer,
    ),
  );
  assert(
    !fileBelongsToPurchasedOffer(
      file,
      mapping("offer-basic"),
      { ...basicOffer, product_id: "product-2" },
    ),
  );
});

Deno.test("permanent and time-limited licence terms are enforced", () => {
  const now = Date.parse("2026-12-27T12:00:00.000Z");

  assertEquals(
    getEntitlementTermState(
      { status: "active", starts_at: null, expires_at: null },
      now,
    ),
    "active",
  );
  assertEquals(
    getEntitlementTermState(
      {
        status: "active",
        starts_at: "2026-12-26T12:00:00.000Z",
        expires_at: "2026-12-28T12:00:00.000Z",
      },
      now,
    ),
    "active",
  );
  assertEquals(
    getEntitlementTermState(
      {
        status: "active",
        starts_at: "2026-12-28T12:00:00.000Z",
        expires_at: null,
      },
      now,
    ),
    "not_started",
  );
  assertEquals(
    getEntitlementTermState(
      {
        status: "active",
        starts_at: null,
        expires_at: "2026-12-27T12:00:00.000Z",
      },
      now,
    ),
    "expired",
  );
});
