/**
 * YouTube API Service
 * Handles all YouTube Data API v3 interactions
 */

const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;
const YOUTUBE_API_BASE_URL = 'https://www.googleapis.com/youtube/v3';

/**
 * Search for YouTube videos based on a query
 * @param {string} query - Search query (skill or course name)
 * @param {number} maxResults - Maximum number of results to return (default: 20)
 * @returns {Promise<Array>} Array of video objects
 */
const MOCK_VIDEOS = [
    {
        id: "Ke90Tje7VS0",
        title: "React Tutorial for Beginners",
        description: "Learn React in this complete course for beginners. You will learn the fundamentals of React...",
        thumbnail: "https://i.ytimg.com/vi/Ke90Tje7VS0/hqdefault.jpg",
        channelTitle: "Programming with Mosh",
        publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
        viewCount: "5200000",
        likeCount: "150000",
        duration: "PT2H25M",
        url: "https://www.youtube.com/watch?v=Ke90Tje7VS0"
    },
    {
        id: "rfscVS0vtbw",
        title: "Learn Python - Full Course for Beginners [Tutorial]",
        description: "This course will give you a full introduction into all of the core concepts in python...",
        thumbnail: "https://i.ytimg.com/vi/rfscVS0vtbw/hqdefault.jpg",
        channelTitle: "freeCodeCamp.org",
        publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 365).toISOString(),
        viewCount: "41000000",
        likeCount: "850000",
        duration: "PT4H26M",
        url: "https://www.youtube.com/watch?v=rfscVS0vtbw"
    },
    {
        id: "RBSGKlAvoiM",
        title: "Master Data Structures and Algorithms",
        description: "Definitive guide to Data Structures and Algorithms for coding interviews...",
        thumbnail: "https://i.ytimg.com/vi/RBSGKlAvoiM/hqdefault.jpg",
        channelTitle: "HackerRank",
        publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 120).toISOString(),
        viewCount: "350000",
        likeCount: "12000",
        duration: "PT1H12M",
        url: "https://www.youtube.com/watch?v=RBSGKlAvoiM"
    },
    {
        id: "kUMe1FH4CHE",
        title: "Learn HTML5 and CSS3 From Scratch",
        description: "HTML and CSS are the building blocks of the web...",
        thumbnail: "https://i.ytimg.com/vi/kUMe1FH4CHE/hqdefault.jpg",
        channelTitle: "freeCodeCamp.org",
        publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 60).toISOString(),
        viewCount: "8000000",
        likeCount: "120000",
        duration: "PT11H30M",
        url: "https://www.youtube.com/watch?v=kUMe1FH4CHE"
    }
];

export async function searchVideos(query, maxResults = 20) {
    if (!query || query.trim() === '') {
        throw new Error('Search query cannot be empty');
    }

    if (!YOUTUBE_API_KEY || YOUTUBE_API_KEY === 'YOUR_YOUTUBE_API_KEY_HERE') {
        console.warn('YouTube API key is not configured or invalid. Falling back to mock data for demonstration.');
        // Filter mock videos by query, or return all if no tight match
        const filtered = MOCK_VIDEOS.filter(v => 
            v.title.toLowerCase().includes(query.toLowerCase()) || 
            v.description.toLowerCase().includes(query.toLowerCase())
        );
        return filtered.length > 0 ? filtered : MOCK_VIDEOS;
    }

    try {
        const searchParams = new URLSearchParams({
            part: 'snippet',
            q: query,
            type: 'video',
            maxResults: maxResults,
            order: 'relevance',
            key: YOUTUBE_API_KEY,
            videoEmbeddable: 'true',
            safeSearch: 'moderate'
        });

        const searchResponse = await fetch(
            `${YOUTUBE_API_BASE_URL}/search?${searchParams.toString()}`
        );

        if (!searchResponse.ok) {
            const errorData = await searchResponse.json();
            // Fallback on API failure to prevent UI crash
            console.error('YouTube API quota exceeded or error, falling back to mock data:', errorData.error?.message);
            const filtered = MOCK_VIDEOS.filter(v => v.title.toLowerCase().includes(query.toLowerCase()));
            return filtered.length > 0 ? filtered : MOCK_VIDEOS;
        }

        const searchData = await searchResponse.json();

        if (!searchData.items || searchData.items.length === 0) {
            return [];
        }

        // Get video IDs to fetch additional statistics
        const videoIds = searchData.items.map(item => item.id.videoId).join(',');

        // Fetch video statistics (views, likes, etc.)
        const statsParams = new URLSearchParams({
            part: 'statistics,contentDetails',
            id: videoIds,
            key: YOUTUBE_API_KEY
        });

        const statsResponse = await fetch(
            `${YOUTUBE_API_BASE_URL}/videos?${statsParams.toString()}`
        );

        const statsData = statsResponse.ok ? await statsResponse.json() : null;

        // Combine search results with statistics
        const videos = searchData.items.map((item, index) => {
            const stats = statsData?.items?.[index]?.statistics || {};
            const contentDetails = statsData?.items?.[index]?.contentDetails || {};

            return {
                id: item.id.videoId,
                title: item.snippet.title,
                description: item.snippet.description,
                thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium?.url,
                channelTitle: item.snippet.channelTitle,
                publishedAt: item.snippet.publishedAt,
                viewCount: stats.viewCount || '0',
                likeCount: stats.likeCount || '0',
                duration: contentDetails.duration || 'N/A',
                url: `https://www.youtube.com/watch?v=${item.id.videoId}`
            };
        });

        return videos;
    } catch (error) {
        console.error('YouTube API Error:', error);
        // Last line of defense fallback
        return MOCK_VIDEOS;
    }
}

/**
 * Format view count to human-readable format
 * @param {string|number} count - View count
 * @returns {string} Formatted view count
 */
export function formatViewCount(count) {
    const num = parseInt(count, 10);

    if (isNaN(num)) return '0 views';

    if (num >= 1000000) {
        return `${(num / 1000000).toFixed(1)}M views`;
    } else if (num >= 1000) {
        return `${(num / 1000).toFixed(1)}K views`;
    }

    return `${num} views`;
}

/**
 * Format publish date to relative time
 * @param {string} dateString - ISO date string
 * @returns {string} Relative time string
 */
export function formatPublishDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now - date;
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) return 'Today';
    if (diffInDays === 1) return 'Yesterday';
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
    if (diffInDays < 365) return `${Math.floor(diffInDays / 30)} months ago`;

    return `${Math.floor(diffInDays / 365)} years ago`;
}

/**
 * Parse ISO 8601 duration to readable format
 * @param {string} duration - ISO 8601 duration string (e.g., "PT15M33S")
 * @returns {string} Formatted duration
 */
export function formatDuration(duration) {
    if (!duration || duration === 'N/A') return 'N/A';

    const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);

    if (!match) return 'N/A';

    const hours = (match[1] || '').replace('H', '');
    const minutes = (match[2] || '').replace('M', '');
    const seconds = (match[3] || '').replace('S', '');

    let result = '';

    if (hours) result += `${hours}:`;
    if (minutes) result += hours ? minutes.padStart(2, '0') : minutes;
    else result += '0';
    result += ':';
    result += seconds ? seconds.padStart(2, '0') : '00';

    return result;
}
