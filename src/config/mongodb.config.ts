import mongoose from "mongoose";
import Logger from "../logger/winston.logger";


const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/newsletter";

export default class MongoDB {
    private static isConnected = false;

  static async connect(): Promise<void> {
    if (this.isConnected) {
      Logger.info("Using existing MongoDB connection");
      return;
    }

    try {
      const conn = await mongoose.connect(MONGO_URI, {
        autoIndex: true,           
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        bufferCommands: false,
      });

      this.isConnected = true;

      Logger.info("MongoDB connected successfully", {
        db: conn.connection.db?.databaseName,
        host: conn.connection.host,
        port: conn.connection.port,
      });

      mongoose.connection.on("disconnected", () => {
        Logger.warn("MongoDB disconnected");
        this.isConnected = false;
      });

      mongoose.connection.on("error", (err) => {
        Logger.error("MongoDB connection error", { error: err });
      });

    } catch (error: any) {
      Logger.error("Failed to connect to MongoDB", {
        error: error.message,
        stack: error.stack,
      });
      process.exit(1);
    }
  }

  static async disconnect(): Promise<void> {
    if (!this.isConnected) return;
    await mongoose.disconnect();
    this.isConnected = false;
    Logger.info("MongoDB disconnected");
  }
}

