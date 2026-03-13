import { Router, type IRouter } from "express";
import healthRouter from "./health";
import sdramaRouter from "./sdrama";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(sdramaRouter);
router.use(adminRouter);

export default router;
