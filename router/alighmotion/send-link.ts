
import { Request, Response } from 'express';
import auth from '../../src/scrapers/auth';

function friendlyFirebaseError(errStr: unknown): string {
    if (!errStr || typeof errStr !== 'string') {
        return 'Terjadi kesalahan autentikasi.';
    }

    if (errStr.includes('INVALID_OOB_CODE')) return 'Kode magic link tidak valid atau sudah digunakan.';
    if (errStr.includes('EXPIRED_OOB_CODE')) return 'Magic link telah kedaluwarsa.';
    if (errStr.includes('INVALID_EMAIL')) return 'Format email tidak valid.';
    if (errStr.includes('EMAIL_NOT_FOUND')) return 'Email tidak ditemukan.';
    if (errStr.includes('USER_DISABLED')) return 'Akun dinonaktifkan oleh admin.';
    if (errStr.includes('TOO_MANY_ATTEMPTS_TRY_LATER')) return 'Terlalu banyak percobaan. Coba lagi nanti.';
    if (errStr.includes('API_KEY_INVALID') || errStr.includes('API key not valid')) return 'FIREBASE_API_KEY tidak valid.';
    if (errStr.includes('Gagal mengekstrak oobCode')) return 'Format magic link tidak dikenali.';

    return errStr.length > 500 ? errStr.slice(0, 500) : errStr;
}

export default async function sendlinkHandler(req: Request, res: Response) {
    try {
        const rawEmail = req.body?.email ?? req.query?.email;

        if (typeof rawEmail !== 'string') {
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

        const r = await auth.link(email);

        if (!r.ok) {
            return res.status(400).json({
                creator: 'Kyuu',
                success: false,
                message: friendlyFirebaseError(r.why),
                code: r.why
            });
        }

        return res.json({
            creator: 'Kyuu',
            success: true,
            email,
            message: `Link dikirim ke ${email}. Cek inbox / spam.`
        });
        
        } catch (error) {
          console.error('Send link error:', error);
        }
        return res.status(500).json({
            creator: 'Kyuu',
            success: false,
            message: 'Terjadi kesalahan pada server.'
        });
    }
}
