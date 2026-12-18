import { Request, Response } from 'express';
import auth from '../../src/scrapers/auth';

async function friendlyFirebaseError(errStr: unknown): string {
    if (!errStr || typeof errStr !== 'string') return 'Terjadi kesalahan autentikasi.';
    if (errStr.includes('INVALID_OOB_CODE')) return 'Kode magic link tidak valid atau sudah pernah digunakan.';
    if (errStr.includes('EXPIRED_OOB_CODE')) return 'Magic link telah kadaluarsa. Kirim ulang tautan baru.';
    if (errStr.includes('INVALID_EMAIL')) return 'Format email tidak valid.';
    if (errStr.includes('EMAIL_NOT_FOUND')) return 'Email tidak ditemukan. Kirim magic link terlebih dahulu.';
    if (errStr.includes('USER_DISABLED')) return 'Akun dinonaktifkan oleh admin.';
    if (errStr.includes('TOO_MANY_ATTEMPTS_TRY_LATER')) return 'Terlalu banyak percobaan. Coba lagi nanti.';
    if (errStr.includes('API_KEY_INVALID') || errStr.includes('API key not valid')) return 'FIREBASE_API_KEY tidak valid.';
    if (errStr.includes('Gagal mengekstrak oobCode')) return 'Format magic link tidak dikenali. Pastikan menempel seluruh URL dari email.';
    return errStr.length > 500 ? errStr.slice(0, 500) : errStr;
}

export default async function sendlinkHandler(req: Request, res: Response) {
    try {
        const email = String(req.body.email || '').trim();

        if (!email || !email.includes('@') || !email.includes('.')) {
            return res.status(400).json({
                success: false,
                message: 'email gak valid.'
            });
        }

        const em = email.toLowerCase();
        const r = await auth.link(em);

        if (!r.ok) {
            return res.status(400).json({
                success: false,
                message: friendlyFirebaseError(r.why),
                code: r.why
            });
        }

        return res.json({
            success: true,
            email: em,
            message: `link dikirim ke ${em}. cek inbox / spam.`
        });

    } catch (error) {
        console.error('Terlalu banyak percobaan. Coba lagi nanti.', error);

        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server.'
        });
    }
}