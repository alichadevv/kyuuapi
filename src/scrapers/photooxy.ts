
import axios from 'axios';
import * as cheerio from 'cheerio';
import FormData from 'form-data';
import * as cookie from 'tough-cookie';

const USER_AGENT =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36';

const API = {
    create: 'https://photooxy.com/effect/create-image',
    build: 'https://e2.yotools.net'
};

export interface PhotooxyOptions {
    timeout?: number;
}

export interface PhotooxyResult {
    status: boolean;
    creator: string;
    image: Buffer;
    mimetype: string;
    size: number;
}

async function getBuffer(
    url: string,
    options: PhotooxyOptions = {}
): Promise<Buffer> {
    const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: options.timeout || 30000,
        headers: {
            'User-Agent': USER_AGENT,
            DNT: '1',
            'Upgrade-Insecure-Requests': '1'
        }
    });

    return Buffer.from(response.data);
}

function encodeForm(data: Record<string, any>): string {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(data)) {
        if (Array.isArray(value)) {
            for (const item of value) {
                params.append(`${key}[]`, String(item));
            }
        } else {
            params.append(key, String(value));
        }
    }

    return params.toString();
}

async function post(
    url: string,
    formdata: Record<string, any>,
    cookies: string
) {
    return axios.get(`${url}?${encodeForm(formdata)}`, {
        timeout: 30000,
        headers: {
            Accept: '*/*',
            'Accept-Language': 'en-US,en;q=0.9',
            'User-Agent': USER_AGENT,
            Cookie: cookies
        }
    });
}

function extractCookies(setCookie: string[] = []): string {
    const result: Record<string, string> = {};

    for (const item of setCookie) {
        const parsed = cookie.parse(item);
        Object.assign(result, parsed);
    }

    return Object.entries(result)
        .filter(([key]) => ['PHPSESSID', '__cfduid'].includes(key))
        .map(([key, value]) => cookie.serialize(key, value))
        .join('; ');
}

/**
 * Photooxy Text To Image Generator
 */
export async function photooxy(
    url: string,
    text: string | string[],
    options: PhotooxyOptions = {}
): Promise<PhotooxyResult> {
    if (!url || typeof url !== 'string') {
        throw new Error('URL Photooxy wajib diisi!');
    }

    const texts = Array.isArray(text) ? text : [text];

    if (!texts.length || texts.some(
        item => typeof item !== 'string' || !item.trim()
    )) {
        throw new Error('Teks Photooxy tidak valid!');
    }

    const timeout = options.timeout || 30000;

    try {
        // 1. Get page and token
        const page = await axios.get(url, {
            timeout,
            headers: {
                'User-Agent': USER_AGENT
            }
        });

        const $ = cheerio.load(page.data);
        const token = $('input[name="token"]').attr('value');

        if (!token) {
            throw new Error('Token Photooxy tidak ditemukan!');
        }

        // 2. Get cookies
        const cookies = extractCookies(
            page.headers['set-cookie'] || []
        );

        if (!cookies) {
            throw new Error('Cookie Photooxy tidak ditemukan!');
        }

        // 3. Prepare form
        const form = new FormData();

        for (const item of texts) {
            form.append('text[]', item.trim());
        }

        form.append('submit', 'Go');
        form.append('token', token);
        form.append('build_server', API.build);
        form.append('build_server_id', '2');

        // 4. Submit form
        const submitted = await axios.post(url, form, {
            timeout,
            headers: {
                ...form.getHeaders(),
                Accept: '*/*',
                'Accept-Language': 'en-US,en;q=0.9',
                'User-Agent': USER_AGENT,
                Cookie: cookies
            }
        });

        // 5. Extract second token
        const $$ = cheerio.load(submitted.data);
        const tokenData = $$('#form_value').text().trim();

        if (!tokenData) {
            throw new Error('Data token proses gambar tidak ditemukan!');
        }

        let payload: Record<string, any>;

        try {
            payload = JSON.parse(tokenData);
        } catch {
            throw new Error('Format data Photooxy tidak valid!');
        }

        // 6. Generate image
        const generated = await post(
            API.create,
            payload,
            cookies
        );

        const imagePath = generated.data?.image;

        if (
            typeof imagePath !== 'string' ||
            !imagePath.trim() ||
            imagePath.startsWith('http://') ||
            imagePath.startsWith('//')
        ) {
            throw new Error('URL hasil gambar tidak valid!');
        }

        const imageUrl = new URL(imagePath, `${API.build}/`).toString();

        if (new URL(imageUrl).origin !== API.build) {
            throw new Error('Host hasil gambar tidak diizinkan!');
        }

        // 7. Download image
        const buffer = await getBuffer(imageUrl, { timeout });

        return {
            status: true,
            creator: 'Kyuu',
            image: buffer,
            mimetype: 'image/jpeg',
            size: buffer.length
        };

    } catch (error: any) {
        throw new Error(
            `Gagal membuat gambar Photooxy: ${error.message}`
        );
    }
}

export { getBuffer };
export default photooxy;