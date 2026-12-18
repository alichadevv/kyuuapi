import { Request, Response } from 'express';
import { link } from '../../src/scrapers/auth';

function friendlyFirebaseError(err: unknown): string {
    const message = err instanceof Error
        ? err.message
        : String(err ?? '');

    if (message.includes('INVALID_OOB_CODE')) {
        return 'Kode magic link tidak valid atau sudah digunakan.';
    }

    if (message.includes('EXPIRED_OOB_CODE')) {
        return 'Magic link telah kedaluwarsa.';
    }

    if (message.includes('INVALID_EMAIL')) {
        return 'Format email tidak valid.';
    }

    if (message.includes('EMAIL_NOT_FOUND')) {
        return 'Email tidak ditemukan.';
    }

    if (message.includes('USER_DISABLED')) {
        return 'Akun dinonaktifkan oleh admin.';
    }

    if (message.includes('TOO_MANY_ATTEMPTS_TRY_LATER')) {
        return 'Terlalu banyak percobaan. Coba lagi nanti.';
    }

    if (
        message.includes('API_KEY_INVALID') ||
        message.includes('API key not valid')
    ) {
        return 'FIREBASE_API_KEY tidak valid.';
    }

    if (message.includes('Gagal mengekstrak oobCode')) {
        return 'Format magic link tidak dikenali.';
    }

    return message || 'Terjadi kesalahan autentikasi.';
}

export default async function sendlinkHandler(
    req: Request,
    res: Response
) {
    try {
        const rawEmail = req.body?.email ?? req.query?.email;

        if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
            return res.status(400).json({
                creator: 'Kyuu',
                success: false,
                message: 'Email wajib diisi.'
            });
        }

        const email = rawEmail.trim().toLowerCase();

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({
                creator: 'Kyuu',
                success: false,
                message: 'Format email tidak valid.'
            });
        }

        let r;

        try {
            const r = await link(email);
            
            if (!r || typeof r.ok !== 'boolean') {
               console.error('[LINK INVALID RESULT]', r);
               return res.status(500).json({
                   creator: 'Kyuu',
                   success: false,
                   message: 'Fungsi autentikasi tidak mengembalikan hasil yang valid.'
               });
            }
        }

        if (!r.ok) {
           console.error('[FIREBASE LINK ERROR]', r.why);
           
           return res.status(400).json({
                creator: 'Kyuu',
                success: false,
                message: friendlyFirebaseError(r.why),
                detail: r.why
           });
        }

        return res.status(200).json({
            creator: 'Kyuu',
            success: true,
            email,
            message: `Link berhasil dikirim ke ${email}. Cek inbox / spam.`
        });

    } catch (error) {
        console.error('[SENDLINK INTERNAL ERROR]', error);

        return res.status(500).json({
            creator: 'Kyuu',
            success: false,
            message: 'Terjadi kesalahan internal pada server.'
        });
    }
}
