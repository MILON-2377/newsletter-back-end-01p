import { Router } from "express";



const router = Router();


router.get("/health-check", (req, res) => {
    return res.json()
});






export default router;