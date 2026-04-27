const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const SYSTEM_PROMPT = `You are a code extraction and analysis AI with vision capabilities.
The user has uploaded an image containing code (screenshot, whiteboard photo, or book scan).
Extract the code from the image description/base64 and return JSON with:
- extractedCode: string (the actual code you found)
- language: string (detected programming language)
- confidence: number 0-100 (how confident you are in the extraction)
- analysis: string (brief description of what the code does)
- potentialIssues: string[] (any obvious bugs or issues spotted)`;

const DEMO_CODE = `// Code extracted from screenshot
public class Main {
    public static void main(String[] args) {
        for(int i = 1; i > 10; i++) {
            System.out.println(i);
        }
    }
}`;

router.post('/', async (req, res) => {
    try {
        const { imageBase64, prompt = '' } = req.body;
        if (!imageBase64) return res.status(400).json({ error: 'Image data is required' });

        if (isDemo(req)) {
            return res.json({
                extractedCode: DEMO_CODE,
                language: 'java',
                confidence: 94,
                analysis: 'A Java class with a main method containing a for-loop that prints numbers. The loop has a condition bug.',
                potentialIssues: ['Loop condition i > 10 appears incorrect — loop may not execute', 'Missing return type validation']
            });
        }

        // Use GPT-4 Vision
        const result = await callAI(
            SYSTEM_PROMPT,
            [
                { type: 'text', text: `Extract and analyze the code in this image. ${prompt}` },
                { type: 'image_url', image_url: { url: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}` } }
            ],
            true, req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

