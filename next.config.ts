import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

if (
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS === "true"
) {
  throw new Error(
    "FATAL: NEXT_PUBLIC_ENABLE_DEV_TOOLS must never be 'true' in a production build."
  );
}

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
};

export default withSerwist(nextConfig);
