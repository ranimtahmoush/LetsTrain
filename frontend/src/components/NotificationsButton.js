import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  CircularProgress,
  Divider,
  IconButton,
  ListItemButton,
  Popover,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';

const API_URL = 'http://localhost:5000/api';

function getUserId(user) {
  return user?._id || user?.id || '';
}

function getSenderId(message) {
  return message.senderId || message.sender?._id || message.sender?.id || message.sender;
}

function getOtherUser(chat, currentUserId) {
  const clientId = chat.client?._id || chat.client;
  const trainerId = chat.trainer?._id || chat.trainer;
  if (String(clientId) === String(currentUserId)) return chat.trainer;
  if (String(trainerId) === String(currentUserId)) return chat.client;
  return chat.trainer || chat.client;
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'LT';
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

function formatDateTime(dateValue, timeValue) {
  if (!dateValue) return timeValue || 'a new time';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return timeValue || 'a new time';
  const day = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return timeValue ? `${day} at ${timeValue}` : day;
}

function formatRelativeTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  if (hours < 24) return `${hours}h`;
  if (days < 7) return `${days}d`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function readStorageSet(key) {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) || '[]'));
  } catch {
    return new Set();
  }
}

function writeStorageSet(key, values) {
  localStorage.setItem(key, JSON.stringify([...values]));
}

function notificationIcon(type) {
  switch (type) {
    case 'message':
      return <ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 19 }} />;
    case 'proposal':
      return <ScheduleOutlinedIcon sx={{ fontSize: 19 }} />;
    case 'accepted':
      return <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 19 }} />;
    case 'rejected':
      return <CancelOutlinedIcon sx={{ fontSize: 19 }} />;
    case 'class_cancelled':
      return <CancelOutlinedIcon sx={{ fontSize: 19 }} />;
    default:
      return <EventAvailableOutlinedIcon sx={{ fontSize: 19 }} />;
  }
}

const NotificationsButton = ({ user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const initializedRef = useRef(false);
  const userId = getUserId(user);

  const storageKeys = useMemo(() => ({
    read: userId ? `letstrain:notifications:read:${userId}` : '',
    toasted: userId ? `letstrain:notifications:toasted:${userId}` : '',
  }), [userId]);

  useEffect(() => {
    initializedRef.current = false;
    if (!userId) {
      setNotifications([]);
      setReadIds(new Set());
      setToast(null);
      return;
    }
    setReadIds(readStorageSet(storageKeys.read));
  }, [storageKeys.read, userId]);

  const buildNotifications = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token || !userId) return [];

    const headers = { 'x-auth-token': token };
    const [bookingsRes, chatsRes, classesRes] = await Promise.all([
      axios.get(`${API_URL}/bookings`, { headers }).catch(() => ({ data: [] })),
      axios.get(`${API_URL}/chats`, { headers }).catch(() => ({ data: [] })),
      axios.get(`${API_URL}/classes/client/notifications`, { headers }).catch(() => ({ data: [] })),
    ]);

    const bookingNotifications = (Array.isArray(bookingsRes.data) ? bookingsRes.data : []).flatMap((booking) => {
      const trainerName = booking.trainerUser?.name || booking.trainer?.user?.name || 'Your trainer';
      const clientName = booking.client?.name || 'A client';
      const createdAt = booking.updatedAt || booking.createdAt || booking.date;

      if (user?.role === 'trainer') {
        if (booking.status === 'pending') {
          return [{
            id: `booking-request-${booking._id}-${booking.createdAt || booking.date}`,
            type: 'booking',
            title: `${clientName} requested a session`,
            body: formatDateTime(booking.date, booking.time),
            createdAt: booking.createdAt || booking.date,
            actionPath: '/trainer-dashboard',
          }];
        }
        return [];
      }

      const items = [];
      if (booking.proposedDate && booking.proposedTime) {
        items.push({
          id: `proposal-${booking._id}-${booking.proposedDate}-${booking.proposedTime}`,
          type: 'proposal',
          title: `${trainerName} proposed a new training time`,
          body: `Review ${formatDateTime(booking.proposedDate, booking.proposedTime)} in My Bookings.`,
          createdAt,
          actionPath: '/my-bookings',
        });
      }

      if (booking.status === 'confirmed') {
        items.push({
          id: `booking-accepted-${booking._id}-${booking.updatedAt || booking.date}`,
          type: 'accepted',
          title: `${trainerName} accepted your booking`,
          body: `Your session is confirmed for ${formatDateTime(booking.date, booking.time)}.`,
          createdAt,
          actionPath: '/my-bookings',
        });
      }

      if (booking.status === 'cancelled') {
        items.push({
          id: `booking-rejected-${booking._id}-${booking.updatedAt || booking.date}`,
          type: 'rejected',
          title: `${trainerName} rejected your booking`,
          body: 'Open My Bookings to choose another time or trainer.',
          createdAt,
          actionPath: '/my-bookings',
        });
      }

      return items;
    });

    const chats = Array.isArray(chatsRes.data) ? chatsRes.data : [];
    const messageNotifications = await Promise.all(chats.map(async (chat) => {
      try {
        const messagesRes = await axios.get(`${API_URL}/chats/${chat._id}/messages`, { headers });
        const messages = messagesRes.data?.messages || messagesRes.data || [];
        const latestIncoming = [...messages].reverse().find((message) => (
          String(getSenderId(message) || '') !== String(userId)
        ));
        if (!latestIncoming) return null;

        const otherUser = messagesRes.data?.otherUser || latestIncoming.sender || getOtherUser(chat, userId);
        const otherName = otherUser?.name || latestIncoming.sender?.name || 'Someone';
        return {
          id: `message-${latestIncoming._id}`,
          type: 'message',
          title: `${otherName} messaged you`,
          body: latestIncoming.message,
          createdAt: latestIncoming.createdAt,
          actionPath: `/messages/${chat._id}`,
          avatarName: otherName,
          avatarUrl: otherUser?.profilePicture || latestIncoming.sender?.profilePicture || '',
        };
      } catch {
        return null;
      }
    }));

    const classNotifications = user?.role === 'trainer'
      ? []
      : (Array.isArray(classesRes.data) ? classesRes.data : []).map((classItem) => ({
          id: `class-cancelled-${classItem._id}-${classItem.updatedAt || classItem.date}`,
          type: 'class_cancelled',
          title: `${classItem.trainer?.name || 'Your trainer'} cancelled ${classItem.title}`,
          body: `This class will not run${classItem.location ? ` at ${classItem.location}` : ''}.`,
          createdAt: classItem.updatedAt || classItem.date,
          actionPath: '/my-bookings',
          avatarName: classItem.trainer?.name || 'Trainer',
        }));

    return [...bookingNotifications, ...classNotifications, ...messageNotifications.filter(Boolean)]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 20);
  }, [user, userId]);

  const refreshNotifications = useCallback(async () => {
    if (!userId) return;
    setLoading((prev) => prev || !initializedRef.current);
    try {
      const nextNotifications = await buildNotifications();
      setNotifications(nextNotifications);

      const currentIds = nextNotifications.map((item) => item.id);
      const toastedIds = readStorageSet(storageKeys.toasted);
      const readSet = readStorageSet(storageKeys.read);

      if (!initializedRef.current) {
        initializedRef.current = true;
        if (!localStorage.getItem(storageKeys.toasted)) {
          writeStorageSet(storageKeys.toasted, new Set(currentIds));
        }
        if (!localStorage.getItem(storageKeys.read)) {
          writeStorageSet(storageKeys.read, new Set(currentIds));
          setReadIds(new Set(currentIds));
        } else {
          setReadIds(readSet);
        }
        return;
      }

      const freshItems = nextNotifications.filter((item) => !toastedIds.has(item.id));
      if (freshItems.length) {
        freshItems.forEach((item) => toastedIds.add(item.id));
        writeStorageSet(storageKeys.toasted, toastedIds);
        setToast(freshItems[0]);
      }
      setReadIds(readSet);
    } finally {
      setLoading(false);
    }
  }, [buildNotifications, storageKeys.read, storageKeys.toasted, userId]);

  useEffect(() => {
    if (!userId) return undefined;
    refreshNotifications();
    const intervalId = window.setInterval(refreshNotifications, 30000);
    return () => window.clearInterval(intervalId);
  }, [refreshNotifications, userId]);

  // Socket.io listener for real-time booking cancellations
  useEffect(() => {
    if (!userId) return undefined;

    const socket = io('http://localhost:5000', {
      reconnectionDelay: 1000,
      reconnection: true,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      console.log('Connected to Socket.io');
      socket.emit('joinUserRoom', { userId });
    });

    socket.on('bookingCancelled', (data) => {
      console.log('Booking cancelled notification received:', data);
      // Show toast notification
      setToast({
        type: 'rejected',
        title: `${data.trainerName} cancelled your booking`,
        body: `Session was scheduled for ${formatDateTime(data.date, data.time)}`,
      });
      // Refresh notifications to update the list
      refreshNotifications();
    });

    socket.on('classCancelled', (data) => {
      setToast({
        type: 'class_cancelled',
        title: `${data.trainerName || 'Your trainer'} cancelled ${data.classTitle || 'a class'}`,
        body: data.message || 'Open My Bookings for details.',
      });
      refreshNotifications();
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from Socket.io');
    });

    return () => {
      socket.off('bookingCancelled');
      socket.off('classCancelled');
      socket.off('connect');
      socket.off('disconnect');
      socket.disconnect();
    };
  }, [userId, refreshNotifications]);

  const unreadCount = notifications.filter((item) => !readIds.has(item.id)).length;
  const popoverOpen = Boolean(anchorEl);

  const markAllRead = () => {
    const nextReadIds = new Set([...readIds, ...notifications.map((item) => item.id)]);
    setReadIds(nextReadIds);
    if (storageKeys.read) writeStorageSet(storageKeys.read, nextReadIds);
  };

  const handleOpen = (event) => {
    setAnchorEl(event.currentTarget);
    markAllRead();
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleNotificationClick = (notification) => {
    markAllRead();
    handleClose();
    navigate(notification.actionPath, { state: { from: location.pathname } });
  };

  if (!user) return null;

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton
          onClick={handleOpen}
          color="inherit"
          sx={{ color: '#fff', '&:hover': { backgroundColor: 'rgba(255,255,255,0.12)' } }}
        >
          <Badge badgeContent={unreadCount} color="warning" overlap="circular">
            <NotificationsNoneOutlinedIcon />
          </Badge>
        </IconButton>
      </Tooltip>

      <Popover
        open={popoverOpen}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: {
            width: { xs: 330, sm: 390 },
            maxWidth: 'calc(100vw - 24px)',
            borderRadius: 2,
            mt: 1,
            boxShadow: '0 18px 45px rgba(23, 33, 43, 0.22)',
            overflow: 'hidden',
          },
        }}
      >
        <Box sx={{ p: 2, bgcolor: '#fff' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
            <Box>
              <Typography sx={{ fontWeight: 950, color: '#17212b', fontSize: 20 }}>
                Notifications
              </Typography>
              <Typography sx={{ color: '#657483', fontSize: 13 }}>
                Messages and booking updates
              </Typography>
            </Box>
            <Button
              size="small"
              onClick={refreshNotifications}
              sx={{ color: '#e53935', fontWeight: 900, textTransform: 'none' }}
            >
              Refresh
            </Button>
          </Stack>
        </Box>
        <Divider />

        <Box sx={{ maxHeight: 420, overflowY: 'auto', bgcolor: '#fbfcfd' }}>
          {loading ? (
            <Stack alignItems="center" spacing={1} sx={{ py: 4 }}>
              <CircularProgress size={26} sx={{ color: '#e53935' }} />
              <Typography sx={{ color: '#657483', fontWeight: 700 }}>Loading notifications</Typography>
            </Stack>
          ) : notifications.length ? (
            notifications.map((notification) => {
              const isUnread = !readIds.has(notification.id);
              return (
                <ListItemButton
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  sx={{
                    alignItems: 'flex-start',
                    gap: 1.4,
                    px: 2,
                    py: 1.5,
                    borderBottom: '1px solid #edf2f6',
                    bgcolor: isUnread ? '#fff5f5' : '#fff',
                    '&:hover': { bgcolor: '#fff1f1' },
                  }}
                >
                  <Avatar src={notification.avatarUrl} sx={{ width: 38, height: 38, bgcolor: '#e53935', fontWeight: 950 }}>
                    {notification.avatarName ? getInitials(notification.avatarName) : notificationIcon(notification.type)}
                  </Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
                      <Typography sx={{ fontWeight: 950, color: '#17212b', lineHeight: 1.3 }}>
                        {notification.title}
                      </Typography>
                      <Typography sx={{ color: '#9aa7b3', fontSize: 12, fontWeight: 800, flexShrink: 0 }}>
                        {formatRelativeTime(notification.createdAt)}
                      </Typography>
                    </Stack>
                    <Typography sx={{ color: '#657483', mt: 0.35, fontSize: 14, lineHeight: 1.45, overflowWrap: 'anywhere' }}>
                      {notification.body}
                    </Typography>
                  </Box>
                </ListItemButton>
              );
            })
          ) : (
            <Box sx={{ p: 3, textAlign: 'center', bgcolor: '#fff' }}>
              <Box sx={{ width: 52, height: 52, mx: 'auto', mb: 1.4, borderRadius: 2, bgcolor: '#fff1f1', color: '#e53935', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <NotificationsNoneOutlinedIcon />
              </Box>
              <Typography sx={{ fontWeight: 950, color: '#17212b' }}>No notifications yet</Typography>
              <Typography sx={{ color: '#657483', mt: 0.5, fontSize: 14 }}>
                New messages and booking updates will appear here.
              </Typography>
            </Box>
          )}
        </Box>
      </Popover>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={5000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ mt: { xs: 7, sm: 8 } }}
      >
        {toast ? (
          <Alert
            severity="info"
            icon={notificationIcon(toast.type)}
            onClose={() => setToast(null)}
            sx={{ width: '100%', maxWidth: 420, boxShadow: '0 14px 36px rgba(23, 33, 43, 0.2)' }}
          >
            <Typography sx={{ fontWeight: 900 }}>{toast.title}</Typography>
            <Typography sx={{ fontSize: 14 }}>{toast.body}</Typography>
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );
};

export default NotificationsButton;
