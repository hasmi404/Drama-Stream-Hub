import { Router, type IRouter, type Request, type Response } from "express";
import { sdramaFetch } from "../lib/sdrama";

const router: IRouter = Router();

router.get("/sdrama/dramas", async (req: Request, res: Response) => {
  const { page, per_page, provider, providers, exclude, tag, language, sort_by, sort_order } = req.query;
  const result = await sdramaFetch("/api/dramas", {
    page: page as string,
    per_page: per_page as string,
    provider: provider as string,
    providers: providers as string,
    exclude: exclude as string,
    tag: tag as string,
    language: language as string,
    sort_by: sort_by as string,
    sort_order: sort_order as string,
  });
  res.status(result.status).json(result.data);
});

router.get("/sdrama/dramas/popular", async (req: Request, res: Response) => {
  const { per_page, provider } = req.query;
  const result = await sdramaFetch("/api/dramas/popular", {
    per_page: per_page as string,
    provider: provider as string,
  });
  res.status(result.status).json(result.data);
});

router.get("/sdrama/dramas/trending", async (req: Request, res: Response) => {
  const { per_page, provider } = req.query;
  const result = await sdramaFetch("/api/dramas/trending", {
    per_page: per_page as string,
    provider: provider as string,
  });
  res.status(result.status).json(result.data);
});

router.get("/sdrama/dramas/alphabet", async (req: Request, res: Response) => {
  const { letter, per_page, page } = req.query;
  const result = await sdramaFetch("/api/dramas/alphabet", {
    letter: letter as string,
    per_page: per_page as string,
    page: page as string,
  });
  res.status(result.status).json(result.data);
});

router.get("/sdrama/dramas/:id/episodes", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { page, per_page, status } = req.query;
  const result = await sdramaFetch(`/api/dramas/${id}/episodes`, {
    page: page as string,
    per_page: per_page as string,
    status: status as string,
  });
  res.status(result.status).json(result.data);
});

router.get("/sdrama/dramas/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await sdramaFetch(`/api/dramas/${id}`);
  res.status(result.status).json(result.data);
});

router.get("/sdrama/search", async (req: Request, res: Response) => {
  const { q, provider, language, tag, per_page, page } = req.query;
  const result = await sdramaFetch("/api/search", {
    q: q as string,
    provider: provider as string,
    language: language as string,
    tag: tag as string,
    per_page: per_page as string,
    page: page as string,
  });
  res.status(result.status).json(result.data);
});

router.get("/sdrama/providers", async (_req: Request, res: Response) => {
  const result = await sdramaFetch("/api/providers");
  res.status(result.status).json(result.data);
});

router.get("/sdrama/tags", async (req: Request, res: Response) => {
  const { per_page } = req.query;
  const result = await sdramaFetch("/api/tags", {
    per_page: per_page as string,
  });
  res.status(result.status).json(result.data);
});

export default router;
