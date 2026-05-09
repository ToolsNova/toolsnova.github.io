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
        const apis = [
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
            '360p': { itag: 18, quality: 'medium' },
            '720p': { itag: 22, quality: 'hd720' },
            '1080p': { itag: 37, quality: 'hd1080' }
        };
        
        const selected = qualityMap[quality] || qualityMap['360p'];
        
        const downloadApis = [
            async () => {
                const response = await fetch(`https://pipedapi.kavin.rocks/streams/${videoId}`);
                if (!response.ok) throw new Error('Piped API failed');
                const data = await response.json();
                const videoStream = data.videoStreams?.find(s => s.itag == selected.itag);
                if (videoStream && videoStream.url) return videoStream.url;
                if (data.videoStreams && data.videoStreams.length > 0) return data.videoStreams[0].url;
                throw new Error('No video streams found');
            },
            async () => {
                const response = await fetch(`https://api.cobalt.tools/api/json`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        url: `https://www.youtube.com/watch?v=${videoId}`,
                        vCodec: 'h264',
                        vQuality: selected.quality,
                        isAudioOnly: false
                    })
                });
                if (!response.ok) throw new Error('Cobalt API failed');
                const data = await response.json();
                if (data.url) return data.url;
                throw new Error('No download URL from Cobalt');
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

    function downloadFile(url, filename) {
        try {
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.target = '_blank';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            return true;
        } catch (error) {
            window.open(url, '_blank');
            return true;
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
            const videoInfo = await getVideoInfo(videoId);
            currentVideoData = videoInfo;

            videoTitle.textContent = videoInfo.title.substring(0, 100);
            videoChannel.textContent = videoInfo.channel;
            videoThumbnail.src = videoInfo.thumbnail;
            if (videoInfo.duration) {
                videoDuration.textContent = `Duration: ${formatDuration(videoInfo.duration)}`;
            }

            const durationSec = videoInfo.duration || 180;
            let selectedQuality = '360p';
            qualityRadios.forEach(radio => {
                if (radio.checked) selectedQuality = radio.value;
            });
            
            const sizePerMin = selectedQuality === '360p' ? 1.5 : (selectedQuality === '720p' ? 5 : 10);
            const estSizeMB = (durationSec / 60 * sizePerMin).toFixed(1);
            fileSize.textContent = `Estimated size: ~${estSizeMB} MB (${selectedQuality})`;

            currentDownloadUrl = await getDownloadUrl(videoId, selectedQuality);
            
            downloadBtn.disabled = false;

            loading.style.display = 'none';
            resultCard.style.display = 'block';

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
                downloadUrl = await getDownloadUrl(currentVideoId, selectedQuality);
            }
            
            if (downloadUrl) {
                let filename = currentVideoData?.title || 'youtube-video';
                filename = filename.replace(/[<>:"/\\|?*]/g, '').substring(0, 50);
                filename = `${filename}_${selectedQuality}.mp4`;
                
                downloadFile(downloadUrl, filename);
                
                if (window.showNotification) {
                    window.showNotification('Download started! Check your browser.', 'success');
                }
            } else {
                window.open(`https://www.youtube.com/watch?v=${currentVideoId}`, '_blank');
                
                if (window.showNotification) {
                    window.showNotification('Video opened. Right-click to save.', 'info');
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
            
            downloadBtn.disabled = true;
            downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
            
            currentDownloadUrl = await getDownloadUrl(currentVideoId, selectedQuality);
            
            downloadBtn.disabled = false;
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download MP4';
            
            if (currentDownloadUrl && window.showNotification) {
                window.showNotification(`${selectedQuality} quality ready!`, 'success');
            }
        }
    }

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
