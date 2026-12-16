const { GoogleGenerativeAI } = require("@google/generative-ai");

exports.suggestRecipe = async (req, res) => {
  try {
    let { ingredients } = req.body || {};

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ message: "AI recipe generation is not configured" });
    }

    if (!ingredients) {
      return res.status(400).json({ message: "Ingredients required" });
    }

    if (typeof ingredients === 'string') {
      ingredients = ingredients
        .split(/[\n,]+/)
        .map(i => i.trim())
        .filter(Boolean);
    }

    if (
      !Array.isArray(ingredients) ||
      ingredients.length === 0 ||
      ingredients.some((ingredient) => typeof ingredient !== "string" || !ingredient.trim())
    ) {
      return res.status(400).json({ message: "Ingredients must be a non-empty list" });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `Create a simple recipe using these ingredients:
${ingredients.join(", ")}

Return:
Title
Ingredients
Steps
Cook Time
`;

    const result = await model.generateContent(prompt);
    res.json({ aiRecipe: result.response.text() });

  } catch (error) {
    console.error("Failed to generate recipe:", error);
    res.status(500).json({ message: "Unable to generate a recipe right now" });
  }
};