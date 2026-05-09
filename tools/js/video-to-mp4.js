// ===== YOUTUBE TO MP4 CONVERTER - DIRECT API VERSION (NO WORKER) =====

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
    let currentDownloadUrl = null;

    // YOUR API CREDENTIALS
    const RAPIDAPI_KEY = '4b36c31694msh1cdcec0b31dc05bp11f6f8jsn9c48a958e28f';
    const RAPIDAPI_HOST = 'youtube-media-downloader.p.rapidapi.com';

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

    function showNotification(message, type) {
        type = type || 'info';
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
        
        notification.innerHTML = '<i class="fas ' + icon + '"></i><span>' + message + '</span>';
        notification.className = 'global-notification ' + type;
        setTimeout(() => { notification.classList.add('show'); }, 10);
        setTimeout(() => { notification.classList.remove('show'); }, 3000);
    }

    function formatDuration(seconds) {
        if (!seconds) return '--:--';
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return minutes + ':' + (remainingSeconds < 10 ? '0' : '') + remainingSeconds;
    }

    // Get video info from the API (no worker)
    async function getVideoData(videoId) {
        try {
            const apiUrl = `https://${RAPIDAPI_HOST}/dl?id=${videoId}`;
            
            console.log('Calling API:', apiUrl);
            
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'x-rapidapi-host': RAPIDAPI_HOST,
                    'x-rapidapi-key': RAPIDAPI_KEY
                }
            });
            
            if (!response.ok) {
                throw new Error(`API returned ${response.status}`);
            }
            
            const data = await response.json();
            console.log('API Response:', data);
            
            // Extract video info
            const videoInfo = {
                title: data.title || 'YouTube Video',
                channel: data.author || 'YouTube',
                duration: data.duration || 0,
                thumbnail: data.thumbnail || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
            };
            
            // Get download URL
            let downloadUrl = data.link || data.url || data.downloadUrl || null;
            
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
        errorMessage.style.display = 'none';
        
        convertBtn.disabled = true;
        convertBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';

        try {
            const videoData = await getVideoData(videoId);
            
            if (videoData.success) {
                currentVideoTitle = videoData.videoInfo.title;
                currentDownloadUrl = videoData.downloadUrl;
                
                videoTitle.textContent = videoData.videoInfo.title.substring(0, 100);
                videoChannel.textContent = videoData.videoInfo.channel;
                videoThumbnail.src = videoData.videoInfo.thumbnail;
                
                if (videoData.videoInfo.duration) {
                    videoDuration.textContent = 'Duration: ' + formatDuration(videoData.videoInfo.duration);
                }

                let selectedQuality = '360p';
                for (let i = 0; i < qualityRadios.length; i++) {
                    if (qualityRadios[i].checked) {
                        selectedQuality = qualityRadios[i].value;
                        break;
                    }
                }
                
                const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
                const estSizeMB = (3 * sizePerMin).toFixed(1);
                fileSize.textContent = 'Estimated size: ~' + estSizeMB + ' MB (' + selectedQuality + ')';

                loading.style.display = 'none';
                resultCard.style.display = 'block';
                downloadBtn.disabled = false;
                
                if (currentDownloadUrl) {
                    showNotification('✅ Video ready! Click download.', 'success');
                } else {
                    showNotification('⚠️ Video loaded. Download will open in new tab.', 'info');
                }
                
                if (window.trackToolUse) {
                    window.trackToolUse();
                }
            } else {
                throw new Error('No video data');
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

    async function handleDownload() {
        if (!currentVideoId) {
            showError('No video loaded. Please convert a video first.');
            return;
        }

        downloadBtn.disabled = true;
        downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Preparing...';

        try {
            let downloadUrl = currentDownloadUrl;
            
            // If no cached URL, fetch fresh from API
            if (!downloadUrl) {
                const videoData = await getVideoData(currentVideoId);
                downloadUrl = videoData.downloadUrl;
            }
            
            if (downloadUrl) {
                const filename = (currentVideoTitle || 'youtube-video').replace(/[^a-z0-9]/gi, '_').substring(0, 50) + '.mp4';
                
                // Direct download - NO WORKER
                const link = document.createElement('a');
                link.href = downloadUrl;
                link.download = filename;
                link.target = '_blank';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                showNotification('Download started!', 'success');
            } else {
                // Fallback to savefrom.net
                window.open('https://en.savefrom.net/1/?url=https://www.youtube.com/watch?v=' + currentVideoId, '_blank');
                showNotification('Download page opened. Click the download button.', 'info');
            }
        } catch (error) {
            console.error('Download error:', error);
            showError('Failed to get download link. Please try again.');
        } finally {
            downloadBtn.disabled = false;
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download MP4';
        }
    }

    function updateFileSize() {
        if (resultCard.style.display === 'block') {
            let selectedQuality = '360p';
            for (let i = 0; i < qualityRadios.length; i++) {
                if (qualityRadios[i].checked) {
                    selectedQuality = qualityRadios[i].value;
                    break;
                }
            }
            
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (3 * sizePerMin).toFixed(1);
            fileSize.textContent = 'Estimated size: ~' + estSizeMB + ' MB (' + selectedQuality + ')';
        }
    }

    // Event listeners
    convertBtn.addEventListener('click', processConversion);
    downloadBtn.addEventListener('click', handleDownload);
    
    for (let i = 0; i < qualityRadios.length; i++) {
        qualityRadios[i].addEventListener('change', updateFileSize);
    }
    
    videoUrlInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            processConversion();
        }
    });
});
