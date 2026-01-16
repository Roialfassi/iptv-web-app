// src/components/ChannelList.js
import React, { memo, useCallback, useRef } from 'react';
import { FixedSizeList as List } from 'react-window';
import '../styles/ChannelList.css';

// Memoized row component for virtualized list
const ChannelRow = memo(({ data, index, style }) => {
  const { channels, selectedChannel, onChannelSelect } = data;
  const channel = channels[index];
  const isSelected = selectedChannel && selectedChannel.id === channel.id;

  // Lazy image loading with intersection observer
  const imgRef = useRef(null);

  const handleImageError = useCallback((e) => {
    e.target.onerror = null;
    e.target.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAA0ElEQVR4Ae3WMQqEMBSE4TiJtmJnYyEWHkE8hN1W3mQPYC+exOMYi4VdgriVMzACv+bxTQIJIf43ZEdFxDKe4x7PEZ/jJPWTvO/7QwjhpH5SVVWdyrJMmXPe1nVdT+onee/7QRJBEiEZkLOI2SJWGrHiiNVnrMJjJSJSIyJFJlImIoUmUqoy1fZdRMlYFBvOXSNWGjFrxGwRs0TMrYCUiUiRiRSJSI2IFJhIfWgf31ZEyljdRMlYFBvOXf81QdKQpHAMJLkkhzzX4ZwfhPC+0x9rSl7DBjjqDgAAAABJRU5ErkJggg==';
  }, []);

  const handleClick = useCallback(() => {
    onChannelSelect(channel);
  }, [onChannelSelect, channel]);

  return (
    <li
      style={style}
      className={isSelected ? 'selected' : ''}
      onClick={handleClick}
    >
      {channel.logo && (
        <img
          ref={imgRef}
          src={channel.logo}
          alt={channel.name}
          className="channel-logo"
          loading="lazy"
          onError={handleImageError}
        />
      )}
      <span className="channel-name">{channel.name}</span>
    </li>
  );
});

ChannelRow.displayName = 'ChannelRow';

const ChannelList = ({ channels, selectedChannel, onChannelSelect }) => {
  // Calculate item data to pass to virtualized list
  const itemData = {
    channels,
    selectedChannel,
    onChannelSelect
  };

  // Calculate container height (viewport height - header/footer space)
  const listHeight = window.innerHeight - 200;
  const listWidth = '100%';
  const itemSize = 60; // Height of each channel item

  if (channels.length === 0) {
    return (
      <div className="channel-list">
        <h3>Channels ({channels.length})</h3>
        <p className="no-data">No channels found</p>
      </div>
    );
  }

  return (
    <div className="channel-list">
      <h3>Channels ({channels.length.toLocaleString()})</h3>
      <List
        height={listHeight}
        itemCount={channels.length}
        itemSize={itemSize}
        width={listWidth}
        itemData={itemData}
        className="virtualized-list"
        overscanCount={5} // Render 5 extra items above/below viewport for smooth scrolling
      >
        {ChannelRow}
      </List>
    </div>
  );
};

export default memo(ChannelList);
