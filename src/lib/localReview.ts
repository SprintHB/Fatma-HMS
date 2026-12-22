import "server-only";

// Editorial visibility is independent of the persistence backend.
export const localReview = process.env.NODE_ENV === "development" &&
  process.env.FATMA_LOCAL_REVIEW === "1" &&
  !process.env.NETLIFY && !process.env.SITE_ID;

// Only disposable regression fixtures can select the legacy adapter.
export const isolatedFixture = process.env.HMS_ISOLATED_TEST === "1" &&
  process.env.HMS_DATABASE === "sqlite" &&
  !!process.env.HMS_DIR && /^https?:\/\/127\.0\.0\.1:\d+$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL || "");
export const legacyReview = isolatedFixture && localReview;
export const developmentWritesEnabled = localReview && !isolatedFixture &&
  process.env.HMS_DATABASE === "supabase" &&
  !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
