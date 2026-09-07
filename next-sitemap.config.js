
module.exports = {
  siteUrl: process.env.SITE_URL || "https://cognispace.vercel.app",
  generateRobotsTxt: true,
  robotsTxtOptions: {
    policies: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/*", "/admin/*", "/setari/*"],
      },
    ],
    additionalSitemaps: ["https://cognispace.vercel.app/sitemap-lessons.xml"],
  },
  exclude: ["/api/*", "/admin/*", "/server-sitemap.xml"],
  generateIndexSitemap: true,
  outDir: "public",
}
