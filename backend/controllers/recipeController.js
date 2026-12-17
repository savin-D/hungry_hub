const Recipe = require("../models/Recipe");
const mongoose = require("mongoose");
const fs = require("node:fs");
const path = require("node:path");

const getImageUrl = (filename) => {
  const baseUrl = (
    process.env.PUBLIC_API_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    `http://localhost:${process.env.PORT || 5000}`
  )
    .replace(/\/+$/, "");
  return `${baseUrl}/uploads/${encodeURIComponent(filename)}`;
};

const saveUploadedImage = async (file) => {
  const hasImageKitConfig =
    process.env.IMAGEKIT_PUBLIC_KEY &&
    process.env.IMAGEKIT_PRIVATE_KEY &&
    process.env.IMAGEKIT_URL_ENDPOINT &&
    !process.env.IMAGEKIT_PUBLIC_KEY.includes("dummy") &&
    !process.env.IMAGEKIT_PRIVATE_KEY.includes("dummy") &&
    !process.env.IMAGEKIT_URL_ENDPOINT.includes("dummy");

  if (hasImageKitConfig && file?.buffer) {
    const imagekit = require("../config/imageKit");
    const extension = path.extname(file.originalname || "") || ".jpg";
    const uploaded = await imagekit.upload({
      file: file.buffer,
      fileName: `${Date.now()}-${Math.round(Math.random() * 1e6)}${extension}`,
      folder: "/hungryhub",
      useUniqueFileName: true,
    });
    return uploaded.url;
  }

  if (file?.buffer) {
    const uploadsDir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
    const extension = path.extname(file.originalname || "") || ".jpg";
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e6)}${extension}`;
    fs.writeFileSync(path.join(uploadsDir, filename), file.buffer);
    return getImageUrl(filename);
  }

  if (file?.filename) return getImageUrl(file.filename);
  return "";
};

// ADD RECIPE
exports.addRecipe = async (req, res) => {
  const { title, description, cookingTime, servings } = req.body;

  try {
    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    let ingredients = req.body.ingredients;
    let instructions = req.body.instructions;

    try {
      if (typeof ingredients === 'string') ingredients = JSON.parse(ingredients);
      if (typeof instructions === 'string') instructions = JSON.parse(instructions);
    } catch {
      return res.status(400).json({ message: "Invalid ingredients or instructions format" });
    }

    if (!ingredients?.length) return res.status(400).json({ message: "Add at least one ingredient" });
    if (!instructions?.length) return res.status(400).json({ message: "Add at least one instruction" });

    let imageUrl = "";
    if (req.file) {
      imageUrl = await saveUploadedImage(req.file);
    }

    const recipe = await Recipe.create({
      title,
      description,
      ingredients,
      instructions,
      cookingTime: cookingTime || undefined,
      servings: servings || undefined,
      image: imageUrl,
      createdBy: req.user._id,
    });

    res.status(201).json(recipe);
  } catch (error) {
    console.error("Failed to add recipe:", error);
    res.status(500).json({ message: "Server error" });
  }
};
exports.getAllRecipes =async (req,res) =>{
  try{
    const recipes= await Recipe.find().populate("createdBy", "name email").sort({createdAt:-1});
    res.json(recipes);
  }catch (error){
  //  console.log(error);
    res.status(500).json({message:"server error" });
  }
};
exports.getrecipeByID= async(req,res)=>{
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid recipe ID" });
  }
  try{
    const recipe=await Recipe.findById(req.params.id).populate("createdBy","name email");
    if(!recipe){
      return res.status(404).json({message:"Recipe not found"});
    }
    res.json(recipe);

  }
  catch(error){
    // console.log(error);
    res.status(500).json({message:"server error"});

  }
};
exports.deleteRecipe= async(req,res)=>{
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid recipe ID" });
  }
  try{
    const recipe=await Recipe.findById(req.params.id);
    if(!recipe){
      return res.status(404).json({message:"Recipe not found"});
    }
    if(recipe.createdBy.toString() !== req.user._id.toString() && req.user.role !== "admin"){
      return res.status(403).json({message:"Not authorized to delete this recipe"});
    }
    await recipe.deleteOne();
    res.json({message:"recipe deleted successfully"});

  }
  catch(error){
    // console.log(error);
    res.status(500).json({message:"server error"});

  }
};
exports.updateRecipe = async(req,res)=>{
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid recipe ID" });
  }
  try{
    const recipe= await Recipe.findById(req.params.id);
    if(!recipe){
      return res.status(404).json({message:"recipe not found"});

    }
    //check ownership
    if(recipe.createdBy.toString()!== req.user._id.toString() && req.user.role !== "admin"){
      return res.status(403).json({message:"not authorised to update this recipe"})
    }

    let { ingredients, instructions } = req.body;

    try {
      if (typeof ingredients === 'string') ingredients = JSON.parse(ingredients);
      if (typeof instructions === 'string') instructions = JSON.parse(instructions);
    } catch {
      return res.status(400).json({ message: "Invalid ingredients or instructions format" });
    }

    recipe.title = req.body.title?.trim() || recipe.title;
    recipe.description = req.body.description !== undefined ? req.body.description : recipe.description;
    recipe.ingredients = Array.isArray(ingredients) && ingredients.length ? ingredients : recipe.ingredients;
    recipe.instructions = Array.isArray(instructions) && instructions.length ? instructions : recipe.instructions;
    recipe.cookingTime = req.body.cookingTime || recipe.cookingTime;
    recipe.servings = req.body.servings || recipe.servings;

    if (req.file) {
      recipe.image = await saveUploadedImage(req.file);
    }

    const updatedRecipe= await recipe.save();
    res.json(updatedRecipe);
  }
  catch(error){
    console.error(error);
    res.status(500).json({message:"server error"})

  }
};
exports.searchRecipes = async (req,res)=>{
  try{
    const { ingredients } = req.query;
    if(!ingredients){
      return res.status(400).json({message:"please provide ingredients"});
    }
    //convert comma string into array
    const ingredientsArray= ingredients.split(",").map(item => item.trim().toLowerCase());
    const recipe = await Recipe.find({
        "ingredients.name":{ $in:ingredientsArray.map(item=>new RegExp(item,'i')) }
    }).populate("createdBy","name email");
    if(recipe.length==0){
        return res.status(404).json({message:"Does not have any recipes with these ingredients"});
    }
    res.json(recipe);

  }
  catch(error){
    console.log(error);
    res.status(500).json({message:"server error"});
  }
};
exports.toggleLikeRecipe = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid recipe ID" });
  }
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    const userId = req.user._id;

    const alreadyLiked = recipe.likes.includes(userId);

    if (alreadyLiked) {
      // Unlike
      recipe.likes = recipe.likes.filter(
        (id) => id.toString() !== userId.toString()
      );
    } else {
      // Like
      recipe.likes.push(userId);
    }

    await recipe.save();

    res.json({
      message: alreadyLiked ? "Recipe unliked" : "Recipe liked",
      totalLikes: recipe.likes.length,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
exports.getTopRecipes = async (req, res) => {
  try {
    const topRecipes = await Recipe.aggregate([
      {
        $addFields: {
          likesCount: { $size:{$ifNull:[ "$likes",[]]}}
        }
      },
      {
        $sort: { likesCount: -1 }
      },
      {
        $limit: 5
      }
    ]);

    res.json(topRecipes);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};