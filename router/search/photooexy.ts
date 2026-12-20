import { Request, Response } from 'express';
import photooxy from '../../src/scrapers/photooxy';

export default async function handler(req: Request, res: Response) {
    try {
        const url = String(req.query.url || '').trim();
        const text = String(req.query.text || '').trim();

        if (!url) {
            return res.status(400).json({
                status: false,
                creator: 'Kyuu',
                message: "Parameter 'url' wajib diisi."
            });
        }

        if (!text) {
            return res.status(400).json({
                status: false,
                creator: 'Kyuu',
                message: "Parameter 'text' wajib diisi."
            });
        }

        const result = await photooxy(url, text);

        return res
            .status(200)
            .type(result.mimetype)
            .send(result.image);

    } catch (error: any) {
        return res.status(500).json({
            status: false,
            creator: 'Kyuu',
            message: error.message || 'Gagal membuat gambar PhotoOxy.'
        });
    }
}
