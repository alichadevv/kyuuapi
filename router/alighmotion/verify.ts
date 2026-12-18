import { Request, Response } from 'express';
import auth from '../../src/scrapers/auth';
import { incrementStats, getStats } from '../../src/scrapers/stats';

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

export default async function verifyHandler(req: Request, res: Response) {
    const { email, magicLink } = req.body;

    if (!email || !email.includes('@')) {
        return res.status(400).json({
            success: false,
            message: 'email wajib diisi.'
        });
    }

    if (!magicLink || !magicLink.trim()) {
        return res.status(400).json({
            success: false,
            message: 'link dari email wajib diisi.'
        });
    }

    const em = email.trim().toLowerCase();
    const v = await auth.auth(em, magicLink.trim());

    if (!v.ok) {
        return res.status(400).json({
            success: false,
            message: friendlyFirebaseError(v.why),
            code: v.why
        });
    }

    const uid = v.uid || v.user?.localId || '-';

    const premium = await auth.pro(v.id);
    const stats = premium.ok ? incrementStats() : getStats();

    const now = new Date();
    const until = new Date();
    until.setFullYear(until.getFullYear() + 1);

    return res.json({
        success: true,
        message: premium.ok
            ? 'verifikasi berhasil, premium aktif.'
            : 'login berhasil, aktivasi premium gagal.',
        data: {
            stats: stats,
            uid: v.uid,
            email: v.user?.email || em,
            emailVerified: v.user?.emailVerified ?? true,
            displayName: v.user?.displayName || null,
            photoUrl: v.user?.photoUrl || null,
            createdAt: v.user?.createdAt
                ? new Date(Number(v.user.createdAt)).toISOString()
                : null,
            lastLoginAt: v.user?.lastLoginAt
                ? new Date(Number(v.user.lastLoginAt)).toISOString()
                : now.toISOString(),
            isNewUser: v.baru,
            status: premium.ok ? 'ACTIVE' : 'INACTIVE',
            membershipStatus: premium.ok
                ? 'PREMIUM_ACTIVE'
                : 'LOGIN_ONLY',
            planName: 'Alight Motion Pro / Member',
            subscriptionType: 'Yearly VIP License',
            orderId: premium.order || null,
            activatedAt: now.toISOString(),
            validUntil: until.toLocaleDateString('id-ID', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }),
            validUntilTimestamp: until.getTime(),
            tokenType: 'Bearer',
            idToken: v.id,
            refreshToken: v.ref,
            premiumResponse: premium.ok ? premium.r : null,
            premiumError: premium.ok ? null : premium.why,
            profile: v.user || null
        }
    });
}