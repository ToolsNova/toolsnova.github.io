// ===== YOUTUBE TO MP4 CONVERTER =====

document.addEventListener('DOMContentLoaded', function() {
    console.log('YouTube to MP4 Converter loaded');

    // API Configuration (use same RapidAPI or different service for video)
    const RAPIDAPI_KEY = '4b36c31694msh1cdcec0b31dc05bp11f6f8jsn9c48a958e28f';
    const RAPIDAPI_HOST = 'youtube-video-download-info.p.rapidapi.com';

    // DOM elements
    const videoUrlInput = document.getElementById('videoUrl');
    const convertBtn = document.getElementById('convertBtn');
    const errorMessage = document.getElementById('errorMessage');
    const loading = document.getElementById('loading');
    const resultCard = document.getElementById('resultCard');
    const videoTitle = document.getElementById('videoTitle');
    const videoDuration = document.getElementById('videoDuration');
    const videoChannel = document.getElementById('videoChannel');
    const videoThumbnail = document.getElementById('videoThumbnail');
    const fileSize = document.getElementById('fileSize');
    const downloadBtn = document.getElementById('downloadBtn');
    const qualityRadios = document.querySelectorAll('input[name="quality"]');

    let currentVideoData = null;
    let currentVideoId = null;

    // Extract video ID from YouTube URL
    function extractVideoId(url) {
        const patterns = [
            /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/,
            /youtube\.com\/embed\/([^/?]+)/,
            /youtube\.com\/v\/([^/?]+)/,
            /youtube\.com\/shorts\/([^/?]+)/
        ];

        for (let pattern of patterns) {
            const match = url.match(pattern);
            if (match) return match[1];
        }
        return null;
    }

    function isValidYouTubeUrl(url) {
        return extractVideoId(url) !== null;
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        loading.style.display = 'none';
        resultCard.style.display = 'none';

        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 5000);
    }

    function formatDuration(seconds) {
        if (!seconds) return '--:--';
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    // Get video info from YouTube API
    async function getVideoInfo(videoId) {
        try {
            // First, get video info using YouTube API
            const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${videoId}&key=YOUR_YOUTUBE_API_KEY`);
            
            if (!response.ok) {
                throw new Error('Failed to fetch video info');
            }
            
            const data = await response.json();
            
            if (data.items && data.items.length > 0) {
                const item = data.items[0];
                return {
                    title: item.snippet.title,
                    channel: item.snippet.channelTitle,
                    duration: parseDuration(item.contentDetails.duration),
                    thumbnail: item.snippet.thumbnails.high.url || item.snippet.thumbnails.medium.url,
                    videoId: videoId
                };
            } else {
                throw new Error('Video not found');
            }
        } catch (error) {
            console.error('Error fetching video info:', error);
            // Fallback to basic info
            return {
                title: 'YouTube Video',
                channel: 'YouTube',
                duration: 0,
                thumbnail: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
                videoId: videoId
            };
        }
    }

    // Parse ISO 8601 duration
    function parseDuration(duration) {
        const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
        const hours = (match[1] ? parseInt(match[1]) : 0);
        const minutes = (match[2] ? parseInt(match[2]) : 0);
        const seconds = (match[3] ? parseInt(match[3]) : 0);
        return hours * 3600 + minutes * 60 + seconds;
    }

    // Get download URL for selected quality
    async function getDownloadUrl(videoId, quality) {
        // This is a placeholder - you'll need to use a video download API
        // Options: y2mate, savefrom.net API, or a custom backend
        
        // For now, redirect to a service (in production, use a proper API)
        const qualityMap = {
            '360p': '18',  // 360p MP4
            '720p': '22',  // 720p MP4
            '1080p': '37'  // 1080p MP4
        };
        
        const itag = qualityMap[quality] || '18';
        
        // Using a free API (replace with your own backend in production)
        const downloadUrl = `https://www.y2mate.com/mates/en740/analyze/ajax`;
        
        return {
            url: `https://www.youtube.com/watch?v=${videoId}`,
            itag: itag,
            quality: quality
        };
    }

    // Main conversion function
    async function processConversion() {
        const url = videoUrlInput.value.trim();

        if (!url) {
            showError('Please enter a YouTube URL');
            return;
        }

        if (!isValidYouTubeUrl(url)) {
            showError('Invalid YouTube URL. Please check the format.');
            return;
        }

        // ✅ Check guest limit using global function
        if (window.canUseTool && !window.canUseTool()) {
            showError('You have used all 3 guest tries. Please sign up for unlimited access!');
            setTimeout(() => { window.location.href = '../signup.html'; }, 2000);
            return;
        }

        const videoId = extractVideoId(url);
        currentVideoId = videoId;

        // Show loading
        loading.style.display = 'block';
        resultCard.style.display = 'none';
        errorMessage.style.display = 'none';

        try {
            // Get video info
            const videoInfo = await getVideoInfo(videoId);
            
            currentVideoData = videoInfo;

            // Update UI
            videoTitle.textContent = videoInfo.title;
            videoChannel.textContent = videoInfo.channel;
            videoThumbnail.src = videoInfo.thumbnail;
            videoDuration.textContent = `Duration: ${formatDuration(videoInfo.duration)}`;

            // Estimate file size
            const durationSec = videoInfo.duration || 180;
            let selectedQuality = '360p';
            qualityRadios.forEach(radio => {
                if (radio.checked) selectedQuality = radio.value;
            });
            
            // Rough estimate: ~1.5MB per minute for 360p, ~5MB for 720p, ~10MB for 1080p
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (durationSec / 60 * sizePerMin).toFixed(1);
            fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;

            // Hide loading, show result
            loading.style.display = 'none';
            resultCard.style.display = 'block';

            // ✅ Track usage after successful load
            if (window.trackToolUse) {
                window.trackToolUse();
            }

        } catch (error) {
            console.error('Error:', error);
            loading.style.display = 'none';
            showError('Failed to process video. Please try again.');
        }
    }

    // Handle download
    async function handleDownload() {
        if (!currentVideoId) {
            showError('No video loaded. Please convert a video first.');
            return;
        }

        let selectedQuality = '360p';
        qualityRadios.forEach(radio => {
            if (radio.checked) selectedQuality = radio.value;
        });

        // Show download notification
        if (window.showNotification) {
            window.showNotification('Preparing download...', 'info');
        }

        try {
            // Get download URL (in production, use your API)
            const downloadData = await getDownloadUrl(currentVideoId, selectedQuality);
            
            // Open download in new tab
            window.open(`https://www.youtube.com/watch?v=${currentVideoId}`, '_blank');
            
            if (window.showNotification) {
                window.showNotification('Video opened. Right-click to save as MP4.', 'success');
            }
        } catch (error) {
            console.error('Download error:', error);
            showError('Failed to prepare download. Please try again.');
        }
    }

    // Update file size when quality changes
    function updateFileSize() {
        if (resultCard.style.display === 'block' && currentVideoData && currentVideoData.duration) {
            const durationSec = currentVideoData.duration;
            let selectedQuality = '360p';
            qualityRadios.forEach(radio => {
                if (radio.checked) selectedQuality = radio.value;
            });
            
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (durationSec / 60 * sizePerMin).toFixed(1);
            fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;
        }
    }

    // Event listeners
    convertBtn.addEventListener('click', processConversion);
    downloadBtn.addEventListener('click', handleDownload);

    qualityRadios.forEach(radio => {
        radio.addEventListener('change', updateFileSize);
    });

    videoUrlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            processConversion();
        }
    });
});

// Note: You'll need to replace YOUR_YOUTUBE_API_KEY with an actual YouTube Data API v3 key
// Get one from: https://console.cloud.google.com/apis/library/youtube.googleapis.com