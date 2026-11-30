import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

// Subscribes to real-time updates for a single group room
export function useGroupSocket(groupId, onGroupUpdated) {
  const [live, setLive] = useState(false);
  const callbackRef = useRef(onGroupUpdated);

  // Keep latest callback in a ref so the socket never reconnects on re-renders
  useEffect(() => {
    callbackRef.current = onGroupUpdated;
  }, [onGroupUpdated]);

  useEffect(() => {
    if (!groupId) return;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || '/';
    const socket = io(socketUrl, {
      autoConnect: false,
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setLive(true);
      socket.emit('join-group', groupId);
    });

    socket.on('disconnect', () => {
      setLive(false);
    });

    socket.on('group:updated', (payload) => {
      if (payload?.groupId === groupId) {
        callbackRef.current?.(payload);
      }
    });

    // Defer connect by 1 tick so React StrictMode's instant mount->unmount check
    // cancels cleanly without aborting a live WebSocket handshake
    const connectTimer = setTimeout(() => {
      socket.connect();
    }, 0);

    return () => {
      clearTimeout(connectTimer);
      if (socket.connected) {
        socket.emit('leave-group', groupId);
      }
      socket.disconnect();
      setLive(false);
    };
  }, [groupId]);

  return { live };
}
