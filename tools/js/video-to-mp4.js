// ===== YOUTUBE TO MP4 CONVERTER - FULLY WORKING VERSION =====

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

    let currentVideoData = null;
    let currentVideoId = null;
    let currentDownloadUrl = null;

    // Extract video ID from YouTube URL
    function extractVideoId(url) {
        const patterns = [
            /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/,
            /youtube\.com\/embed\/([^/?]+)/,
            /youtube\.com\/v\/([^/?]+)/,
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

    function showSuccess(message) {
        if (window.showNotification) {
            window.showNotification(message, 'success');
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

    // Get video info using multiple free APIs
    async function getVideoInfo(videoId) {
        // Try multiple APIs in sequence
        const apis = [
            // API 1: Piped API (free, no key)
            async () => {
                const response = await fetch(`https://pipedapi.kavin.rocks/streams/${videoId}`);
                if (!response.ok) throw new Error('Piped API failed');
                const data = await response.json();
                return {
                    title: data.title,
                    channel: data.uploader,
                    duration: data.duration,
                    thumbnail: data.thumbnailUrl || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
                    videoId: videoId
                };
            },
            // API 2: Invidious API (free, no key)
            async () => {
                const response = await fetch(`https://invidious.io.lol/api/v1/videos/${videoId}`);
                if (!response.ok) throw new Error('Invidious API failed');
                const data = await response.json();
                return {
                    title: data.title,
                    channel: data.author,
                    duration: data.lengthSeconds,
                    thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
                    videoId: videoId
                };
            },
            // API 3: YouTube OEmbed (fallback)
            async () => {
                const response = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
                if (!response.ok) throw new Error('OEmbed failed');
                const data = await response.json();
                return {
                    title: data.title,
                    channel: data.author_name,
                    duration: 0,
                    thumbnail: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
                    videoId: videoId
                };
            }
        ];

        for (const api of apis) {
            try {
                const result = await api();
                console.log('Got video info from API');
                return result;
            } catch (error) {
                console.log('API attempt failed:', error.message);
                continue;
            }
        }

        // Ultimate fallback
        return {
            title: 'YouTube Video',
            channel: 'YouTube',
            duration: 0,
            thumbnail: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
            videoId: videoId
        };
    }

    // Get download URL using multiple free APIs
    async function getDownloadUrl(videoId, quality) {
        const qualityMap = {
            '360p': { label: '360p', itag: 18, quality: 'medium' },
            '720p': { label: '720p', itag: 22, quality: 'hd720' },
            '1080p': { label: '1080p', itag: 37, quality: 'hd1080' }
        };
        
        const selected = qualityMap[quality] || qualityMap['360p'];
        
        // API list for getting download URLs
        const downloadApis = [
            // API 1: Piped API format extraction
            async () => {
                const response = await fetch(`https://pipedapi.kavin.rocks/streams/${videoId}`);
                if (!response.ok) throw new Error('Piped API failed');
                const data = await response.json();
                
                // Find video stream with matching itag
                const videoStream = data.videoStreams?.find(s => s.itag == selected.itag);
                if (videoStream && videoStream.url) {
                    return videoStream.url;
                }
                // Fallback to first video stream
                if (data.videoStreams && data.videoStreams.length > 0) {
                    return data.videoStreams[0].url;
                }
                throw new Error('No video streams found');
            },
            // API 2: y2mate alternative
            async () => {
                const response = await fetch(`https://api.cobalt.tools/api/json`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        url: `https://www.youtube.com/watch?v=${videoId}`,
                        vCodec: 'h264',
                        vQuality: selected.quality,
                        audioFormat: 'mp3',
                        isAudioOnly: false
                    })
                });
                
                if (!response.ok) throw new Error('Cobalt API failed');
                const data = await response.json();
                if (data.url) {
                    return data.url;
                }
                throw new Error('No download URL from Cobalt');
            },
            // API 3: SaveTube API
            async () => {
                const response = await fetch(`https://savetube.me/api/v1/save`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        url: `https://www.youtube.com/watch?v=${videoId}`
                    })
                });
                
                if (!response.ok) throw new Error('SaveTube API failed');
                const data = await response.json();
                if (data.data && data.data.downloadUrl) {
                    return data.data.downloadUrl;
                }
                throw new Error('No download URL from SaveTube');
            }
        ];

        for (const api of downloadApis) {
            try {
                const url = await api();
                if (url && url.startsWith('http')) {
                    console.log('Got download URL from API');
                    return url;
                }
            } catch (error) {
                console.log('Download API attempt failed:', error.message);
                continue;
            }
        }

        return null;
    }

    // Helper function to download file
    function downloadFile(url, filename) {
        try {
            // Method 1: Create anchor with download attribute
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.target = '_blank';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            return true;
        } catch (error) {
            console.error('Anchor download failed:', error);
            // Method 2: Open in new tab
            window.open(url, '_blank');
            return true;
        }
    }

    // Main conversion function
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

        // ✅ Check guest limit using global function
        if (window.canUseTool && !window.canUseTool()) {
            showError('You have used all 3 guest tries. Please sign up for unlimited access!');
            setTimeout(() => { window.location.href = '../signup.html'; }, 2000);
            return;
        }

        const videoId = extractVideoId(url);
        currentVideoId = videoId;

        // Show loading
        loading.style.display = 'block';
        resultCard.style.display = 'none';
        errorMessage.style.display = 'none';
        
        // Disable button during processing
        convertBtn.disabled = true;
        convertBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

        try {
            // Get video info
            const videoInfo = await getVideoInfo(videoId);
            currentVideoData = videoInfo;

            // Update UI
            videoTitle.textContent = videoInfo.title.substring(0, 100);
            videoChannel.textContent = videoInfo.channel;
            videoThumbnail.src = videoInfo.thumbnail;
            if (videoInfo.duration) {
                videoDuration.textContent = `Duration: ${formatDuration(videoInfo.duration)}`;
            }

            // Estimate file size
            const durationSec = videoInfo.duration || 180;
            let selectedQuality = '360p';
            qualityRadios.forEach(radio => {
                if (radio.checked) selectedQuality = radio.value;
            });
            
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (durationSec / 60 * sizePerMin).toFixed(1);
            fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;

            // Try to get download URL
            currentDownloadUrl = await getDownloadUrl(videoId, selectedQuality);
            
            if (currentDownloadUrl) {
                downloadBtn.disabled = false;
                showSuccess('✅ Video ready! Click download to save MP4.');
            } else {
                downloadBtn.disabled = false;
                showSuccess('⚠️ Video info loaded. Download may open in new tab.');
            }

            // Hide loading, show result
            loading.style.display = 'none';
            resultCard.style.display = 'block';

            // ✅ Track usage after successful load
            if (window.trackToolUse) {
                window.trackToolUse();
            }

        } catch (error) {
            console.error('Error:', error);
            loading.style.display = 'none';
            showError('Failed to process video. Please try again or use a different video.');
        } finally {
            convertBtn.disabled = false;
            convertBtn.innerHTML = '<i class="fas fa-video"></i> Convert & Download MP4';
        }
    }

    // Handle download
    async function handleDownload() {
        if (!currentVideoId) {
            showError('No video loaded. Please convert a video first.');
            return;
        }

        let selectedQuality = '360p';
        qualityRadios.forEach(radio => {
            if (radio.checked) selectedQuality = radio.value;
        });

        // Disable button during download prep
        downloadBtn.disabled = true;
        downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Preparing...';

        try {
            let downloadUrl = currentDownloadUrl;
            
            // If no cached URL or quality changed, fetch fresh one
            if (!downloadUrl) {
                downloadUrl = await getDownloadUrl(currentVideoId, selectedQuality);
            }
            
            if (downloadUrl) {
                let filename = currentVideoData?.title || 'youtube-video';
                // Clean filename (remove invalid characters)
                filename = filename.replace(/[<>:"/\\|?*]/g, '').substring(0, 50);
                filename = `${filename}_${selectedQuality}.mp4`;
                
                downloadFile(downloadUrl, filename);
                
                if (window.showNotification) {
                    window.showNotification('📥 Download started! Check your browser downloads.', 'success');
                }
            } else {
                // If no download URL, open YouTube video page
                window.open(`https://www.youtube.com/watch?v=${currentVideoId}`, '_blank');
                
                if (window.showNotification) {
                    window.showNotification('📺 Video opened. Right-click to save or use browser extension.', 'info');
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

    // Update file size and download URL when quality changes
    async function updateQuality() {
        if (resultCard.style.display === 'block' && currentVideoData && currentVideoId) {
            const durationSec = currentVideoData.duration || 180;
            let selectedQuality = '360p';
            qualityRadios.forEach(radio => {
                if (radio.checked) selectedQuality = radio.value;
            });
            
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (durationSec / 60 * sizePerMin).toFixed(1);
            fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;
            
            // Fetch new download URL for selected quality
            downloadBtn.disabled = true;
            downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
            
            currentDownloadUrl = await getDownloadUrl(currentVideoId, selectedQuality);
            
            downloadBtn.disabled = false;
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download MP4';
            
            if (currentDownloadUrl) {
                if (window.showNotification) {
                    window.showNotification(`✅ ${selectedQuality} quality ready!`, 'success');
                }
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
        if (e.key === 'Enter') {
            processConversion();
        }
    });
});
