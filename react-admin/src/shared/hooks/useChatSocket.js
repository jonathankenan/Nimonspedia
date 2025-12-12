import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { io } from 'socket.io-client';

/**
 * Custom hook untuk Chat WebSocket menggunakan Socket.IO
 */
export default function useChatSocket() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [currentRoom, setCurrentRoom] = useState(null);

  useEffect(() => {
    // Initialize Socket.IO connection
    const protocol = window.location.protocol; // 'http:' or 'https:'
    const host = window.location.host.replace(':5173', ':8080'); // Dev: replace vite port with nginx port
    const socketUrl = `${protocol}//${host}`;
        
    const newSocket = io(socketUrl, {
      path: '/socket.io/',
      withCredentials: true,
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5
    });

    socketRef.current = newSocket;

    newSocket.on('connect', () => {
      console.log('[Chat] WebSocket connected:', newSocket.id);
      setConnected(true);
    });

    newSocket.on('connected', (data) => {
      console.log('[Chat] Server confirmed connection:', data);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('[Chat] WebSocket disconnected:', reason);
      setConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('[Chat] Connection error:', error.message);
    });

    newSocket.on('error', (error) => {
      console.error('[Chat] WebSocket error:', error);
    });

    // Cleanup on unmount
    return () => {
      if (newSocket) {
        newSocket.disconnect();
      }
    };
  }, []);

  // Join room
  const joinRoom = useCallback((storeId, buyerId) => {
    const socket = socketRef.current;
    if (socket && connected) {
      socket.emit('join_room', { store_id: storeId, buyer_id: buyerId });
      setCurrentRoom({ store_id: storeId, buyer_id: buyerId });
      console.log('[Chat] Joined room:', storeId, buyerId);
    }
  }, [connected]);

  // Leave room
  const leaveRoom = useCallback(() => {
    const socket = socketRef.current;
    if (socket && connected && currentRoom) {
      socket.emit('leave_room', currentRoom);
      console.log('[Chat] Left room:', currentRoom);
      setCurrentRoom(null);
    }
  }, [connected, currentRoom]);

  // Send new message event
  const broadcastMessage = useCallback((storeId, buyerId, messageId) => {
    const socket = socketRef.current;
    if (socket && connected) {
      socket.emit('new_message', {
        store_id: storeId,
        buyer_id: buyerId,
        message_id: messageId
      });
    }
  }, [connected]);

  // Send typing event
  const sendTyping = useCallback((storeId, buyerId, isTyping) => {
    const socket = socketRef.current;
    if (socket && connected) {
      socket.emit('typing', {
        store_id: storeId,
        buyer_id: buyerId,
        is_typing: isTyping
      });
    }
  }, [connected]);

  // Mark as read
  const markAsRead = useCallback((storeId, buyerId) => {
    const socket = socketRef.current;
    if (socket && connected) {
      socket.emit('mark_read', {
        store_id: storeId,
        buyer_id: buyerId
      });
    }
  }, [connected]);

  // Subscribe to events
  const on = useCallback((event, callback) => {
    const socket = socketRef.current;
    if (socket) {
      socket.on(event, callback);
    }
  }, []);

  // Unsubscribe from events
  const off = useCallback((event, callback) => {
    const socket = socketRef.current;
    if (socket) {
      socket.off(event, callback);
    }
  }, []);

  // Return stable object reference with useMemo
  return useMemo(() => ({
    connected,
    isConnected: connected,
    currentRoom,
    joinRoom,
    leaveRoom,
    broadcastMessage,
    sendTyping,
    markAsRead,
    on,
    off
  }), [connected, currentRoom, joinRoom, leaveRoom, broadcastMessage, sendTyping, markAsRead, on, off]);
}
