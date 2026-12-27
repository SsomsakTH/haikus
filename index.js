const path = require("node:path");
const express = require("express");
const defaultHaikus = require("./haikus.json");

function createApp(haikus = defaultHaikus) {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Content-Security-Policy", "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'");
    next();
  });
  app.use(express.static(path.join(__dirname, "public")));
  app.set("views", path.join(__dirname, "views"));
  app.set("view engine", "ejs");
  app.get("/", (req, res) => res.render("index", { haikus }));
  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }
  createApp().listen(port, "0.0.0.0", () => {
    process.stdout.write("Haikus app listening on port " + port + String.fromCharCode(10));
  });
}

module.exports = { createApp };
