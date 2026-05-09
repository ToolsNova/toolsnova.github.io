// ===== YOUTUBE TO MP4 CONVERTER - USING YOUR WORKING RAPIDAPI =====

document.addEventListener('DOMContentLoaded', function() {
    console.log('YouTube to MP4 Converter loaded');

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

    let currentVideoId = null;
    let currentVideoTitle = null;

    const RAPIDAPI_KEY = '4b36c31694msh1cdcec0b31dc05bp11f6f8jsn9c48a958e28f';
    const RAPIDAPI_HOST = 'youtube-mp36.p.rapidapi.com';

    function extractVideoId(url) {
        const patterns = [
            /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/,
            /youtube\.com\/embed\/([^/?]+)/,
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

    function showNotification(message, type = 'info') {
        if (window.showNotification) {
            window.showNotification(message, type);
        }
    }

    async function getVideoInfo(videoId) {
        try {
            const response = await fetch(`https://${RAPIDAPI_HOST}/dl?id=${videoId}`, {
                method: 'GET',
                headers: {
                    'x-rapidapi-host': RAPIDAPI_HOST,
                    'x-rapidapi-key': RAPIDAPI_KEY
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                return {
                    title: data.title,
                    channel: data.author,
                    duration: data.duration,
                    thumbnail: data.thumbnail,
                    videoId: videoId
                };
            }
        } catch (error) {
            console.log('API failed:', error);
        }
        
        // Fallback
        return {
            title: 'YouTube Video',
            channel: 'YouTube',
            duration: 0,
            thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
            videoId: videoId
        };
    }

    async function processConversion() {
        const url = videoUrlInput.value.trim();

        if (!url) {
            showError('Please enter a YouTube URL');
            return;
        }

        if (!isValidYouTubeUrl(url)) {
            showError('Invalid YouTube URL');
            return;
        }

        if (window.canUseTool && !window.canUseTool()) {
            showError('You have used all 3 guest tries. Please sign up for unlimited access!');
            setTimeout(() => { window.location.href = '../signup.html'; }, 2000);
            return;
        }

        const videoId = extractVideoId(url);
        currentVideoId = videoId;

        loading.style.display = 'block';
        resultCard.style.display = 'none';
        
        convertBtn.disabled = true;
        convertBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';

        try {
            const videoInfo = await getVideoInfo(videoId);
            currentVideoTitle = videoInfo.title;
            
            videoTitle.textContent = videoInfo.title?.substring(0, 100) || 'YouTube Video';
            videoChannel.textContent = videoInfo.channel || 'YouTube';
            videoThumbnail.src = videoInfo.thumbnail || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
            
            if (videoInfo.duration) {
                const minutes = Math.floor(videoInfo.duration / 60);
                const seconds = videoInfo.duration % 60;
                videoDuration.textContent = `Duration: ${minutes}:${seconds.toString().padStart(2, '0')}`;
            }

            loading.style.display = 'none';
            resultCard.style.display = 'block';
            downloadBtn.disabled = false;

            if (window.trackToolUse) {
                window.trackToolUse();
            }

        } catch (error) {
            loading.style.display = 'none';
            showError('Failed to load video');
        } finally {
            convertBtn.disabled = false;
            convertBtn.innerHTML = '<i class="fas fa-video"></i> Convert & Download MP4';
        }
    }

    function handleDownload() {
        if (!currentVideoId) {
            showError('No video loaded');
            return;
        }

        // Open y2mate (reliable download service)
        window.open(`https://www.y2mate.com/youtube/${currentVideoId}`, '_blank');
        showNotification('Download page opened. Select quality and download.', 'info');
    }

    convertBtn.addEventListener('click', processConversion);
    downloadBtn.addEventListener('click', handleDownload);
    videoUrlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') processConversion();
    });
});
