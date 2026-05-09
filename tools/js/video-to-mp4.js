// ===== YOUTUBE TO MP4 CONVERTER - DEBUG VERSION =====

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
    let currentDownloadUrl = null;

    const RAPIDAPI_KEY = '4b36c31694msh1cdcec0b31dc05bp11f6f8jsn9c48a958e28f';
    const RAPIDAPI_HOST = 'social-media-video-downloader.p.rapidapi.com';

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
        let notification = document.getElementById('globalNotification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'globalNotification';
            notification.className = 'global-notification';
            document.body.appendChild(notification);
            
            if (!document.getElementById('notificationStyle')) {
                const style = document.createElement('style');
                style.id = 'notificationStyle';
                style.textContent = `
                    .global-notification {
                        position: fixed;
                        top: 80px;
                        right: 30px;
                        background: #fff;
                        border: 1px solid #e5e7eb;
                        border-radius: 12px;
                        padding: 14px 24px;
                        display: flex;
                        align-items: center;
                        gap: 12px;
                        box-shadow: 0 10px 25px -5px rgba(0,0,0,0.2);
                        z-index: 10002;
                        transform: translateX(400px);
                        transition: transform 0.3s ease;
                        font-size: 0.9rem;
                        font-weight: 500;
                        min-width: 280px;
                    }
                    .global-notification.show { transform: translateX(0); }
                    .global-notification.success { border-left: 4px solid #10b981; }
                    .global-notification.success i { color: #10b981; }
                    .global-notification.error { border-left: 4px solid #ef4444; }
                    .global-notification.error i { color: #ef4444; }
                    .global-notification.warning { border-left: 4px solid #f59e0b; }
                    .global-notification.warning i { color: #f59e0b; }
                `;
                document.head.appendChild(style);
            }
        }
        
        let icon = 'fa-info-circle';
        if (type === 'success') icon = 'fa-check-circle';
        if (type === 'error') icon = 'fa-exclamation-circle';
        if (type === 'warning') icon = 'fa-exclamation-triangle';
        
        notification.innerHTML = `<i class="fas ${icon}"></i><span>${message}</span>`;
        notification.className = `global-notification ${type}`;
        void notification.offsetWidth;
        notification.classList.add('show');
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }

    async function getVideoFromAPI(videoId) {
        try {
            const apiUrl = `https://${RAPIDAPI_HOST}/youtube/v3/video/details?videoId=${videoId}&urlAccess=normal&renderableFormats=720p%2Chighres&getTranscript=false`;
            
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'x-rapidapi-host': RAPIDAPI_HOST,
                    'x-rapidapi-key': RAPIDAPI_KEY
                }
            });
            
            const data = await response.json();
            console.log('===== FULL API RESPONSE =====');
            console.log(JSON.stringify(data, null, 2));
            console.log('=============================');
            
            // DEBUG: Log the contents array details
            if (data.contents && data.contents.length > 0) {
                console.log('Contents[0] structure:', data.contents[0]);
                console.log('All keys in content:', Object.keys(data.contents[0]));
            }
            
            // Extract video info from metadata
            const metadata = data.metadata || {};
            const videoInfo = {
                title: metadata.title || 'YouTube Video',
                channel: metadata.author || metadata.channelTitle || 'YouTube',
                duration: metadata.duration || 0,
                thumbnail: metadata.thumbnail || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
            };
            
            // Try to extract download URL from contents
            let downloadUrl = null;
            const contents = data.contents || [];
            
            if (contents.length > 0) {
                const content = contents[0];
                // Check various possible locations for the URL
                if (content.url) downloadUrl = content.url;
                else if (content.link) downloadUrl = content.link;
                else if (content.downloadUrl) downloadUrl = content.downloadUrl;
                else if (content.video) downloadUrl = content.video;
                else if (content.source) downloadUrl = content.source;
                
                // If not found, look for nested objects
                if (!downloadUrl) {
                    for (const key in content) {
                        if (typeof content[key] === 'object' && content[key] !== null) {
                            if (content[key].url) downloadUrl = content[key].url;
                            if (content[key].link) downloadUrl = content[key].link;
                        }
                    }
                }
            }
            
            console.log('Extracted download URL:', downloadUrl);
            
            return {
                success: true,
                videoInfo: videoInfo,
                downloadUrl: downloadUrl
            };
            
        } catch (error) {
            console.error('API Error:', error);
            return { success: false, error: error.message };
        }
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
        convertBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

        try {
            const result = await getVideoFromAPI(videoId);
            
            if (result.success) {
                currentVideoTitle = result.videoInfo.title;
                currentDownloadUrl = result.downloadUrl;
                
                videoTitle.textContent = result.videoInfo.title.substring(0, 100);
                videoChannel.textContent = result.videoInfo.channel;
                videoThumbnail.src = result.videoInfo.thumbnail;
                
                if (result.videoInfo.duration) {
                    const mins = Math.floor(result.videoInfo.duration / 60);
                    const secs = result.videoInfo.duration % 60;
                    videoDuration.textContent = `Duration: ${mins}:${secs.toString().padStart(2, '0')}`;
                }

                let selectedQuality = '360p';
                qualityRadios.forEach(radio => {
                    if (radio.checked) selectedQuality = radio.value;
                });
                
                const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
                const estSizeMB = (3 * sizePerMin).toFixed(1);
                fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;
                
                if (currentDownloadUrl) {
                    showNotification('✅ Video ready! Click download.', 'success');
                } else {
                    showNotification('⚠️ Video loaded, but download URL not found. Check console.', 'warning');
                }
                
                loading.style.display = 'none';
                resultCard.style.display = 'block';
                downloadBtn.disabled = false;
                
                if (window.trackToolUse) {
                    window.trackToolUse();
                }
            }
        } catch (error) {
            loading.style.display = 'none';
            showError('Failed to process video');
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

        if (currentDownloadUrl) {
            const filename = `${(currentVideoTitle || 'video').replace(/[^a-z0-9]/gi, '_').substring(0, 50)}.mp4`;
            const link = document.createElement('a');
            link.href = currentDownloadUrl;
            link.download = filename;
            link.target = '_blank';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showNotification('Download started!', 'success');
        } else {
            showError('No download URL available. Check console for API response.');
        }
    }

    convertBtn.addEventListener('click', processConversion);
    downloadBtn.addEventListener('click', handleDownload);
    videoUrlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') processConversion();
    });
});
