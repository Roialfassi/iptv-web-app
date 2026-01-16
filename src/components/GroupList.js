// src/components/GroupList.js
import React, { memo, useCallback } from 'react';
import { FixedSizeList as List } from 'react-window';
import '../styles/GroupList.css';

// Memoized row component for virtualized list
const GroupRow = memo(({ data, index, style }) => {
  const { groups, selectedGroup, onGroupSelect } = data;
  const group = groups[index];
  const isSelected = selectedGroup && selectedGroup.name === group.name;

  const handleClick = useCallback(() => {
    onGroupSelect(group);
  }, [onGroupSelect, group]);

  return (
    <li
      style={style}
      className={isSelected ? 'selected' : ''}
      onClick={handleClick}
    >
      <span className="group-name">{group.name}</span>
      <span className="group-count">{group.channels.length.toLocaleString()}</span>
    </li>
  );
});

GroupRow.displayName = 'GroupRow';

const GroupList = ({ groups, selectedGroup, onGroupSelect }) => {
  // Calculate item data to pass to virtualized list
  const itemData = {
    groups,
    selectedGroup,
    onGroupSelect
  };

  // Calculate container height (viewport height - header/footer space)
  const listHeight = window.innerHeight - 200;
  const listWidth = '100%';
  const itemSize = 50; // Height of each group item

  if (groups.length === 0) {
    return (
      <div className="group-list">
        <h3>Groups ({groups.length})</h3>
        <p className="no-data">No groups found</p>
      </div>
    );
  }

  return (
    <div className="group-list">
      <h3>Groups ({groups.length.toLocaleString()})</h3>
      <List
        height={listHeight}
        itemCount={groups.length}
        itemSize={itemSize}
        width={listWidth}
        itemData={itemData}
        className="virtualized-list"
        overscanCount={5}
      >
        {GroupRow}
      </List>
    </div>
  );
};

export default memo(GroupList);
