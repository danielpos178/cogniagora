
module.exports = {
  siteUrl: process.env.SITE_URL || "https://cogniagora.vercel.app",
  generateRobotsTxt: true,
  robotsTxtOptions: {
    policies: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/*", "/admin/*", "/setari/*"],
      },
    ],
    additionalSitemaps: ["https://cogniagora.vercel.app/sitemap-lessons.xml"],
  },
  exclude: ["/api/*", "/admin/*", "/server-sitemap.xml"],
  generateIndexSitemap: true,
  outDir: "public",
}
