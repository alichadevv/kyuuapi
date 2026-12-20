
import { Request, Response } from 'express';
import axios from 'axios';

async function tiktokDl(url: string) {
    try {
        const { data } = await axios.get('https://tikwm.com/api/', {
            params: {
                url
            },
            headers: {
                'User-Agent': 'Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
                'Accept': 'application/json'
            },
            timeout: 30000
        });

        if (data.code !== 0 || !data.data) {
            throw new Error(data.msg || 'Failed to fetch TikTok video');
        }

        const info = data.data;

        return {
            title: info.title || '',
            duration: Number(info.duration || 0),

            author: {
                nickname: info.author?.nickname || '',
                username: info.author?.unique_id || '',
                avatar: info.author?.avatar || ''
            },

            video: {
                noWatermark: info.play || '',
                watermark: info.wmplay || '',
                cover: info.cover || ''
            },

            music: {
                title: info.music_info?.title || '',
                author: info.music_info?.author || '',
                url: info.music || ''
            },

            stats: {
                views: Number(info.play_count || 0),
                likes: Number(info.digg_count || 0),
                comments: Number(info.comment_count || 0),
                shares: Number(info.share_count || 0)
            }
        };

    } catch (error: any) {
        throw new Error(
            error.message || 'Failed to download TikTok video'
        );
    }
}

export default async function tiktokHandler(req: Request, res: Response) {
            })
    const url = (req.query.url || req.body?.url) as string;
    
    if (!url || !apikey) {
        return res.status(400).json({
            status: false,
            message: 'Query parameter "url" is required'
        });
    }

    try {
        const result = await tiktokDl(url);

        return res.json({
            status: true,
            creator: 'Kyuu',
            data: result
        });

    } catch (error: any) {
        return res.status(500).json({
            status: false,
            message: error.message
        });
    }
}
