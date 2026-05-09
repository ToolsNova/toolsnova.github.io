// ===== YOUTUBE TO MP4 CONVERTER - WORKING WITH PROXY =====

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
        
        notification.innerHTML = '<i class="fas ' + icon + '"></i><span>' + message + '</span>';
        notification.className = 'global-notification ' + type;
        setTimeout(function() { notification.classList.add('show'); }, 10);
        setTimeout(function() { notification.classList.remove('show'); }, 3000);
    }

    async function getVideoInfo(videoId) {
        try {
            const apiUrl = 'https://' + RAPIDAPI_HOST + '/youtube/v3/video/details?videoId=' + videoId + '&urlAccess=normal&renderableFormats=720p%2Chighres&getTranscript=false';
            
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'x-rapidapi-host': RAPIDAPI_HOST,
                    'x-rapidapi-key': RAPIDAPI_KEY
                }
            });
            
            const data = await response.json();
            console.log('API Response:', data);
            
            const metadata = data.metadata || {};
            
            // Get download links
            const downloadLinks = {};
            if (data.contents && data.contents.length > 0 && data.contents[0].videos) {
                const videos = data.contents[0].videos;
                for (let i = 0; i < videos.length; i++) {
                    const label = videos[i].label || '';
                    const url = videos[i].url;
                    if (label.includes('360')) downloadLinks['360p'] = url;
                    if (label.includes('720')) downloadLinks['720p'] = url;
                    if (label.includes('1080')) downloadLinks['1080p'] = url;
                }
            }
            
            return {
                title: metadata.title || 'YouTube Video',
                channel: metadata.author || 'YouTube',
                duration: metadata.duration || 0,
                thumbnail: metadata.thumbnail || 'https://img.youtube.com/vi/' + videoId + '/maxresdefault.jpg',
                downloadLinks: downloadLinks
            };
            
        } catch (error) {
            console.error('API Error:', error);
            return null;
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
            setTimeout(function() { window.location.href = '../signup.html'; }, 2000);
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
            
            if (videoInfo) {
                currentVideoTitle = videoInfo.title;
                window.currentDownloadLinks = videoInfo.downloadLinks;
                
                videoTitle.textContent = videoInfo.title.substring(0, 100);
                videoChannel.textContent = videoInfo.channel;
                videoThumbnail.src = videoInfo.thumbnail;
                videoDuration.textContent = 'Duration: ' + Math.floor(videoInfo.duration / 60) + ':' + (videoInfo.duration % 60).toString().padStart(2, '0');

                loading.style.display = 'none';
                resultCard.style.display = 'block';
                downloadBtn.disabled = false;
                showNotification('Video ready! Click download.', 'success');
                
                if (window.trackToolUse) window.trackToolUse();
            } else {
                throw new Error('No video info');
            }
        } catch (error) {
            loading.style.display = 'none';
            showError('Failed to process video');
        } finally {
            convertBtn.disabled = false;
            convertBtn.innerHTML = '<i class="fas fa-video"></i> Convert & Download MP4';
        }
    }

    // Function to download using the video URL
    function downloadViaUrl(url, filename) {
        // Create a temporary anchor
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    async function handleDownload() {
        if (!currentVideoId) {
            showError('No video loaded');
            return;
        }

        let selectedQuality = '360p';
        for (let i = 0; i < qualityRadios.length; i++) {
            if (qualityRadios[i].checked) {
                selectedQuality = qualityRadios[i].value;
                break;
            }
        }

        downloadBtn.disabled = true;
        downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Getting link...';

        try {
            // Get fresh download link
            const apiUrl = 'https://' + RAPIDAPI_HOST + '/youtube/v3/video/details?videoId=' + currentVideoId + '&urlAccess=normal&renderableFormats=720p%2Chighres&getTranscript=false';
            
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'x-rapidapi-host': RAPIDAPI_HOST,
                    'x-rapidapi-key': RAPIDAPI_KEY
                }
            });
            
            const data = await response.json();
            
            let downloadUrl = null;
            
            if (data.contents && data.contents.length > 0 && data.contents[0].videos) {
                const videos = data.contents[0].videos;
                for (let i = 0; i < videos.length; i++) {
                    const label = videos[i].label || '';
                    if (selectedQuality === '360p' && label.includes('360')) downloadUrl = videos[i].url;
                    if (selectedQuality === '720p' && label.includes('720')) downloadUrl = videos[i].url;
                    if (selectedQuality === '1080p' && label.includes('1080')) downloadUrl = videos[i].url;
                }
            }
            
            if (downloadUrl) {
                const filename = (currentVideoTitle || 'video').replace(/[^a-z0-9]/gi, '_').substring(0, 50) + '_' + selectedQuality + '.mp4';
                
                // Try to fetch the video blob and download it
                try {
                    const videoResponse = await fetch(downloadUrl);
                    const blob = await videoResponse.blob();
                    const blobUrl = URL.createObjectURL(blob);
                    downloadViaUrl(blobUrl, filename);
                    URL.revokeObjectURL(blobUrl);
                    showNotification('Download started!', 'success');
                } catch (blobError) {
                    // If blob fetch fails, open in new tab
                    window.open(downloadUrl, '_blank');
                    showNotification('Right-click the video and select "Save as"', 'info');
                }
            } else {
                showError('No download link found');
            }
        } catch (error) {
            console.error('Download error:', error);
            showError('Failed to get download link');
        } finally {
            downloadBtn.disabled = false;
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download MP4';
        }
    }

    convertBtn.addEventListener('click', processConversion);
    downloadBtn.addEventListener('click', handleDownload);
    videoUrlInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') processConversion();
    });
});
