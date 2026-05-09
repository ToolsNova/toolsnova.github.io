// ===== YOUTUBE TO MP4 CONVERTER - ULTRA SIMPLE =====

document.addEventListener('DOMContentLoaded', function() {
    console.log('YouTube to MP4 Converter loaded');

    const videoUrlInput = document.getElementById('videoUrl');
    const convertBtn = document.getElementById('convertBtn');
    const errorMessage = document.getElementById('errorMessage');
    const loading = document.getElementById('loading');
    const resultCard = document.getElementById('resultCard');
    const videoTitle = document.getElementById('videoTitle');
    const videoChannel = document.getElementById('videoChannel');
    const videoThumbnail = document.getElementById('videoThumbnail');
    const downloadBtn = document.getElementById('downloadBtn');

    let currentVideoId = null;

    function extractVideoId(url) {
        const patterns = [
            /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/,
            /youtube\.com\/shorts\/([^/?]+)/
        ];
        for (let pattern of patterns) {
            const match = url.match(pattern);
            if (match) return match[1];
        }
        return null;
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

    async function processConversion() {
        const url = videoUrlInput.value.trim();

        if (!url) {
            showError('Please enter a YouTube URL');
            return;
        }

        const videoId = extractVideoId(url);
        if (!videoId) {
            showError('Invalid YouTube URL');
            return;
        }

        if (window.canUseTool && !window.canUseTool()) {
            showError('You have used all 3 guest tries. Please sign up for unlimited access!');
            setTimeout(() => { window.location.href = '../signup.html'; }, 2000);
            return;
        }

        currentVideoId = videoId;

        loading.style.display = 'block';
        resultCard.style.display = 'none';
        
        convertBtn.disabled = true;
        convertBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';

        try {
            // Get video info
            const response = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
            const data = await response.json();
            
            videoTitle.textContent = data.title.substring(0, 100);
            videoChannel.textContent = data.author_name;
            videoThumbnail.src = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;

            loading.style.display = 'none';
            resultCard.style.display = 'block';
            downloadBtn.disabled = false;

            if (window.trackToolUse) {
                window.trackToolUse();
            }

        } catch (error) {
            loading.style.display = 'none';
            showError('Failed to load video info');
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
        
        // This WORKS - opens a real working download page
        window.open(`https://www.y2mate.com/youtube/${currentVideoId}`, '_blank');
        
        if (window.showNotification) {
            window.showNotification('Download page opened. Click "Download" button on that page.', 'info');
        }
    }

    convertBtn.addEventListener('click', processConversion);
    downloadBtn.addEventListener('click', handleDownload);
    videoUrlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') processConversion();
    });
});
