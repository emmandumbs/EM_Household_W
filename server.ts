import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT =
  process.env.NODE_ENV === 'production' ? Number(process.env.PORT || 3000) : 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .trim();
}

function extractMeta(html: string, key: string): string {
  const regex = new RegExp(
    `<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`,
    'i'
  );
  const altRegex = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`,
    'i'
  );
  return decodeHtmlEntities(regex.exec(html)?.[1] || altRegex.exec(html)?.[1] || '');
}

function findRecipeNode(node: unknown): Record<string, unknown> | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findRecipeNode(item);
      if (found) return found;
    }
    return null;
  }
  const obj = node as Record<string, unknown>;
  const typeVal = obj['@type'];
  const isRecipe =
    (typeof typeVal === 'string' && typeVal.toLowerCase().includes('recipe')) ||
    (Array.isArray(typeVal) && typeVal.some((v) => String(v).toLowerCase().includes('recipe')));
  if (isRecipe) return obj;
  if (Array.isArray(obj['@graph'])) {
    return findRecipeNode(obj['@graph']);
  }
  return null;
}

function extractJsonLdRecipe(html: string): Record<string, unknown> | null {
  const scriptRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = scriptRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const found = findRecipeNode(parsed);
      if (found) return found;
    } catch {
      // Skip malformed JSON-LD blocks
    }
  }
  return null;
}

async function fetchUrlMetadata(url: string) {
  const isYouTube = /youtube\.com|youtu\.be/i.test(url);
  let title = '';
  let author = '';
  let description = '';
  let imageUrl = '';
  let bodyExcerpt = '';
  let jsonLdRecipe: Record<string, unknown> | null = null;

  try {
    if (isYouTube) {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (oembedRes.ok) {
        const oembedData = (await oembedRes.json()) as Record<string, string>;
        title = oembedData.title || '';
        author = oembedData.author_name || '';
        imageUrl = oembedData.thumbnail_url || '';
      }
    }

    const pageRes = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; FamilyOSRecipeFetcher/1.0; +https://familyos.app)',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (pageRes.ok) {
      const html = (await pageRes.text()).slice(0, 180000);
      if (!title) {
        const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
        title = extractMeta(html, 'og:title') || decodeHtmlEntities(titleMatch?.[1] || '');
      }
      if (!description) {
        description =
          extractMeta(html, 'og:description') || extractMeta(html, 'description');
      }
      if (!imageUrl) {
        imageUrl = extractMeta(html, 'og:image');
      }
      jsonLdRecipe = extractJsonLdRecipe(html);
      bodyExcerpt = decodeHtmlEntities(
        html
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 4000)
      );
    }
  } catch {
    // Non-fatal metadata fetch error
  }

  return { title, author, description, imageUrl, bodyExcerpt, jsonLdRecipe };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/ai/outfit-stylist', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key not configured', fallback: true });
    }
    try {
      const { prompt } = req.body as { prompt?: string };
      if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              outfits: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    itemIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                    colorHarmonyBadge: { type: Type.STRING },
                    rationale: { type: Type.STRING },
                  },
                },
              },
            },
          },
          temperature: 0.45,
        },
      });
      res.json(JSON.parse(response.text || '{"outfits":[]}'));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI outfit stylist failed';
      res.status(500).json({ error: message, fallback: true });
    }
  });

  app.post('/api/ai/wishlist-audit', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key not configured', fallback: true });
    }
    try {
      const { prompt } = req.body as { prompt?: string };
      if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              auditHeadline: { type: Type.STRING },
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    categoryTag: { type: Type.STRING },
                    goalPillars: { type: Type.ARRAY, items: { type: Type.STRING } },
                    priority: { type: Type.STRING },
                    estimatedCostUsd: { type: Type.NUMBER },
                    rationale: { type: Type.STRING },
                    evidenceTag: { type: Type.STRING },
                  },
                },
              },
            },
          },
          temperature: 0.45,
        },
      });
      res.json(JSON.parse(response.text || '{"auditHeadline":"","suggestions":[]}'));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI wishlist audit failed';
      res.status(500).json({ error: message, fallback: true });
    }
  });

  app.post('/api/ai/library-books', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key not configured', fallback: true });
    }
    try {
      const { prompt } = req.body as { prompt?: string };
      if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    recommendedTitle: { type: Type.STRING },
                    author: { type: Type.STRING },
                    category: { type: Type.STRING },
                    targetMemberName: { type: Type.STRING },
                    whyItFits: { type: Type.STRING },
                    suggestedStudyAreaName: { type: Type.STRING },
                    dailyReadingHabitMinutes: { type: Type.INTEGER },
                    keySkillUnlocked: { type: Type.STRING },
                  },
                },
              },
            },
          },
          temperature: 0.45,
        },
      });
      res.json(JSON.parse(response.text || '{"recommendations":[]}'));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI library recommendation failed';
      res.status(500).json({ error: message, fallback: true });
    }
  });

  app.post('/api/ai/study-plan', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key not configured', fallback: true });
    }
    try {
      const { prompt } = req.body as { prompt?: string };
      if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              planTitle: { type: Type.STRING },
              focusPillar: { type: Type.STRING },
              weeklyTargetMinutes: { type: Type.INTEGER },
              recommendedStudyArea: { type: Type.STRING },
              dailyHabitPrompt: { type: Type.STRING },
              suggestedBookTitle: { type: Type.STRING },
              milestones: { type: Type.ARRAY, items: { type: Type.STRING } },
              reflectionQuestion: { type: Type.STRING },
              mentorEncouragement: { type: Type.STRING },
            },
          },
          temperature: 0.45,
        },
      });
      res.json(JSON.parse(response.text || '{}'));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI study plan failed';
      res.status(500).json({ error: message, fallback: true });
    }
  });

  app.post('/api/ai/recipe-extract', async (req, res) => {
    try {
      const { mode, url, text, pdfBase64, fileName } = req.body as {
        mode: 'url' | 'text' | 'pdf';
        url?: string;
        text?: string;
        pdfBase64?: string;
        fileName?: string;
      };

      const ai = getAiClient();

      if (mode === 'url' && url) {
        const meta = await fetchUrlMetadata(url);
        if (!ai) {
          return res.json({ meta, fallback: true });
        }
        const aiPrompt = [
          'Extract a complete, accurate culinary recipe from this source.',
          `Source URL: ${url}`,
          meta.title ? `Page/Video Title: ${meta.title}` : '',
          meta.author ? `Creator: ${meta.author}` : '',
          meta.description ? `Description: ${meta.description.slice(0, 3500)}` : '',
          meta.bodyExcerpt ? `Content Excerpt: ${meta.bodyExcerpt.slice(0, 4000)}` : '',
          meta.jsonLdRecipe ? `Structured JSON-LD: ${JSON.stringify(meta.jsonLdRecipe).slice(0, 4000)}` : '',
          'Return realistic ingredient quantities, clear sequential cooking steps, difficulty, estimatedCostCents, and macros per serving.',
        ]
          .filter(Boolean)
          .join('\n');

        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: aiPrompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                category: { type: Type.STRING },
                prepTimeMinutes: { type: Type.INTEGER },
                cookTimeMinutes: { type: Type.INTEGER },
                servings: { type: Type.INTEGER },
                difficulty: { type: Type.STRING },
                estimatedCostCents: { type: Type.INTEGER },
                caloriesPerServing: { type: Type.INTEGER },
                proteinGrams: { type: Type.NUMBER },
                carbsGrams: { type: Type.NUMBER },
                fatGrams: { type: Type.NUMBER },
                fiberGrams: { type: Type.NUMBER },
                ingredients: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      amount: { type: Type.NUMBER },
                      unit: { type: Type.STRING },
                    },
                  },
                },
                instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
                tags: { type: Type.ARRAY, items: { type: Type.STRING } },
                chefNote: { type: Type.STRING },
              },
            },
          },
        });
        return res.json({ recipe: JSON.parse(response.text || '{}'), meta });
      }

      if (mode === 'pdf' && pdfBase64) {
        if (!ai) {
          return res.status(503).json({ error: 'Gemini API key required for PDF extraction', fallback: true });
        }
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: [
            {
              inlineData: {
                data: pdfBase64,
                mimeType: 'application/pdf',
              },
            },
            {
              text: `Inspect this imported PDF document ('${fileName || 'recipe.pdf'}') and detect every culinary recipe inside it. Extract structured ingredients, sequential instructions, timings, servings, and nutrition per serving. Do not invent recipes not present in the PDF.`,
            },
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                documentSummary: { type: Type.STRING },
                recipes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      category: { type: Type.STRING },
                      prepTimeMinutes: { type: Type.INTEGER },
                      cookTimeMinutes: { type: Type.INTEGER },
                      servings: { type: Type.INTEGER },
                      difficulty: { type: Type.STRING },
                      estimatedCostCents: { type: Type.INTEGER },
                      caloriesPerServing: { type: Type.INTEGER },
                      proteinGrams: { type: Type.NUMBER },
                      carbsGrams: { type: Type.NUMBER },
                      fatGrams: { type: Type.NUMBER },
                      fiberGrams: { type: Type.NUMBER },
                      ingredients: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            name: { type: Type.STRING },
                            amount: { type: Type.NUMBER },
                            unit: { type: Type.STRING },
                          },
                        },
                      },
                      instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
                      tags: { type: Type.ARRAY, items: { type: Type.STRING } },
                      chefNote: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });
        return res.json(JSON.parse(response.text || '{"documentSummary":"","recipes":[]}'));
      }

      if (mode === 'text' && text) {
        if (!ai) {
          return res.status(503).json({ error: 'Gemini API key not configured', fallback: true });
        }
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Parse and structure the following raw recipe text into a complete recipe:\n${text.slice(0, 4500)}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                category: { type: Type.STRING },
                prepTimeMinutes: { type: Type.INTEGER },
                cookTimeMinutes: { type: Type.INTEGER },
                servings: { type: Type.INTEGER },
                difficulty: { type: Type.STRING },
                estimatedCostCents: { type: Type.INTEGER },
                caloriesPerServing: { type: Type.INTEGER },
                proteinGrams: { type: Type.NUMBER },
                carbsGrams: { type: Type.NUMBER },
                fatGrams: { type: Type.NUMBER },
                fiberGrams: { type: Type.NUMBER },
                ingredients: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      amount: { type: Type.NUMBER },
                      unit: { type: Type.STRING },
                    },
                  },
                },
                instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
                tags: { type: Type.ARRAY, items: { type: Type.STRING } },
                chefNote: { type: Type.STRING },
              },
            },
          },
        });
        return res.json({ recipe: JSON.parse(response.text || '{}') });
      }

      return res.status(400).json({ error: 'Invalid recipe extraction request' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Recipe extraction failed';
      return res.status(500).json({ error: message, fallback: true });
    }
  });

  app.post('/api/ai/meal-assistant', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key not configured', fallback: true });
    }
    try {
      const { prompt } = req.body as { prompt?: string };
      if (!prompt) return res.status(400).json({ error: 'Prompt is required' });
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          temperature: 0.5,
        },
      });
      res.json({ reply: response.text || '' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI assistant failed';
      res.status(500).json({ error: message, fallback: true });
    }
  });

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist'));
  if (isProd) {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FamilyOS server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start FamilyOS server:', err);
  process.exit(1);
});
