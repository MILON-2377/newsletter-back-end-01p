import express, { Application } from "express";
import cors from "cors";
import { config } from "dotenv";
import { errorHandler } from "./middlewares/errorHandler.middleware";
import { healthRouter } from "./middlewares/health.middleware";



config();
const app:Application = express();


// Cors origins
const allowedOrigins = process.env.CORS_ALLOWED_ORIGINS
  ? process.env.CORS_ALLOWED_ORIGINS.split(",")
  : ["http://localhost:5173"];



app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  })
);


app.use("/", healthRouter);




app.use(errorHandler);


export default app;