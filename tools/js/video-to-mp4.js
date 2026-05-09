// ===== YOUTUBE TO MP4 CONVERTER - USING WORKING RAPIDAPI =====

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

    // Your RapidAPI credentials
    const RAPIDAPI_KEY = '4b36c31694msh1cdcec0b31dc05bp11f6f8jsn9c48a958e28f';
    const RAPIDAPI_HOST = 'youtube-to-mp4.p.rapidapi.com';

    // Extract video ID from YouTube URL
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

    // Get video info and download URL from RapidAPI
    async function getVideoData(videoId, quality = '360p') {
        const qualityMap = {
            '360p': '360',
            '720p': '720',
            '1080p': '1080'
        };
        const qualityValue = qualityMap[quality] || '360';
        
        try {
            // Using the API endpoint from your curl command
            const apiUrl = `https://${RAPIDAPI_HOST}/url=&title?url=https://www.youtube.com/watch?v=${videoId}&title=video`;
            
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'x-rapidapi-host': RAPIDAPI_HOST,
                    'x-rapidapi-key': RAPIDAPI_KEY
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                console.log('API Response:', data);
                
                return {
                    title: data.title || 'YouTube Video',
                    downloadUrl: data.link || data.downloadUrl || data.url,
                    success: true
                };
            } else {
                console.log('API returned:', response.status);
                return { success: false };
            }
        } catch (error) {
            console.error('API Error:', error);
            return { success: false };
        }
    }

    // Alternative: Get video info using oEmbed (fallback)
    async function getVideoInfo(videoId) {
        try {
            const response = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
            if (response.ok) {
                const data = await response.json();
                return {
                    title: data.title,
                    channel: data.author_name,
                    thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
                };
            }
        } catch (error) {
            console.log('oEmbed failed:', error);
        }
        
        return {
            title: 'YouTube Video',
            channel: 'YouTube',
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
            // Get selected quality
            let selectedQuality = '360p';
            qualityRadios.forEach(radio => {
                if (radio.checked) selectedQuality = radio.value;
            });
            
            // Try to get download URL from API
            const videoData = await getVideoData(videoId, selectedQuality);
            
            // Get video info for display
            const videoInfo = await getVideoInfo(videoId);
            currentVideoTitle = videoInfo.title;
            
            videoTitle.textContent = videoInfo.title.substring(0, 100);
            videoChannel.textContent = videoInfo.channel;
            videoThumbnail.src = videoInfo.thumbnail;
            videoDuration.textContent = 'Duration: --:--';

            // Estimate file size
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (5 * sizePerMin).toFixed(1);
            fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;

            if (videoData.success && videoData.downloadUrl) {
                currentDownloadUrl = videoData.downloadUrl;
                showNotification('✅ Video ready! Click download to save MP4.', 'success');
            } else {
                currentDownloadUrl = null;
                showNotification('⚠️ Video info loaded. Download will open in new tab.', 'info');
            }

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
            showNotification('Download started!', 'success');
            return true;
        } catch (error) {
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
            let downloadUrl = currentDownloadUrl;
            
            if (!downloadUrl) {
                // Try to get fresh download URL
                const videoData = await getVideoData(currentVideoId, selectedQuality);
                downloadUrl = videoData.downloadUrl;
            }
            
            if (downloadUrl && downloadUrl.startsWith('http')) {
                const filename = `${(currentVideoTitle || 'youtube-video').replace(/[^a-z0-9]/gi, '_').substring(0, 50)}_${selectedQuality}.mp4`;
                downloadFile(downloadUrl, filename);
            } else {
                // Fallback: Open y2mate
                window.open(`https://www.y2mate.com/youtube/${currentVideoId}`, '_blank');
                showNotification('Download page opened. Select quality and download.', 'info');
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
            
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (5 * sizePerMin).toFixed(1);
            fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;
            
            // Try to get download URL for new quality
            downloadBtn.disabled = true;
            downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
            
            const videoData = await getVideoData(currentVideoId, selectedQuality);
            currentDownloadUrl = videoData.downloadUrl;
            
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
