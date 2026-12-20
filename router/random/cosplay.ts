
import { Request, Response } from 'express';
import axios from 'axios';

const PASTEBIN_URL = 'https://pastebin.com/raw/TsJiH5d8';

const USER_AGENT =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

let imageCache: string[] = [];
let lastFetch = 0;

const CACHE_TTL = 10 * 60 * 1000;

async function getCosplayImages(): Promise<string[]> {
    const now = Date.now();

    if (
        imageCache.length > 0 &&
        now - lastFetch < CACHE_TTL
    ) {
        return imageCache;
    }

    const { data } = await axios.get(PASTEBIN_URL, {
        headers: {
            'User-Agent': USER_AGENT
        },
        timeout: 15000
    });

    if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Database gambar cosplay kosong.');
    }

    imageCache = data.filter(
        (url): url is string =>
            typeof url === 'string' &&
            /^https?:\/\//i.test(url)
    );

    lastFetch = now;

    if (imageCache.length === 0) {
        throw new Error('Tidak ada URL gambar yang valid.');
    }

    return imageCache;
}

export default async function cosplayHandler(
    req: Request,
    res: Response
) {
    try {
        const images = await getCosplayImages();

        const randomURL =
            images[Math.floor(Math.random() * images.length)];

        const response = await axios.get(
            randomURL,
            {
                responseType: 'arraybuffer',
                headers: {
                    'User-Agent': USER_AGENT,
                    'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
                },
                timeout: 20000,
                maxContentLength: 15 * 1024 * 1024
            }
        );

        const buffer = Buffer.from(response.data);

        if (!buffer.length) {
            throw new Error('Gambar yang diterima kosong.');
        }

        const contentType =
            response.headers['content-type'] || 'image/jpeg';

        if (!contentType.startsWith('image/')) {
            throw new Error('Response bukan berupa gambar.');
        }

        res.set({
            'Content-Type': contentType,
            'Content-Length': buffer.length.toString(),
            'Cache-Control': 'no-cache, no-store, must-revalidate'
        });

        return res.send(buffer);

    } catch (error) {
        const message =
            error instanceof Error
                ? error.message
                : 'Internal Server Error';

        return res.status(500).json({
            status: false,
            message
        });
    }
}
