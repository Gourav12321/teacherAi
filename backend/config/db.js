import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

let isMongoConnected = false;

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/teacher-ai", {
      serverSelectionTimeoutMS: 3000 // Fail fast if MongoDB isn't running
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    isMongoConnected = true;
  } catch (error) {
    console.warn(`\n⚠️  MongoDB Connection Failed: ${error.message}`);
    console.warn(`⚠️  Falling back to robust local file-based database persistence (data/profiles_backup.json).\n`);
    isMongoConnected = false;
  }
};

export { connectDB, isMongoConnected };
export default connectDB;
