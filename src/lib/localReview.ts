import "server-only";

// npm run dev pins the review environment to workspace SQLite and loopback.
export const localReview = process.env.NODE_ENV === "development" &&
  process.env.FATMA_LOCAL_REVIEW === "1" && process.env.HMS_DATABASE === "sqlite" &&
  !process.env.NETLIFY && !process.env.SITE_ID;
