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
                
                // ===== FIXED: Extract download URL from contents[0].videos =====
                const downloadUrls = {};
                
                if (data.contents && data.contents.length > 0) {
                    const videos = data.contents[0].videos || [];
                    
                    for (const video of videos) {
                        const label = video.label || '';
                        const url = video.url;
                        
                        if (label.includes('360') || label.includes('Low')) {
                            downloadUrls['360p'] = url;
                        }
                        if (label.includes('720')) {
                            downloadUrls['720p'] = url;
                        }
                        if (label.includes('1080')) {
                            downloadUrls['1080p'] = url;
                        }
                    }
                    
                    // Also check for adaptive formats if available
                    const adaptiveFormats = data.contents[0].adaptiveFormats || [];
                    for (const format of adaptiveFormats) {
                        const label = format.label || '';
                        const url = format.url;
                        
                        if (label.includes('360') && !downloadUrls['360p']) downloadUrls['360p'] = url;
                        if (label.includes('720') && !downloadUrls['720p']) downloadUrls['720p'] = url;
                        if (label.includes('1080') && !downloadUrls['1080p']) downloadUrls['1080p'] = url;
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
        downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Getting fresh link...';

        try {
            // Fetch a FRESH download URL from API (not using cached one)
            const apiUrl = `https://${RAPIDAPI_HOST}/youtube/v3/video/details?videoId=${currentVideoId}&urlAccess=normal&renderableFormats=720p%2Chighres&getTranscript=false`;
            
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'x-rapidapi-host': RAPIDAPI_HOST,
                    'x-rapidapi-key': RAPIDAPI_KEY
                }
            });
            
            const data = await response.json();
            
            // Extract fresh download URL for selected quality
            let downloadUrl = null;
            
            if (data.contents && data.contents.length > 0) {
                const videos = data.contents[0].videos || [];
                
                for (const video of videos) {
                    const label = video.label || '';
                    if (selectedQuality === '360p' && label.includes('360')) {
                        downloadUrl = video.url;
                        break;
                    }
                    if (selectedQuality === '720p' && label.includes('720')) {
                        downloadUrl = video.url;
                        break;
                    }
                    if (selectedQuality === '1080p' && label.includes('1080')) {
                        downloadUrl = video.url;
                        break;
                    }
                }
            }
            
            if (downloadUrl) {
                const filename = `${(currentVideoTitle || 'youtube-video').replace(/[^a-z0-9]/gi, '_').substring(0, 50)}_${selectedQuality}.mp4`;
                
                // Try to download using anchor tag
                const link = document.createElement('a');
                link.href = downloadUrl;
                link.download = filename;
                link.target = '_blank';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                showNotification('Download started!', 'success');
            } else {
                showError(`No ${selectedQuality} download available. Try a different quality.`);
            }
            
        } catch (error) {
            console.error('Download error:', error);
            showError('Failed to get download link. Please try again.');
        } finally {
            downloadBtn.disabled = false;
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download MP4';
        }
    }
