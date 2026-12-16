const crypto = require("node:crypto");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const dotenv = require("dotenv");
const path = require("node:path");
const User = require("./models/User");
const Recipe = require("./models/Recipe");

dotenv.config({ path: path.join(__dirname, ".env") });

const expectedRenderUrl = "https://hungry-hub-m4ft.onrender.com";
const renderUrl = process.env.RENDER_EXTERNAL_URL?.replace(/\/+$/, "");

const authors = Array.from({ length: 5 }, (_, index) => ({
  name: `HungryHub Demo Chef ${index + 1}`,
  email: `demo-chef-${String(index + 1).padStart(2, "0")}@hungryhub.invalid`,
}));

const recipes = [
  {
    title: "[Demo] Paneer Butter Masala",
    description: "Sample Indian dairy recipe with paneer in a creamy tomato gravy.",
    ingredients: [
      { name: "Paneer", quantity: "400 g, cubed" },
      { name: "Tomatoes", quantity: "4, chopped" },
      { name: "Butter", quantity: "2 tbsp" },
      { name: "Heavy cream", quantity: "1/2 cup" },
      { name: "Garam masala", quantity: "1 tsp" },
    ],
    instructions: [
      "Blend the tomatoes into a smooth puree.",
      "Melt butter in a pan and simmer the puree with garam masala for 10 minutes.",
      "Stir in the cream and paneer; simmer gently for 5 minutes.",
      "Serve warm with rice or flatbread.",
    ],
    cookingTime: 30,
    servings: 4,
  },
  {
    title: "[Demo] Palak Paneer",
    description: "Sample spinach and paneer curry finished with a little cream.",
    ingredients: [
      { name: "Paneer", quantity: "350 g, cubed" },
      { name: "Spinach", quantity: "500 g" },
      { name: "Onion", quantity: "1, chopped" },
      { name: "Yogurt", quantity: "1/4 cup" },
      { name: "Ghee", quantity: "1 tbsp" },
    ],
    instructions: [
      "Blanch the spinach briefly, cool it, then blend until smooth.",
      "Cook the onion in ghee until soft.",
      "Add the spinach puree and simmer for 8 minutes.",
      "Fold in paneer and yogurt; warm through without boiling.",
    ],
    cookingTime: 35,
    servings: 4,
  },
  {
    title: "[Demo] Matar Paneer",
    description: "Sample North Indian curry of paneer and peas in a yogurt gravy.",
    ingredients: [
      { name: "Paneer", quantity: "300 g, cubed" },
      { name: "Green peas", quantity: "1 cup" },
      { name: "Tomatoes", quantity: "3, chopped" },
      { name: "Plain yogurt", quantity: "1/2 cup" },
      { name: "Garam masala", quantity: "1 tsp" },
    ],
    instructions: [
      "Cook the tomatoes and garam masala until soft, then blend.",
      "Return the sauce to the pan and stir in yogurt over low heat.",
      "Add peas and simmer until tender.",
      "Add paneer and warm through before serving.",
    ],
    cookingTime: 35,
    servings: 4,
  },
  {
    title: "[Demo] Shahi Paneer",
    description: "Sample paneer dish with a mild cashew, milk, and cream sauce.",
    ingredients: [
      { name: "Paneer", quantity: "350 g, cubed" },
      { name: "Cashews", quantity: "1/3 cup" },
      { name: "Milk", quantity: "1 cup" },
      { name: "Cream", quantity: "1/4 cup" },
      { name: "Cardamom", quantity: "2 pods" },
    ],
    instructions: [
      "Soak cashews in hot water for 15 minutes and blend with a little water.",
      "Warm the milk with crushed cardamom.",
      "Stir in the cashew paste and simmer until creamy.",
      "Add paneer and cream; cook gently for 5 minutes.",
    ],
    cookingTime: 35,
    servings: 4,
  },
  {
    title: "[Demo] Dahi Kadhi with Pakora",
    description: "Sample yogurt-based kadhi with simple gram-flour fritters.",
    ingredients: [
      { name: "Plain yogurt", quantity: "2 cups" },
      { name: "Chickpea flour", quantity: "1/2 cup" },
      { name: "Onion", quantity: "1, sliced" },
      { name: "Ghee", quantity: "1 tbsp" },
      { name: "Turmeric", quantity: "1/2 tsp" },
    ],
    instructions: [
      "Whisk yogurt, half the chickpea flour, turmeric, and 3 cups of water.",
      "Mix remaining flour with onion and enough water to make a thick batter.",
      "Cook small spoonfuls of batter in a lightly oiled pan until firm and browned.",
      "Simmer the yogurt mixture, stirring, until thickened; add the fritters.",
      "Season with warm ghee and serve with rice.",
    ],
    cookingTime: 45,
    servings: 4,
  },
  {
    title: "[Demo] Mango Lassi",
    description: "Sample chilled Indian yogurt drink blended with ripe mango.",
    ingredients: [
      { name: "Ripe mango", quantity: "2 cups, diced" },
      { name: "Plain yogurt", quantity: "1 cup" },
      { name: "Milk", quantity: "1/2 cup" },
      { name: "Honey", quantity: "1 tbsp" },
      { name: "Cardamom", quantity: "a pinch" },
    ],
    instructions: [
      "Add mango, yogurt, milk, honey, and cardamom to a blender.",
      "Blend until smooth.",
      "Chill briefly or serve over ice.",
    ],
    cookingTime: 10,
    servings: 2,
  },
  {
    title: "[Demo] Rice Kheer",
    description: "Sample slow-simmered Indian rice pudding scented with cardamom.",
    ingredients: [
      { name: "Basmati rice", quantity: "1/4 cup" },
      { name: "Whole milk", quantity: "1 litre" },
      { name: "Sugar", quantity: "1/3 cup" },
      { name: "Cardamom", quantity: "3 pods, crushed" },
      { name: "Pistachios", quantity: "2 tbsp, chopped" },
    ],
    instructions: [
      "Rinse the rice and drain well.",
      "Bring milk to a gentle simmer, then add rice and cardamom.",
      "Cook slowly, stirring often, until the rice is tender and the milk thickens.",
      "Stir in sugar and cool slightly; garnish with pistachios.",
    ],
    cookingTime: 55,
    servings: 6,
  },
  {
    title: "[Demo] Rasmalai",
    description: "Sample soft chenna patties served in sweetened cardamom milk.",
    ingredients: [
      { name: "Whole milk", quantity: "2 litres" },
      { name: "Lemon juice", quantity: "2 tbsp" },
      { name: "Sugar", quantity: "1 cup" },
      { name: "Saffron", quantity: "a pinch" },
      { name: "Almonds", quantity: "2 tbsp, sliced" },
    ],
    instructions: [
      "Bring 1 litre of milk to a boil, add lemon juice, and strain the curds through cloth.",
      "Knead the curds until smooth, shape into small discs, and simmer in light sugar syrup.",
      "Reduce the remaining milk with saffron until slightly thickened.",
      "Cool the discs in the saffron milk and garnish with almonds.",
    ],
    cookingTime: 75,
    servings: 6,
  },
  {
    title: "[Demo] Malai Kofta",
    description: "Sample paneer and potato dumplings in a mild cream sauce.",
    ingredients: [
      { name: "Paneer", quantity: "200 g, grated" },
      { name: "Potato", quantity: "2, boiled and mashed" },
      { name: "Cornflour", quantity: "2 tbsp" },
      { name: "Tomato puree", quantity: "1 cup" },
      { name: "Cream", quantity: "1/3 cup" },
    ],
    instructions: [
      "Mix paneer, potato, and cornflour; shape into small balls.",
      "Bake the balls at 200°C until golden, turning once.",
      "Simmer tomato puree with mild spices until thick.",
      "Stir in cream and add the kofta just before serving.",
    ],
    cookingTime: 50,
    servings: 4,
  },
  {
    title: "[Demo] Shrikhand",
    description: "Sample Gujarati-style strained yogurt dessert with saffron.",
    ingredients: [
      { name: "Plain full-fat yogurt", quantity: "3 cups" },
      { name: "Powdered sugar", quantity: "1/3 cup" },
      { name: "Saffron", quantity: "a pinch" },
      { name: "Cardamom", quantity: "1/4 tsp, ground" },
      { name: "Almonds", quantity: "2 tbsp, chopped" },
    ],
    instructions: [
      "Strain yogurt in a clean cloth in the refrigerator until thick.",
      "Soak saffron in a teaspoon of warm milk.",
      "Whisk the strained yogurt with sugar, saffron, and cardamom.",
      "Chill and garnish with almonds before serving.",
    ],
    cookingTime: 15,
    servings: 4,
  },
];

const makeRecipeId = (title) =>
  new mongoose.Types.ObjectId(
    crypto.createHash("sha256").update(`hungryhub-demo-v1:${title}`).digest("hex").slice(0, 24),
  );

const seedDemoRecipes = async () => {
  if (renderUrl !== expectedRenderUrl) {
    throw new Error("Run this command from the hungry-hub-m4ft Render service shell only.");
  }
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured in the Render service environment.");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const authorRecords = [];
  for (const author of authors) {
    const existing = await User.findOne({ email: author.email }).select("_id name role").lean();
    if (existing) {
      if (existing.name !== author.name || existing.role !== "user") {
        throw new Error(`Reserved demo author email is already used: ${author.email}`);
      }
      authorRecords.push(existing);
      continue;
    }

    const password = crypto.randomBytes(48).toString("hex");
    const created = await User.create({
      ...author,
      password: await bcrypt.hash(password, 10),
      role: "user",
    });
    authorRecords.push(created);
  }

  const plannedRecipes = recipes.map((recipe, index) => ({
    ...recipe,
    _id: makeRecipeId(recipe.title),
    createdBy: authorRecords[index % authorRecords.length]._id,
    image: "",
  }));
  const existingRecipes = await Recipe.find({
    _id: { $in: plannedRecipes.map((recipe) => recipe._id) },
  })
    .select("_id title createdBy")
    .lean();
  const existingById = new Map(existingRecipes.map((recipe) => [String(recipe._id), recipe]));

  for (const recipe of plannedRecipes) {
    const existing = existingById.get(String(recipe._id));
    if (
      existing &&
      (existing.title !== recipe.title || String(existing.createdBy) !== String(recipe.createdBy))
    ) {
      throw new Error(`Demo recipe ID collision detected for ${recipe.title}; no recipes were changed.`);
    }
  }

  const recipesToInsert = plannedRecipes.filter(
    (recipe) => !existingById.has(String(recipe._id)),
  );
  if (recipesToInsert.length) {
    await Recipe.insertMany(recipesToInsert);
  }

  console.log(
    `Demo data ready: ${authors.length} non-login demo authors; ` +
      `${recipesToInsert.length} recipes inserted, ${plannedRecipes.length - recipesToInsert.length} already present.`,
  );
};

seedDemoRecipes()
  .catch((error) => {
    console.error(`Demo data insert failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
