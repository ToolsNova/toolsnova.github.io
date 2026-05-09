// ===== YOUTUBE TO MP4 CONVERTER - COMPLETE WORKING VERSION =====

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
        setTimeout(function() {
            errorMessage.style.display = 'none';
        }, 5000);
    }

    function showNotification(message, type) {
        type = type || 'info';
        var notification = document.getElementById('globalNotification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'globalNotification';
            notification.className = 'global-notification';
            document.body.appendChild(notification);
        }
        
        var icon = 'fa-info-circle';
        if (type === 'success') icon = 'fa-check-circle';
        if (type === 'error') icon = 'fa-exclamation-circle';
        if (type === 'warning') icon = 'fa-exclamation-triangle';
        
        notification.innerHTML = '<i class="fas ' + icon + '"></i><span>' + message + '</span>';
        notification.className = 'global-notification ' + type;
        
        setTimeout(function() {
            notification.classList.add('show');
        }, 10);
        
        setTimeout(function() {
            notification.classList.remove('show');
        }, 3000);
    }

    function formatDuration(seconds) {
        if (!seconds) return '--:--';
        var minutes = Math.floor(seconds / 60);
        var remainingSeconds = seconds % 60;
        return minutes + ':' + (remainingSeconds < 10 ? '0' : '') + remainingSeconds;
    }

    // Get video details from API
    async function getVideoFromAPI(videoId) {
        try {
            var apiUrl = 'https://' + RAPIDAPI_HOST + '/youtube/v3/video/details?videoId=' + videoId + '&urlAccess=normal&renderableFormats=720p%2Chighres&getTranscript=false';
            
            var response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'x-rapidapi-host': RAPIDAPI_HOST,
                    'x-rapidapi-key': RAPIDAPI_KEY
                }
            });
            
            var data = await response.json();
            console.log('API Response:', data);
            
            // Extract video info from metadata
            var metadata = data.metadata || {};
            var videoInfo = {
                title: metadata.title || 'YouTube Video',
                channel: metadata.author || metadata.channelTitle || 'YouTube',
                duration: metadata.duration || 0,
                thumbnail: metadata.thumbnail || 'https://img.youtube.com/vi/' + videoId + '/maxresdefault.jpg'
            };
            
            return {
                success: true,
                videoInfo: videoInfo,
                rawData: data
            };
            
        } catch (error) {
            console.error('API Error:', error);
            return { success: false, error: error.message };
        }
    }

    async function processConversion() {
        var url = videoUrlInput.value.trim();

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

        var videoId = extractVideoId(url);
        currentVideoId = videoId;

        loading.style.display = 'block';
        resultCard.style.display = 'none';
        errorMessage.style.display = 'none';
        
        convertBtn.disabled = true;
        convertBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

        try {
            var result = await getVideoFromAPI(videoId);
            
            if (result.success) {
                currentVideoTitle = result.videoInfo.title;
                
                videoTitle.textContent = result.videoInfo.title.substring(0, 100);
                videoChannel.textContent = result.videoInfo.channel;
                videoThumbnail.src = result.videoInfo.thumbnail;
                
                if (result.videoInfo.duration) {
                    videoDuration.textContent = 'Duration: ' + formatDuration(result.videoInfo.duration);
                }

                var selectedQuality = '360p';
                for (var i = 0; i < qualityRadios.length; i++) {
                    if (qualityRadios[i].checked) {
                        selectedQuality = qualityRadios[i].value;
                        break;
                    }
                }
                
                var sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
                var estSizeMB = (3 * sizePerMin).toFixed(1);
                fileSize.textContent = 'Estimated size: ~' + estSizeMB + ' MB (' + selectedQuality + ')';
                
                loading.style.display = 'none';
                resultCard.style.display = 'block';
                downloadBtn.disabled = false;
                
                showNotification('✅ Video loaded! Click download to save MP4.', 'success');
                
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

    // Get fresh download URL at download time
    async function getFreshDownloadUrl(videoId, quality) {
        try {
            var apiUrl = 'https://' + RAPIDAPI_HOST + '/youtube/v3/video/details?videoId=' + videoId + '&urlAccess=normal&renderableFormats=720p%2Chighres&getTranscript=false';
            
            var response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'x-rapidapi-host': RAPIDAPI_HOST,
                    'x-rapidapi-key': RAPIDAPI_KEY
                }
            });
            
            var data = await response.json();
            
            var downloadUrl = null;
            
            if (data.contents && data.contents.length > 0) {
                var videos = data.contents[0].videos || [];
                
                for (var i = 0; i < videos.length; i++) {
                    var video = videos[i];
                    var label = video.label || '';
                    
                    if (quality === '360p' && (label.includes('360') || label.includes('Low'))) {
                        downloadUrl = video.url;
                        break;
                    }
                    if (quality === '720p' && label.includes('720')) {
                        downloadUrl = video.url;
                        break;
                    }
                    if (quality === '1080p' && label.includes('1080')) {
                        downloadUrl = video.url;
                        break;
                    }
                }
            }
            
            return downloadUrl;
            
        } catch (error) {
            console.error('Error getting fresh URL:', error);
            return null;
        }
    }

    async function handleDownload() {
        if (!currentVideoId) {
            showError('No video loaded. Please convert a video first.');
            return;
        }

        var selectedQuality = '360p';
        for (var i = 0; i < qualityRadios.length; i++) {
            if (qualityRadios[i].checked) {
                selectedQuality = qualityRadios[i].value;
                break;
            }
        }

        downloadBtn.disabled = true;
        downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Getting fresh link...';

        try {
            // Fetch a FRESH download URL
            var downloadUrl = await getFreshDownloadUrl(currentVideoId, selectedQuality);
            
            if (downloadUrl) {
                var filename = (currentVideoTitle || 'youtube-video').replace(/[^a-z0-9]/gi, '_').substring(0, 50) + '_' + selectedQuality + '.mp4';
                
                // Open in new tab (user can right-click save as)
                window.open(downloadUrl, '_blank');
                showNotification('Video opened in new tab. Right-click to save as MP4.', 'info');
            } else {
                showError('No ' + selectedQuality + ' download available. Try a different quality.');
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
            var selectedQuality = '360p';
            for (var i = 0; i < qualityRadios.length; i++) {
                if (qualityRadios[i].checked) {
                    selectedQuality = qualityRadios[i].value;
                    break;
                }
            }
            
            var sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            var estSizeMB = (3 * sizePerMin).toFixed(1);
            fileSize.textContent = 'Estimated size: ~' + estSizeMB + ' MB (' + selectedQuality + ')';
        }
    }

    // Event listeners
    convertBtn.addEventListener('click', processConversion);
    downloadBtn.addEventListener('click', handleDownload);
    
    for (var i = 0; i < qualityRadios.length; i++) {
        qualityRadios[i].addEventListener('change', updateFileSize);
    }
    
    videoUrlInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            processConversion();
        }
    });
});
