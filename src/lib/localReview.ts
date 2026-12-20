import "server-only";

// Opt in only from the loopback review command. Never enable in a deployed build.
export const localReview = process.env.NODE_ENV === "development" &&
  process.env.FATMA_LOCAL_REVIEW === "1" && process.env.HMS_DATABASE === "sqlite" &&
  !process.env.NETLIFY && !process.env.SITE_ID;
