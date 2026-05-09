// Cloudflare Worker script (free, 100k requests/day)
export default {
    async fetch(request) {
      const url = new URL(request.url);
      const videoId = url.searchParams.get('id');
      const quality = url.searchParams.get('q') || '18';
      
      if (!videoId) {
        return new Response('Missing video ID', { status: 400 });
      }
      
      // Use yt-dlp or similar via a service
      const apiUrl = `https://pipedapi.kavin.rocks/streams/${videoId}`;
      
      try {
        const response = await fetch(apiUrl);
        const data = await response.json();
        
        // Find video stream with matching itag
        const videoStream = data.videoStreams?.find(s => s.itag == quality);
        
        if (videoStream && videoStream.url) {
          return Response.json({ url: videoStream.url });
        }
        
        return Response.json({ error: 'No stream found' }, { status: 404 });
      } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
      }
    }
  };