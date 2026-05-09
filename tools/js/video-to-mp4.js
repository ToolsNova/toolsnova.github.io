// ===== YOUTUBE TO MP4 CONVERTER - USING YOUR API ONLY =====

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

    // Your API credentials (from your curl command)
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
        if (window.showNotification) {
            window.showNotification(message, type);
        }
    }

    // Get video details and download URL from YOUR API
    async function getVideoFromAPI(videoId, quality = '360p') {
        try {
            // Your exact API endpoint
            const apiUrl = `https://${RAPIDAPI_HOST}/youtube/v3/video/details?videoId=${videoId}&urlAccess=normal&renderableFormats=720p%2Chighres&getTranscript=false`;
            
            console.log('Calling API:', apiUrl);
            
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'x-rapidapi-host': RAPIDAPI_HOST,
                    'x-rapidapi-key': RAPIDAPI_KEY
                }
            });
            
            console.log('Response status:', response.status);
            
            if (!response.ok) {
                throw new Error(`API returned ${response.status}`);
            }
            
            const data = await response.json();
            console.log('API Response:', data);
            
            // Extract video information
            const videoInfo = {
                title: data.title || data.videoDetails?.title || 'YouTube Video',
                channel: data.author || data.videoDetails?.author || 'YouTube',
                duration: data.lengthSeconds || data.videoDetails?.lengthSeconds || 0,
                thumbnail: data.thumbnail || data.videoDetails?.thumbnail?.thumbnails?.pop()?.url || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
            };
            
            // Extract download URL for the requested quality
            let downloadUrl = null;
            const qualityMap = {
                '360p': ['360', '360p', '18'],
                '720p': ['720', '720p', '22'],
                '1080p': ['1080', '1080p', '37']
            };
            const qualityKeywords = qualityMap[quality] || qualityMap['360p'];
            
            // Look for formats in response
            if (data.formats && Array.isArray(data.formats)) {
                for (const format of data.formats) {
                    if (format.hasVideo && format.url) {
                        const formatQuality = format.qualityLabel || format.quality || '';
                        if (qualityKeywords.some(keyword => formatQuality.includes(keyword))) {
                            downloadUrl = format.url;
                            break;
                        }
                    }
                }
            }
            
            // If not found, check adaptiveFormats
            if (!downloadUrl && data.adaptiveFormats && Array.isArray(data.adaptiveFormats)) {
                for (const format of data.adaptiveFormats) {
                    if (format.hasVideo && format.url) {
                        const formatQuality = format.qualityLabel || format.quality || '';
                        if (qualityKeywords.some(keyword => formatQuality.includes(keyword))) {
                            downloadUrl = format.url;
                            break;
                        }
                    }
                }
            }
            
            // If still no URL, take the first available video URL
            if (!downloadUrl) {
                const firstVideo = data.formats?.find(f => f.hasVideo && f.url) || data.adaptiveFormats?.find(f => f.hasVideo && f.url);
                if (firstVideo) {
                    downloadUrl = firstVideo.url;
                }
            }
            
            return {
                success: true,
                videoInfo: videoInfo,
                downloadUrl: downloadUrl
            };
            
        } catch (error) {
            console.error('API Error:', error);
            return {
                success: false,
                error: error.message
            };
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
            // Get selected quality
            let selectedQuality = '360p';
            qualityRadios.forEach(radio => {
                if (radio.checked) selectedQuality = radio.value;
            });
            
            // Get data from API
            const result = await getVideoFromAPI(videoId, selectedQuality);
            
            if (result.success) {
                currentVideoTitle = result.videoInfo.title;
                currentDownloadUrl = result.downloadUrl;
                
                videoTitle.textContent = result.videoInfo.title.substring(0, 100);
                videoChannel.textContent = result.videoInfo.channel;
                videoThumbnail.src = result.videoInfo.thumbnail;
                if (result.videoInfo.duration) {
                    videoDuration.textContent = `Duration: ${formatDuration(result.videoInfo.duration)}`;
                }
                
                // Estimate file size
                const durationSec = result.videoInfo.duration || 180;
                const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
                const estSizeMB = (durationSec / 60 * sizePerMin).toFixed(1);
                fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;
                
                if (currentDownloadUrl) {
                    showNotification('✅ Video ready! Click download.', 'success');
                } else {
                    showNotification('⚠️ Video info loaded, but download URL not available.', 'warning');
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

    // Direct download function
    function downloadVideo(url, filename) {
        try {
            // Create a temporary anchor element
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.target = '_blank';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showNotification('Download started!', 'success');
            return true;
        } catch (error) {
            console.error('Download failed:', error);
            // Alternative: open in new tab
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
            let downloadUrl = currentDownloadUrl;
            
            // If we don't have a URL or quality changed, fetch from API again
            if (!downloadUrl) {
                const result = await getVideoFromAPI(currentVideoId, selectedQuality);
                downloadUrl = result.downloadUrl;
            }
            
            if (downloadUrl) {
                const filename = `${(currentVideoTitle || 'youtube-video').replace(/[^a-z0-9]/gi, '_').substring(0, 50)}_${selectedQuality}.mp4`;
                downloadVideo(downloadUrl, filename);
            } else {
                showError('No download URL available. Please try a different quality or video.');
            }
        } catch (error) {
            console.error('Download error:', error);
            showError('Failed to prepare download. Please try again.');
        } finally {
            downloadBtn.disabled = false;
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download MP4';
        }
    }

    async function updateQuality() {
        if (resultCard.style.display === 'block' && currentVideoId) {
            let selectedQuality = '360p';
            qualityRadios.forEach(radio => {
                if (radio.checked) selectedQuality = radio.value;
            });
            
            const durationSec = 180;
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (durationSec / 60 * sizePerMin).toFixed(1);
            fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;
            
            downloadBtn.disabled = true;
            downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
            
            const result = await getVideoFromAPI(currentVideoId, selectedQuality);
            currentDownloadUrl = result.downloadUrl;
            
            downloadBtn.disabled = false;
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download MP4';
            
            if (currentDownloadUrl) {
                showNotification(`${selectedQuality} quality ready!`, 'success');
            }
        }
    }

    // Event listeners
    convertBtn.addEventListener('click', processConversion);
    downloadBtn.addEventListener('click', handleDownload);
    
    qualityRadios.forEach(radio => {
        radio.addEventListener('change', updateQuality);
    });
    
    videoUrlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') processConversion();
    });
});
