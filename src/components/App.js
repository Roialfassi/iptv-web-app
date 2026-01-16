// src/components/App.js
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Header from './Header';
import GroupList from './GroupList';
import ChannelList from './ChannelList';
import Player from './Player';
import { loadM3uFromUrl } from '../utils/m3uParser';
import '../styles/App.css';

// Custom debounce hook
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

function App() {
  const [m3uUrl, setM3uUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState(null);
  const [groups, setGroups] = useState([]);
  const [channels, setChannels] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [groupSearch, setGroupSearch] = useState('');
  const [channelSearch, setChannelSearch] = useState('');
  const [isUrlEntered, setIsUrlEntered] = useState(false);

  // Debounce search inputs (300ms delay)
  const debouncedGroupSearch = useDebounce(groupSearch, 300);
  const debouncedChannelSearch = useDebounce(channelSearch, 300);

  // Load playlist when URL is submitted
  const handleLoadPlaylist = useCallback(async () => {
    if (!m3uUrl) {
      setError('Please enter a valid M3U URL');
      return;
    }

    setIsLoading(true);
    setLoadingProgress(0);
    setError(null);

    try {
      const { groups, channels } = await loadM3uFromUrl(m3uUrl, (progress) => {
        setLoadingProgress(progress);
      });
      setGroups(groups);
      setChannels(channels);
      setIsUrlEntered(true);

      // Save to localStorage for convenience
      localStorage.setItem('m3uUrl', m3uUrl);
    } catch (error) {
      setError('Failed to load playlist. Please check the URL and try again. Note: The server must allow cross-origin requests (CORS).');
      console.error('Error loading playlist:', error);
    } finally {
      setIsLoading(false);
      setLoadingProgress(0);
    }
  }, [m3uUrl]);

  // Memoized filtered groups based on debounced search
  const filteredGroups = useMemo(() => {
    if (groups.length === 0) return [];
    if (!debouncedGroupSearch) return groups;

    const searchLower = debouncedGroupSearch.toLowerCase();
    return groups.filter(group =>
      group.name.toLowerCase().includes(searchLower)
    );
  }, [debouncedGroupSearch, groups]);

  // Memoized filtered channels based on debounced search and selected group
  const filteredChannels = useMemo(() => {
    if (channels.length === 0) return [];

    let filtered = channels;

    if (selectedGroup) {
      filtered = channels.filter(channel => channel.group === selectedGroup.name);
    }

    if (debouncedChannelSearch) {
      const searchLower = debouncedChannelSearch.toLowerCase();
      filtered = filtered.filter(channel =>
        channel.name.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [debouncedChannelSearch, selectedGroup, channels]);

  // Memoized callbacks
  const handleGroupSelect = useCallback((group) => {
    setSelectedGroup(group);
    setSelectedChannel(null);
  }, []);

  const handleChannelSelect = useCallback((channel) => {
    setSelectedChannel(channel);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('m3uUrl');
    setM3uUrl('');
    setIsUrlEntered(false);
    setGroups([]);
    setChannels([]);
    setSelectedGroup(null);
    setSelectedChannel(null);
  }, []);

  // Check for saved URL on component mount
  useEffect(() => {
    const savedUrl = localStorage.getItem('m3uUrl');
    if (savedUrl) {
      setM3uUrl(savedUrl);
      setIsUrlEntered(true);
      setIsLoading(true);
      loadM3uFromUrl(savedUrl, (progress) => {
        setLoadingProgress(progress);
      })
        .then(({ groups, channels }) => {
          setGroups(groups);
          setChannels(channels);
        })
        .catch(error => {
          console.error('Error loading saved playlist:', error);
          setError('Failed to load saved playlist');
          handleLogout();
        })
        .finally(() => {
          setIsLoading(false);
          setLoadingProgress(0);
        });
    }
  }, [handleLogout]);

  return (
    <div className="app-container">
      <Header onLogout={handleLogout} />

      {!isUrlEntered ? (
        <div className="url-input-container">
          <h2>Enter your M3U playlist URL</h2>
          <h3>Example: https://iptv-org.github.io/iptv/countries/il.m3u</h3>
          <br></br>
          <input
            type="text"
            value={m3uUrl}
            onChange={(e) => setM3uUrl(e.target.value)}
            placeholder="Enter m3u URL here"
            className="m3u-input"
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !isLoading) {
                handleLoadPlaylist();
              }
            }}
          />
          <button onClick={handleLoadPlaylist} disabled={isLoading} className="load-button">
            {isLoading ? `Loading... ${loadingProgress}%` : 'Load Playlist'}
          </button>
          {error && <p className="error-message">{error}</p>}
        </div>
      ) : (
        <div className="main-content">
          {isLoading && (
            <div className="loading-overlay">
              <div className="loading-spinner"></div>
              <p>Loading playlist... {loadingProgress}%</p>
            </div>
          )}
          <div className="sidebar">
            <div className="groups-section">
              <input
                type="text"
                placeholder="Search Groups..."
                value={groupSearch}
                onChange={(e) => setGroupSearch(e.target.value)}
                className="search-input"
              />
              <GroupList
                groups={filteredGroups}
                selectedGroup={selectedGroup}
                onGroupSelect={handleGroupSelect}
              />
            </div>

            <div className="channels-section">
              <input
                type="text"
                placeholder="Search Channels..."
                value={channelSearch}
                onChange={(e) => setChannelSearch(e.target.value)}
                className="search-input"
              />
              <ChannelList
                channels={filteredChannels}
                selectedChannel={selectedChannel}
                onChannelSelect={handleChannelSelect}
              />
            </div>
          </div>

          <div className="player-section">
            <Player channel={selectedChannel} />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
