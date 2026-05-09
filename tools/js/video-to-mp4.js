// ===== YOUTUBE TO MP4 CONVERTER - FULLY WORKING =====

document.addEventListener('DOMContentLoaded', function() {
    console.log('YouTube to MP4 Converter loaded');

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

    let currentVideoId = null;
    let currentVideoTitle = null;
    let currentDownloadUrls = {};

    // Your API credentials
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

    // Fixed notification function
    function showNotification(message, type = 'info') {
        let notification = document.getElementById('globalNotification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'globalNotification';
            notification.className = 'global-notification';
            document.body.appendChild(notification);
            
            // Add styles if not present
            if (!document.getElementById('notificationStyle')) {
                const style = document.createElement('style');
                style.id = 'notificationStyle';
                style.textContent = `
                    .global-notification {
                        position: fixed;
                        top: 80px;
                        right: 30px;
                        background: var(--bg-primary, #fff);
                        border: 1px solid var(--border, #e5e7eb);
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
                    @media (max-width: 768px) {
                        .global-notification { top: 70px; right: 20px; left: 20px; transform: translateY(-100px); min-width: auto; }
                        .global-notification.show { transform: translateY(0); }
                    }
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
        
        // Force reflow
        void notification.offsetWidth;
        
        notification.classList.add('show');
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }

    function formatDuration(seconds) {
        if (!seconds) return '--:--';
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    // Get video details from API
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
            console.log('API Response:', data);
            
            // Extract video info from metadata
            const metadata = data.metadata || {};
            const videoInfo = {
                title: metadata.title || 'YouTube Video',
                channel: metadata.author || metadata.channelTitle || 'YouTube',
                duration: metadata.duration || 0,
                thumbnail: metadata.thumbnail || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
            };
            
            // Extract download URLs from contents array
            const contents = data.contents || [];
            const downloadUrls = {};
            
            for (const item of contents) {
                if (item.url && (item.hasVideo || item.type === 'video' || item.ext === 'mp4')) {
                    const quality = (item.quality || item.label || '').toLowerCase();
                    const url = item.url;
                    
                    if (quality.includes('360') || quality.includes('low') || item.itag === '18') {
                        downloadUrls['360p'] = url;
                    }
                    if (quality.includes('720') || quality.includes('hd') || item.itag === '22') {
                        downloadUrls['720p'] = url;
                    }
                    if (quality.includes('1080') || quality.includes('full hd') || item.itag === '37') {
                        downloadUrls['1080p'] = url;
                    }
                }
            }
            
            // If no quality-specific URLs, use the first available
            if (Object.keys(downloadUrls).length === 0 && contents.length > 0) {
                const firstVideo = contents.find(item => item.url);
                if (firstVideo) {
                    downloadUrls['360p'] = firstVideo.url;
                    downloadUrls['720p'] = firstVideo.url;
                    downloadUrls['1080p'] = firstVideo.url;
                }
            }
            
            console.log('Extracted download URLs:', downloadUrls);
            
            return {
                success: true,
                videoInfo: videoInfo,
                downloadUrls: downloadUrls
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
            showError('Invalid YouTube URL. Please check the format.');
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
        errorMessage.style.display = 'none';
        
        convertBtn.disabled = true;
        convertBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

        try {
            const result = await getVideoFromAPI(videoId);
            
            if (result.success) {
                currentVideoTitle = result.videoInfo.title;
                currentDownloadUrls = result.downloadUrls;
                
                videoTitle.textContent = result.videoInfo.title.substring(0, 100);
                videoChannel.textContent = result.videoInfo.channel;
                videoThumbnail.src = result.videoInfo.thumbnail;
                
                if (result.videoInfo.duration) {
                    videoDuration.textContent = `Duration: ${formatDuration(result.videoInfo.duration)}`;
                }

                // Estimate file size
                let selectedQuality = '360p';
                qualityRadios.forEach(radio => {
                    if (radio.checked) selectedQuality = radio.value;
                });
                
                const durationSec = result.videoInfo.duration || 180;
                const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
                const estSizeMB = (durationSec / 60 * sizePerMin).toFixed(1);
                fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;
                
                if (currentDownloadUrls['360p'] || currentDownloadUrls['720p'] || currentDownloadUrls['1080p']) {
                    showNotification('✅ Video ready! Click download to save MP4.', 'success');
                } else {
                    showNotification('⚠️ Video info loaded, but download URLs not available.', 'warning');
                }
                
                loading.style.display = 'none';
                resultCard.style.display = 'block';
                downloadBtn.disabled = false;
                
                if (window.trackToolUse) {
                    window.trackToolUse();
                }
            } else {
                throw new Error(result.error || 'API failed');
            }
        } catch (error) {
            console.error('Error:', error);
            loading.style.display = 'none';
            showError('Failed to process video. Please try again.');
        } finally {
            convertBtn.disabled = false;
            convertBtn.innerHTML = '<i class="fas fa-video"></i> Convert & Download MP4';
        }
    }

    function downloadFile(url, filename) {
        try {
            // Create anchor element
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.target = '_blank';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showNotification('📥 Download started!', 'success');
            return true;
        } catch (error) {
            // Fallback: open in new tab
            window.open(url, '_blank');
            showNotification('Video opened in new tab. Right-click to save.', 'info');
            return false;
        }
    }

    async function handleDownload() {
        if (!currentVideoId) {
            showError('No video loaded. Please convert a video first.');
            return;
        }

        let selectedQuality = '360p';
        qualityRadios.forEach(radio => {
            if (radio.checked) selectedQuality = radio.value;
        });

        downloadBtn.disabled = true;
        downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Preparing...';

        try {
            let downloadUrl = currentDownloadUrls[selectedQuality];
            
            if (downloadUrl) {
                const filename = `${(currentVideoTitle || 'youtube-video').replace(/[^a-z0-9]/gi, '_').substring(0, 50)}_${selectedQuality}.mp4`;
                downloadFile(downloadUrl, filename);
            } else {
                showError(`No ${selectedQuality} download available. Try a different quality.`);
            }
        } catch (error) {
            console.error('Download error:', error);
            showError('Failed to prepare download. Please try again.');
        } finally {
            downloadBtn.disabled = false;
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download MP4';
        }
    }

    function updateFileSize() {
        if (resultCard.style.display === 'block') {
            let selectedQuality = '360p';
            qualityRadios.forEach(radio => {
                if (radio.checked) selectedQuality = radio.value;
            });
            
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (3 * sizePerMin).toFixed(1);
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
        if (e.key === 'Enter') processConversion();
    });
});
