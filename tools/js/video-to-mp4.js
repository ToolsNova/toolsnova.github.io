// ===== YOUTUBE TO MP4 CONVERTER - SOCIAL MEDIA VIDEO DOWNLOADER API =====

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

    // Your API credentials (already set!)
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
        } else {
            console.log(message);
        }
    }

    function formatDuration(seconds) {
        if (!seconds) return '--:--';
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    // Get video details and download URLs using the API
    async function getVideoDetails(videoId) {
        try {
            // Using the exact endpoint from your curl command
            const url = `https://${RAPIDAPI_HOST}/youtube/v3/video/details?videoId=${videoId}&urlAccess=normal&renderableFormats=720p%2Chighres&getTranscript=false`;
            
            console.log('Fetching video details...');
            
            const response = await fetch(url, {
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
                thumbnail: data.thumbnail || data.videoDetails?.thumbnail?.thumbnails?.pop()?.url || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
                videoId: videoId
            };
            
            // Extract download URLs for different qualities
            const downloadUrls = {};
            
            // Look for video formats in the response
            if (data.formats && Array.isArray(data.formats)) {
                data.formats.forEach(format => {
                    if (format.hasVideo && format.url) {
                        const quality = format.qualityLabel || format.quality;
                        if (quality.includes('360')) downloadUrls['360p'] = format.url;
                        if (quality.includes('720')) downloadUrls['720p'] = format.url;
                        if (quality.includes('1080')) downloadUrls['1080p'] = format.url;
                    }
                });
            }
            
            // Also check for adaptiveFormats
            if (data.adaptiveFormats && Array.isArray(data.adaptiveFormats)) {
                data.adaptiveFormats.forEach(format => {
                    if (format.hasVideo && format.url) {
                        const quality = format.qualityLabel || format.quality;
                        if (quality.includes('360') && !downloadUrls['360p']) downloadUrls['360p'] = format.url;
                        if (quality.includes('720') && !downloadUrls['720p']) downloadUrls['720p'] = format.url;
                        if (quality.includes('1080') && !downloadUrls['1080p']) downloadUrls['1080p'] = format.url;
                    }
                });
            }
            
            // If no quality-specific URLs found, use the first available video URL
            if (Object.keys(downloadUrls).length === 0) {
                const firstVideoFormat = data.formats?.find(f => f.hasVideo) || data.adaptiveFormats?.find(f => f.hasVideo);
                if (firstVideoFormat && firstVideoFormat.url) {
                    downloadUrls['360p'] = firstVideoFormat.url;
                    downloadUrls['720p'] = firstVideoFormat.url;
                    downloadUrls['1080p'] = firstVideoFormat.url;
                }
            }
            
            return {
                success: true,
                videoInfo: videoInfo,
                downloadUrls: downloadUrls
            };
            
        } catch (error) {
            console.error('API Error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Fallback: Get basic video info using oEmbed
    async function getFallbackVideoInfo(videoId) {
        try {
            const response = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
            if (response.ok) {
                const data = await response.json();
                return {
                    title: data.title,
                    channel: data.author_name,
                    duration: 0,
                    thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
                };
            }
        } catch (error) {}
        
        return {
            title: 'YouTube Video',
            channel: 'YouTube',
            duration: 0,
            thumbnail: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`
        };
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
            // Try to get video details from API
            const apiResult = await getVideoDetails(videoId);
            
            let videoInfo;
            if (apiResult.success) {
                videoInfo = apiResult.videoInfo;
                currentDownloadUrls = apiResult.downloadUrls;
                console.log('Download URLs available:', Object.keys(currentDownloadUrls));
                
                if (Object.keys(currentDownloadUrls).length > 0) {
                    showNotification('✅ Video ready! Download URLs available.', 'success');
                } else {
                    showNotification('⚠️ Video info loaded, but download URLs may be limited.', 'info');
                }
            } else {
                // Fallback to basic info
                videoInfo = await getFallbackVideoInfo(videoId);
                showNotification('⚠️ Using fallback mode. Download will open in new tab.', 'info');
            }
            
            currentVideoTitle = videoInfo.title;
            
            videoTitle.textContent = videoInfo.title.substring(0, 100);
            videoChannel.textContent = videoInfo.channel;
            videoThumbnail.src = videoInfo.thumbnail;
            if (videoInfo.duration) {
                videoDuration.textContent = `Duration: ${formatDuration(videoInfo.duration)}`;
            }

            // Estimate file size based on selected quality
            let selectedQuality = '360p';
            qualityRadios.forEach(radio => {
                if (radio.checked) selectedQuality = radio.value;
            });
            
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (5 * sizePerMin).toFixed(1);
            fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;

            loading.style.display = 'none';
            resultCard.style.display = 'block';
            downloadBtn.disabled = false;

            if (window.trackToolUse) {
                window.trackToolUse();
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

    function downloadViaUrl(url, filename) {
        try {
            // Try anchor download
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
            // Fallback: open in new tab
            window.open(url, '_blank');
            showNotification('Video opened. Right-click to save.', 'info');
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
            // Try to get download URL from API result
            let downloadUrl = currentDownloadUrls[selectedQuality];
            
            if (downloadUrl) {
                const filename = `${(currentVideoTitle || 'youtube-video').replace(/[^a-z0-9]/gi, '_').substring(0, 50)}_${selectedQuality}.mp4`;
                downloadViaUrl(downloadUrl, filename);
            } else {
                // If no direct URL, try to fetch fresh from API
                const apiResult = await getVideoDetails(currentVideoId);
                if (apiResult.success && apiResult.downloadUrls[selectedQuality]) {
                    downloadViaUrl(apiResult.downloadUrls[selectedQuality], `${currentVideoTitle || 'video'}_${selectedQuality}.mp4`);
                } else {
                    // Ultimate fallback: Open y2mate
                    window.open(`https://www.y2mate.com/youtube/${currentVideoId}`, '_blank');
                    showNotification('Download page opened. Select quality and click download.', 'info');
                }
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
            const estSizeMB = (5 * sizePerMin).toFixed(1);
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
