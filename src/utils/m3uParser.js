// src/utils/m3uParser.js

/**
 * Parse an M3U playlist content string with progress tracking and chunking
 * @param {string} content - The M3U playlist content as a string
 * @param {Function} onProgress - Optional callback for progress updates (0-100)
 * @returns {Promise<Object>} - Promise resolving to object with channels and groups
 */
export const parseM3u = async (content, onProgress = null) => {
  return new Promise((resolve, reject) => {
    try {
      const lines = content.split('\n');
      const channels = [];
      const groupsMap = new Map(); // Use Map for better performance
      let currentChannel = null;

      const totalLines = lines.length;
      let currentLine = 0;

      // Process lines in chunks to avoid blocking the main thread
      const processChunk = () => {
        const startTime = performance.now();
        const maxChunkTime = 16; // Target 60fps (16ms per frame)

        while (currentLine < totalLines) {
          const line = lines[currentLine].trim();

          if (line.startsWith('#EXTINF:')) {
            // Extract channel info
            currentChannel = {};

            // Extract channel name
            const nameMatch = line.match(/,(.+)$/);
            if (nameMatch && nameMatch[1]) {
              currentChannel.name = nameMatch[1].trim();
            }

            // Extract group name
            const groupMatch = line.match(/group-title="([^"]*)"/);
            if (groupMatch && groupMatch[1]) {
              currentChannel.group = groupMatch[1];
            } else {
              currentChannel.group = 'Ungrouped';
            }

            // Initialize group if it doesn't exist
            if (!groupsMap.has(currentChannel.group)) {
              groupsMap.set(currentChannel.group, []);
            }

            // Extract logo URL
            const logoMatch = line.match(/tvg-logo="([^"]*)"/);
            if (logoMatch && logoMatch[1]) {
              currentChannel.logo = logoMatch[1];
            }

            // Extract channel ID
            const idMatch = line.match(/tvg-id="([^"]*)"/);
            if (idMatch && idMatch[1]) {
              currentChannel.id = idMatch[1];
            } else {
              currentChannel.id = `channel-${channels.length}`;
            }
          } else if (line.length > 0 && !line.startsWith('#') && currentChannel) {
            // This is the URL for the channel
            currentChannel.url = line;
            channels.push(currentChannel);

            // Add channel to its group
            groupsMap.get(currentChannel.group).push(currentChannel);

            currentChannel = null;
          }

          currentLine++;

          // Update progress
          if (onProgress && currentLine % 100 === 0) {
            const progress = Math.round((currentLine / totalLines) * 100);
            onProgress(progress);
          }

          // Check if we've exceeded our time budget
          if (performance.now() - startTime > maxChunkTime) {
            // Schedule next chunk
            setTimeout(processChunk, 0);
            return;
          }
        }

        // Parsing complete
        if (onProgress) {
          onProgress(100);
        }

        // Convert Map to array of group objects
        const groups = Array.from(groupsMap.entries()).map(([name, channelList]) => ({
          name,
          channels: channelList
        }));

        // Sort groups by name for better UX
        groups.sort((a, b) => a.name.localeCompare(b.name));

        resolve({ channels, groups });
      };

      // Start processing
      processChunk();
    } catch (error) {
      console.error('Error parsing M3U:', error);
      reject(new Error('Failed to parse M3U playlist'));
    }
  });
};

/**
 * Load and parse an M3U playlist from a URL with progress tracking
 * @param {string} url - The URL of the M3U playlist
 * @param {Function} onProgress - Optional callback for progress updates (0-100)
 * @returns {Promise<Object>} - Promise resolving to an object with channels and groups
 */
export const loadM3uFromUrl = async (url, onProgress = null) => {
  try {
    if (onProgress) {
      onProgress(10); // Started fetching
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'text/plain',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    if (onProgress) {
      onProgress(30); // Fetch complete, starting to parse
    }

    const content = await response.text();

    if (onProgress) {
      onProgress(40); // Text loaded, parsing...
    }

    // Parse with progress tracking (40-100%)
    const result = await parseM3u(content, (parseProgress) => {
      if (onProgress) {
        // Map parse progress (0-100) to remaining progress (40-100)
        const adjustedProgress = 40 + (parseProgress * 0.6);
        onProgress(Math.round(adjustedProgress));
      }
    });

    return result;
  } catch (error) {
    console.error('Error loading M3U from URL:', error);
    throw new Error('Failed to load playlist from URL. The server might not allow cross-origin requests.');
  }
};

/**
 * Validate M3U content format
 * @param {string} content - The M3U playlist content
 * @returns {boolean} - True if valid M3U format
 */
export const validateM3u = (content) => {
  if (!content || typeof content !== 'string') {
    return false;
  }

  const trimmedContent = content.trim();
  return trimmedContent.startsWith('#EXTM3U') || trimmedContent.includes('#EXTINF:');
};
