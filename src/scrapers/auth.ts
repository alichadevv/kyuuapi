import axios, { AxiosError } from 'axios';
import crypto from 'crypto';

const key: string = 'AIzaSyDtG1AU22ErnQD60AzBAcaknySiz9_CEq0';
const idt: string = 'https://www.googleapis.com/identitytoolkit/v3/relyingparty';
const vfy: string = 'https://us-central1-alight-creative.cloudfunctions.net/verifyPurchase';

const dip = (): string => {
    return `${crypto.randomInt(1, 255)}.${crypto.randomInt(0, 255)}.${crypto.randomInt(0, 255)}.${crypto.randomInt(1, 255)}`;
};

const sp = (h: Record<string, string>): Record<string, string> => ({
    ...h,
    'x-forwarded-for': dip(),
    'x-real-ip': dip(),
    'client-ip': dip(),
    'x-client-ip': dip(),
    'x-originating-ip': dip(),
    'x-cluster-client-ip': dip()
});

const h1: Record<string, string> = {
    'content-type': 'application/json',
    'x-android-package': 'com.alightcreative.motion',
    'x-android-cert': 'ECA6BF91B8715A6F810ED0BBFC65B6CD578F52A8',
    'user-agent': 'dalvik/2.1.0 (linux; u; android 15; 23127pn0cc build/bp1a.250505.005)'
};

const h2: Record<string, string> = {
    'content-type': 'application/json; charset=utf-8',
    'user-agent': 'okhttp/3.12.1',
    'accept-encoding': 'gzip'
};

const bad = (e: unknown): string => {
    if (e instanceof AxiosError) {
        const d = e.response?.data;

        return d
            ? typeof d === 'object'
                ? JSON.stringify(d)
                : String(d)
            : e.message;
    }

    return e instanceof Error ? e.message : String(e);
};

function code(raw: string | null | undefined): string | null {
    if (!raw) return null;

    let s = String(raw).replace(/&amp;/g, '&');

    try {
        s = decodeURIComponent(s);
    } catch {}

    try {
        const u = new URL(s);
        let c = u.searchParams.get('oobCode');

        if (!c) {
            const n =
                u.searchParams.get('link') ||
                u.searchParams.get('q') ||
                u.searchParams.get('url');

            if (n) {
                try {
                    c = new URL(n).searchParams.get('oobCode');
                } catch {}
            }
        }

        if (c) return c.replace(/[^a-zA-Z0-9_-]/g, '');
    } catch {}

    const m = s.match(/oobCode=([a-zA-Z0-9_-]+)/i);

    if (m) return m[1];

    const t = raw.trim();

    if (/^[a-zA-Z0-9_-]{10,}$/.test(t) && !t.includes('://')) {
        return t;
    }

    return null;
}

/*async function link(email: string): Promise<{ ok: boolean; why?: string }> {
    try {
        await axios.post(`${idt}/getOobConfirmationCode?key=${key}`, {
            requestType: 6,
            email: email,
            androidInstallApp: true,
            canHandleCodeInApp: true,
            continueUrl: 'https://alightcreative.com?ui_sid=0366624874&ui_sd=0',
            iosBundleId: 'com.alightcreative.motion',
            androidPackageName: 'com.alightcreative.motion',
            androidMinimumVersion: '585',
            clientType: 'CLIENT_TYPE_ANDROID'
        }, { headers: h1 });

        return { ok: true };
    } catch (e: unknown) {
        return { ok: false, why: bad(e) };
    }
}
*/

async function link( email: string ): Promise<{ ok: boolean; why?: string }> {
    try {
        const response = await axios.post(
            `${idt}/getOobConfirmationCode?key=${key}`,
            {
                requestType: 6,
                email,
                androidInstallApp: true,
                canHandleCodeInApp: true,
                continueUrl: 'https://alightcreative.com?ui_sid=0366624874&ui_sd=0',
                iosBundleId: 'com.alightcreative.motion',
                androidPackageName: 'com.alightcreative.motion',
                androidMinimumVersion: '585',
                clientType: 'CLIENT_TYPE_ANDROID'
            },
            {
                headers: h1,
                timeout: 15000
            }
        );

        console.log('[LINK SUCCESS]', response.status);

        return { ok: true };

    } catch (e: unknown) {
        const reason = bad(e);

        console.error('[LINK ERROR]', reason);

        return {
            ok: false,
            why: reason
        };
    }
}

interface AuthResult {
    ok: boolean;
    email?: string;
    id?: string;
    ref?: string;
    uid?: string;
    baru?: boolean;
    raw: string
    user?: unknown;
    why?: string;
}

async function auth(email: string, raw: string): Promise<AuthResult> {
    const c = code(raw);

    if (!c) return { ok: false, why: 'code gak ada' };

    try {
        const a = await axios.post(`${idt}/emailLinkSignin?key=${key}`, {
            email: email,
            oobCode: c,
            clientType: 'CLIENT_TYPE_ANDROID'
        }, { headers: h1 });

        let u: unknown = null;

        try {
            const b = await axios.post(
                `${idt}/getAccountInfo?key=${key}`,
                { idToken: a.data.idToken },
                { headers: h1 }
            );

            u = b.data?.users?.[0] || null;
        } catch {}

        return {
            ok: true,
            email: email,
            id: a.data.idToken,
            ref: a.data.refreshToken,
            uid: a.data.localId,
            baru: !!a.data.isNewUser,
            user: u
        };
    } catch (e: unknown) {
        return { ok: false, why: bad(e) };
    }
}

interface ProResult {
    ok: boolean;
    order?: string;
    r?: unknown;
    why?: string;
}

async function pro(id: string): Promise<ProResult> {
    const o: string = 'kyuu-' + crypto.randomBytes(6).toString('hex');

    const b = {
        data: {
            productId: 'am.full.sub.annual.19q4',
            token: 'mmgaobamlahbbeccfplmbkbb.AO-J1OzqG0or_GJJIx-ms8GrTm-jaglCRfhQSRPUZKpl2YspYS-oN7_94uv8RC5vQbvd_Ios2pPDStZ2n7F0hLE3FiOU7HS3R6Fquulv5xLXFECSv4ctElw',
            skuType: 'subs',
            orderId: o
        }
    };

    const h: Record<string, string> = {
        ...h2,
        authorization: 'Bearer ' + id,
        'firebase-instance-id-token':
            'cSDnCyp3T-uwp07z3tL86T:APA91bFkmvvsHw5nnqa1SBFci-99DRsKClLiETdRrVcJjS5yBx1v_FbCb1d8WhBuea_zmwnYBktyTIzcRhN4b6uNOUur9wPc0gKXmJDoZic0LhNq5V2s0xI'
    };

    try {
        const r = await axios.post(vfy, b, { headers: h });

        return {
            ok: true,
            order: o,
            r: r.data
        };
    } catch (e: unknown) {
        return {
            ok: false,
            why: bad(e)
        };
    }
}



interface ReResult {
  ok: boolean;
  id?: string;
  ref?: string;
  why?: string;
}

async function re(ref: string): Promise<ReResult> {
  try {
    const r = await axios.post(
      `https://securetoken.googleapis.com/v1/token?key=${key}`,
      {
        grant_type: 'refresh_token',
        refresh_token: ref
      }
    );

    return {
      ok: true,
      id: r.data.id_token,
      ref: r.data.refresh_token
    };
  } catch (e: unknown) {
    return {
      ok: false,
      why: bad(e)
    };
  }
}

export { link, auth, re};