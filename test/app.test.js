const test = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const { createApp } = require("../index");

async function withServer(app, run) {
  const server = createServer(app);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  try {
    await run("http://127.0.0.1:" + address.port);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

test("homepage renders haiku text", async () => {
  await withServer(createApp([{ text: "first line\nsecond line", image: "sample.jpg" }]), async (url) => {
    const response = await fetch(url);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    const html = await response.text();
    assert.match(html, /first line/);
    assert.match(html, /second line/);
  });
});

test("homepage escapes untrusted haiku text", async () => {
  await withServer(createApp([{ text: "<script>alert(1)</script>", image: "sample.jpg" }]), async (url) => {
    const response = await fetch(url);
    const html = await response.text();
    assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.equal(html.includes("<script>alert(1)</script>"), false);
  });
});

test("homepage sets security headers and hides Express fingerprint", async () => {
  await withServer(createApp([]), async (url) => {
    const response = await fetch(url);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
    assert.equal(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.ok(response.headers.get("content-security-policy").includes("frame-ancestors"));
    assert.equal(response.headers.get("x-powered-by"), null);
  });
});

test("unknown routes return 404", async () => {
  await withServer(createApp([]), async (url) => {
    const response = await fetch(url + "/missing");
    assert.equal(response.status, 404);
  });
});
