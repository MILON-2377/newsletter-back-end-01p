import { Router } from "express";
import mongoose from "mongoose";
import admin from "../../config/firebase.config";



const router = Router();


router.get(["/health", "/ready", "/live"], (req, res) => {
    const isHealthy = mongoose.connection.readyState === 1 && admin.apps.length;
    const statusCode = isHealthy ? 200 : 503;

    return res.status(statusCode).json(isHealthy ? "OK" : "Service Unavailable")
});






export default router;