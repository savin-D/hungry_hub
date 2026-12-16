const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");
const { once } = require("node:events");
const User = require("../models/User");
const Recipe = require("../models/Recipe");
const { protect } = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const { addRecipe } = require("../controllers/recipeController");
const { app } = require("../server");

const createResponse = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("authorization stops the request when the role is not permitted", () => {
  let nextCalled = false;
  const response = createResponse();

  authorize("admin")(
    { user: { role: "user" } },
    response,
    () => {
      nextCalled = true;
    },
  );

  assert.equal(response.statusCode, 403);
  assert.equal(nextCalled, false);
});

test("authentication rejects a valid token whose user no longer exists", async () => {
  const originalFindById = User.findById;
  const originalSecret = process.env.JWT_SECRET;
  const secret = "test-jwt-secret";
  process.env.JWT_SECRET = secret;
  User.findById = () => ({ select: async () => null });

  try {
    const response = createResponse();
    let nextCalled = false;
    const token = jwt.sign({ id: "507f1f77bcf86cd799439011" }, secret);

    await protect(
      { headers: { authorization: `Bearer ${token}` } },
      response,
      () => {
        nextCalled = true;
      },
    );

    assert.equal(response.statusCode, 401);
    assert.equal(nextCalled, false);
  } finally {
    User.findById = originalFindById;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("health endpoint reports unavailable while MongoDB is disconnected", async (t) => {
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");

  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/health`);

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: "unavailable" });
});

test("CORS allows the deployed Vercel frontend", async (t) => {
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");

  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://hungry-hub-two.vercel.app",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });

  assert.equal(response.headers.get("access-control-allow-origin"), "https://hungry-hub-two.vercel.app");
});

test("recipe upload URLs use Render's public URL when PUBLIC_API_URL is unset", async () => {
  const originalPublicApiUrl = process.env.PUBLIC_API_URL;
  const originalRenderExternalUrl = process.env.RENDER_EXTERNAL_URL;
  const originalCreate = Recipe.create;
  delete process.env.PUBLIC_API_URL;
  process.env.RENDER_EXTERNAL_URL = "https://hungry-hub-m4ft.onrender.com/";
  Recipe.create = async (recipe) => recipe;

  try {
    const response = createResponse();
    await addRecipe(
      {
        body: {
          title: "Test recipe",
          ingredients: [{ name: "salt" }],
          instructions: ["Add salt"],
        },
        file: { filename: "image test.jpg" },
        user: { _id: "507f1f77bcf86cd799439011" },
      },
      response,
    );

    assert.equal(response.statusCode, 201);
    assert.equal(
      response.body.image,
      "https://hungry-hub-m4ft.onrender.com/uploads/image%20test.jpg",
    );
  } finally {
    Recipe.create = originalCreate;
    if (originalPublicApiUrl === undefined) delete process.env.PUBLIC_API_URL;
    else process.env.PUBLIC_API_URL = originalPublicApiUrl;
    if (originalRenderExternalUrl === undefined) delete process.env.RENDER_EXTERNAL_URL;
    else process.env.RENDER_EXTERNAL_URL = originalRenderExternalUrl;
  }
});
