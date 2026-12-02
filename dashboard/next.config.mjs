/** @type {import('next').NextConfig} */
export default {
  transpilePackages: ["@shadowguard/detector", "@shadowguard/policy"],
  reactStrictMode: true,
  async redirects() {
    return [{ source: "/sandbox/index.html", destination: "/demo", permanent: false }];
  },
};
