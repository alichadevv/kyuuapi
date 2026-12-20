
import { Request, Response } from 'express';
import photooxy from '../../src/scrapers/photooxy';

export default async function handler(req: Request, res: Response) {
    try {
        const url = String(
            req.query.url || req.query.effect || ''
        ).trim();

        const text = req.query.text || req.query.text;

        if (!url) {
            return res.status(400).json({
                creator: 'Kyuu',
                status: false,
                message: "Parameter 'url' wajib diisi."
            });
        }

        if (!text) {
            return res.status(400).json({
                creator: 'Kyuu',
                status: false,
                message: "Parameter 'text' wajib diisi."
            });
        }

        const text = Array.isArray(rawText)
            ? rawText.map(String)
            : String(rawText);

        const result = await photooxy(url, text);

        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Content-Length', result.size);
        res.setHeader(
            'Content-Disposition',
            'inline; filename="photooxy.jpg"'
        );

        return res.status(200).send(result.image);

    } catch (error: any) {
        return res.status(500).json({
            creator: 'Kyuu',
            status: false,
            message: error.message ||
                'Gagal memproses Photooxy.'
        });
    }
}
