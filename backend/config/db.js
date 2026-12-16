const mongoose=require('mongoose');
const connectDB= async ()=>{
    try{
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI must be set before connecting to MongoDB");
        }
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("mongodb connected");

    }
    catch(error){
        console.error(error.message);
        throw error;
    }
};
module.exports=connectDB;